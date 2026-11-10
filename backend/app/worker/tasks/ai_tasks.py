import uuid
import json
import logging
import datetime
import sys
import httpx
from sqlalchemy import select, update, text
from sqlalchemy.exc import OperationalError
from pydantic import ValidationError
from celery.exceptions import SoftTimeLimitExceeded

from app.worker.celery_app import celery_app
from app.core.database import AsyncSessionLocal as SessionLocal
from app.models.bug import Bug, ClassificationStatus
from app.schemas.ai import AIClassificationResult
from app.ai.retrieval.engine import RetrievalEngine
from app.ai.llm.client import get_llm_client

logger = logging.getLogger(__name__)

CLASSIFIER_PROMPT = """
You are an expert software engineer and AI bug classifier.
Analyze the following bug report and any retrieved relevant code evidence to determine the root cause, taxonomy, and semantic tags.

Bug Title: {title}
Bug Description: {description}
Expected Behavior: {expected_behavior}
Actual Behavior: {actual_behavior}

--- Retrieved Evidence ---
{evidence}

Analyze the above and provide a structured JSON output matching the following schema.
Your response MUST be ONLY valid JSON matching this schema:
{schema}
"""

@celery_app.task(
    bind=True,
    max_retries=3,
    soft_time_limit=120,
    time_limit=150,
    autoretry_for=(),
    retry_backoff=True,
    retry_jitter=True
)
def classify_bug_task(self, bug_id: str):
    import asyncio
    
    async def _run_and_dispose():
        from app.core.database import engine
        try:
            await _async_classify_bug(self, bug_id)
        finally:
            await engine.dispose()
            
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(_run_and_dispose())

async def _async_classify_bug(task_instance, bug_id_str: str):
    bug_id = uuid.UUID(bug_id_str)
    run_id = str(uuid.uuid4())
    
    async with SessionLocal() as db:
        # Atomic Lock Acquisition
        now_dt = datetime.datetime.now(datetime.timezone.utc)
        stmt = (
            update(Bug)
            .where(
                Bug.id == bug_id,
                Bug.classification_status.in_([
                    ClassificationStatus.PENDING,
                    ClassificationStatus.FAILED,
                    ClassificationStatus.INSUFFICIENT_EVIDENCE
                ])
            )
            .values(
                classification_status=ClassificationStatus.ANALYZING,
                classification_run_id=run_id,
                analyzing_started_at=now_dt
            )
            .returning(Bug)
        )
        
        try:
            result = await db.execute(stmt)
            bug = result.scalar_one_or_none()
            await db.commit()
        except OperationalError as e:
            logger.warning(f"Transient DB error during lock acquisition: {e}")
            try:
                task_instance.retry(exc=e)
                return
            except task_instance.MaxRetriesExceededError:
                return # Cannot even mark failed if DB is down
        
        if not bug:
            logger.info(f"Could not acquire lock for bug {bug_id}. It may already be analyzing or completed.")
            return

        try:
            # Gather Data
            query = f"{bug.title} {bug.description}"
            evidence_text = ""
            retrieved_chunks = []
            
            # Retrieval (only if repository_id exists)
            if bug.repository_id:
                engine = RetrievalEngine()
                try:
                    retrieved_chunks = engine.retrieve(
                        query=query,
                        repository_id=bug.repository_id,
                        organization_id=bug.organization_id,
                        limit=5
                    )
                except Exception as e:
                    logger.warning(f"Retrieval error: {e}")
                    raise httpx.NetworkError("Retrieval failed") from e
                
                if retrieved_chunks:
                    evidence_texts = []
                    for i, chunk in enumerate(retrieved_chunks):
                        evidence_texts.append(f"Evidence {i+1}:\nFile: {chunk.file_reference}\nCode:\n{chunk.text or ''}")
                    evidence_text = "\n\n".join(evidence_texts)
                else:
                    evidence_text = "No relevant code found."
            else:
                evidence_text = "No repository linked to this bug."

            # Construct Prompt
            prompt = CLASSIFIER_PROMPT.format(
                title=bug.title or "",
                description=bug.description or "",
                expected_behavior=bug.expected_behavior or "",
                actual_behavior=bug.actual_behavior or "",
                evidence=evidence_text,
                schema=json.dumps(AIClassificationResult.model_json_schema(), indent=2)
            )

            # Invoke LLM
            llm_client = get_llm_client()
            raw_response = await llm_client.generate_completion(
                prompt=prompt,
                max_tokens=2000,
                temperature=0.1
            )
            
            # Extract JSON if wrapped in markdown
            json_str = raw_response
            if "```json" in json_str:
                json_str = json_str.split("```json")[1].split("```")[0].strip()
            elif "```" in json_str:
                json_str = json_str.split("```")[1].split("```")[0].strip()
            
            # Validate with Pydantic
            try:
                parsed_dict = json.loads(json_str)
                classification_result = AIClassificationResult.model_validate(parsed_dict)
            except (json.JSONDecodeError, ValidationError) as e:
                logger.error(f"Failed to parse LLM output: {e}")
                await _mark_failed(bug_id, run_id, "INVALID_MODEL_OUTPUT")
                return
            
            # Write back (Latest wins)
            if classification_result.is_sufficient_evidence:
                status = ClassificationStatus.CLASSIFIED
            else:
                status = ClassificationStatus.INSUFFICIENT_EVIDENCE
                
            evidence_dump = [e.model_dump(mode='json') for e in classification_result.classification_evidence]
                
            update_stmt = (
                update(Bug)
                .where(
                    Bug.id == bug_id,
                    Bug.classification_run_id == run_id
                )
                .values(
                    classification_status=status,
                    primary_bug_type=classification_result.primary_bug_type,
                    secondary_bug_types=classification_result.secondary_bug_types,
                    classification_confidence=classification_result.classification_confidence,
                    ai_tags=classification_result.ai_tags,
                    classification_evidence=evidence_dump,
                    classification_reasoning=classification_result.classification_reasoning,
                    root_cause_hypothesis=classification_result.root_cause_hypothesis,
                    classified_at=datetime.datetime.now(datetime.timezone.utc),
                    classification_version="1.0",
                    analyzing_started_at=None
                )
            )
            await db.execute(update_stmt)
            await db.commit()

        except SoftTimeLimitExceeded:
            logger.error("Soft time limit exceeded during classification.")
            await _mark_failed(bug_id, run_id, "MODEL_TIMEOUT")
            
        except (httpx.TimeoutException, httpx.NetworkError, OperationalError) as e:
            # TRANSIENT - Bounded self.retry()
            logger.warning(f"Transient error: {e}")
            try:
                task_instance.retry(exc=e)
            except task_instance.MaxRetriesExceededError:
                reason = "MODEL_TIMEOUT"
                if isinstance(e, OperationalError):
                    reason = "DATABASE_FAILURE"
                elif "Retrieval" in str(e):
                    reason = "RETRIEVAL_FAILURE"
                await _mark_failed(bug_id, run_id, reason)
                
        except Exception as e:
            logger.exception(f"Exception during bug classification for {bug_id}: {e}")
            await _mark_failed(bug_id, run_id, "INTERNAL_ERROR")


async def _mark_failed(bug_id: uuid.UUID, run_id: str, reason: str):
    async with SessionLocal() as db:
        try:
            stmt = (
                update(Bug)
                .where(
                    Bug.id == bug_id,
                    Bug.classification_run_id == run_id
                )
                .values(
                    classification_status=ClassificationStatus.FAILED,
                    classification_failure_reason=reason,
                    analyzing_started_at=None
                )
            )
            await db.execute(stmt)
            await db.commit()
        except Exception as e:
            logger.error(f"Failed to mark bug {bug_id} as FAILED: {e}")
