import pytest
import pytest_asyncio
import uuid
import datetime
import json
from sqlalchemy import select, update
from app.core.database import AsyncSessionLocal as SessionLocal
from app.models.bug import Bug, BugSource, BugState, BugSeverity, BugPriority, ClassificationStatus
from app.worker.tasks.ai_tasks import _async_classify_bug
from app.worker.tasks.reconciliation_tasks import _async_reconcile_stale_analyses
from unittest.mock import patch, MagicMock, AsyncMock

@pytest_asyncio.fixture
async def sample_bug():
    async with SessionLocal() as db:
        bug = Bug(
            title="Test Bug",
            description="This is a test bug for classification lifecycle.",
            source=BugSource.MANUAL,
            state=BugState.OPEN,
            severity=BugSeverity.MEDIUM,
            priority=BugPriority.P2
        )
        db.add(bug)
        await db.commit()
        await db.refresh(bug)
        yield bug
        await db.delete(bug)
        await db.commit()

class MockTaskInstance:
    def __init__(self):
        self.retries = 0
        
    def retry(self, exc=None):
        self.retries += 1
        from celery.exceptions import MaxRetriesExceededError
        if self.retries > 3:
            raise MaxRetriesExceededError()
        raise Exception("Retry requested") # Simulating celery retry interruption

@pytest.mark.asyncio
async def test_classification_success(sample_bug):
    # Mock LLM to return perfectly valid JSON
    valid_json = """
    {
      "is_sufficient_evidence": true,
      "primary_bug_type": "FUNCTIONAL",
      "secondary_bug_types": ["LOGIC"],
      "classification_confidence": 0.9,
      "ai_tags": ["tag1", "tag2"],
      "classification_evidence": [
        {
          "source": "bug_report",
          "description": "evidence description"
        }
      ],
      "classification_reasoning": "some reasoning",
      "root_cause_hypothesis": "hypothesis"
    }
    """
    
    mock_llm = AsyncMock()
    mock_llm.generate_completion.return_value = valid_json
    
    with patch("app.worker.tasks.ai_tasks.get_llm_client", return_value=mock_llm):
        task = MockTaskInstance()
        await _async_classify_bug(task, str(sample_bug.id))
        
    async with SessionLocal() as db:
        result = await db.execute(select(Bug).where(Bug.id == sample_bug.id))
        bug = result.scalar_one()
        assert bug.classification_status == ClassificationStatus.CLASSIFIED
        assert bug.primary_bug_type == "FUNCTIONAL"
        assert bug.classification_confidence == 0.9
        assert bug.analyzing_started_at is None

@pytest.mark.asyncio
async def test_malformed_json_failure(sample_bug):
    invalid_json = "{ unparseable json"
    
    mock_llm = AsyncMock()
    mock_llm.generate_completion.return_value = invalid_json
    
    with patch("app.worker.tasks.ai_tasks.get_llm_client", return_value=mock_llm):
        task = MockTaskInstance()
        await _async_classify_bug(task, str(sample_bug.id))
        
    async with SessionLocal() as db:
        result = await db.execute(select(Bug).where(Bug.id == sample_bug.id))
        bug = result.scalar_one()
        assert bug.classification_status == ClassificationStatus.FAILED
        assert bug.classification_failure_reason == "INVALID_MODEL_OUTPUT"
        assert bug.analyzing_started_at is None

@pytest.mark.asyncio
async def test_duplicate_secondary_taxonomy(sample_bug):
    invalid_json = """
    {
      "is_sufficient_evidence": true,
      "primary_bug_type": "FUNCTIONAL",
      "secondary_bug_types": ["LOGIC", "LOGIC"],
      "classification_confidence": 0.9,
      "ai_tags": [],
      "classification_evidence": [{"source": "bug_report", "description": "evidence description"}],
      "classification_reasoning": "reasoning"
    }
    """
    mock_llm = AsyncMock()
    mock_llm.generate_completion.return_value = invalid_json
    
    with patch("app.worker.tasks.ai_tasks.get_llm_client", return_value=mock_llm):
        task = MockTaskInstance()
        await _async_classify_bug(task, str(sample_bug.id))
        
    async with SessionLocal() as db:
        result = await db.execute(select(Bug).where(Bug.id == sample_bug.id))
        bug = result.scalar_one()
        assert bug.classification_status == ClassificationStatus.FAILED
        assert bug.classification_failure_reason == "INVALID_MODEL_OUTPUT"

@pytest.mark.asyncio
async def test_primary_duplicated_in_secondary(sample_bug):
    invalid_json = """
    {
      "is_sufficient_evidence": true,
      "primary_bug_type": "FUNCTIONAL",
      "secondary_bug_types": ["FUNCTIONAL"],
      "classification_confidence": 0.9,
      "ai_tags": [],
      "classification_evidence": [{"source": "bug_report", "description": "evidence description"}],
      "classification_reasoning": "reasoning"
    }
    """
    mock_llm = AsyncMock()
    mock_llm.generate_completion.return_value = invalid_json
    
    with patch("app.worker.tasks.ai_tasks.get_llm_client", return_value=mock_llm):
        task = MockTaskInstance()
        await _async_classify_bug(task, str(sample_bug.id))
        
    async with SessionLocal() as db:
        result = await db.execute(select(Bug).where(Bug.id == sample_bug.id))
        bug = result.scalar_one()
        assert bug.classification_status == ClassificationStatus.FAILED
        assert bug.classification_failure_reason == "INVALID_MODEL_OUTPUT"

@pytest.mark.asyncio
async def test_invalid_confidence_above_1(sample_bug):
    invalid_json = """
    {
      "is_sufficient_evidence": true,
      "primary_bug_type": "FUNCTIONAL",
      "secondary_bug_types": ["LOGIC"],
      "classification_confidence": 1.5,
      "ai_tags": [],
      "classification_evidence": [{"source": "bug_report", "description": "evidence description"}],
      "classification_reasoning": "reasoning"
    }
    """
    mock_llm = AsyncMock()
    mock_llm.generate_completion.return_value = invalid_json
    
    with patch("app.worker.tasks.ai_tasks.get_llm_client", return_value=mock_llm):
        task = MockTaskInstance()
        await _async_classify_bug(task, str(sample_bug.id))
        
    async with SessionLocal() as db:
        result = await db.execute(select(Bug).where(Bug.id == sample_bug.id))
        bug = result.scalar_one()
        assert bug.classification_status == ClassificationStatus.FAILED
        assert bug.classification_failure_reason == "INVALID_MODEL_OUTPUT"

@pytest.mark.asyncio
async def test_transient_network_timeout(sample_bug):
    import httpx
    mock_llm = AsyncMock()
    mock_llm.generate_completion.side_effect = httpx.TimeoutException("timeout")
    
    with patch("app.worker.tasks.ai_tasks.get_llm_client", return_value=mock_llm):
        task = MockTaskInstance()
        try:
            await _async_classify_bug(task, str(sample_bug.id))
        except Exception:
            pass # Task retry throws an exception in our mock
        
    # It should have triggered a retry
    assert task.retries == 1
    
    # State should still be ANALYZING because it's retrying!
    async with SessionLocal() as db:
        result = await db.execute(select(Bug).where(Bug.id == sample_bug.id))
        bug = result.scalar_one()
        assert bug.classification_status == ClassificationStatus.ANALYZING
        
@pytest.mark.asyncio
async def test_retry_exhaustion(sample_bug):
    import httpx
    mock_llm = AsyncMock()
    mock_llm.generate_completion.side_effect = httpx.TimeoutException("timeout")
    
    with patch("app.worker.tasks.ai_tasks.get_llm_client", return_value=mock_llm):
        task = MockTaskInstance()
        task.retries = 3 # Simulate already retried 3 times
        await _async_classify_bug(task, str(sample_bug.id))
        
    # After exhaustion it should be FAILED
    async with SessionLocal() as db:
        result = await db.execute(select(Bug).where(Bug.id == sample_bug.id))
        bug = result.scalar_one()
        assert bug.classification_status == ClassificationStatus.FAILED
        assert bug.classification_failure_reason == "MODEL_TIMEOUT"

@pytest.mark.asyncio
async def test_stale_worker_recovery_and_zombie_test(sample_bug):
    # 1. Start analysis
    async with SessionLocal() as db:
        stmt = (
            update(Bug)
            .where(Bug.id == sample_bug.id)
            .values(
                classification_status=ClassificationStatus.ANALYZING,
                classification_run_id="run-A",
                analyzing_started_at=datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(minutes=20)
            )
        )
        await db.execute(stmt)
        await db.commit()
    
    # 2. Worker crashes (Run A is stale)
    # 3. Trigger reconciliation
    with patch("app.worker.tasks.reconciliation_tasks.classify_bug_task.delay") as mock_delay:
        await _async_reconcile_stale_analyses()
        mock_delay.assert_called_once_with(str(sample_bug.id))
        
    async with SessionLocal() as db:
        result = await db.execute(select(Bug).where(Bug.id == sample_bug.id))
        bug = result.scalar_one()
        # Bug is reset to PENDING and requeued
        assert bug.classification_status == ClassificationStatus.PENDING
        assert bug.classification_run_id is None
        assert bug.classification_failure_reason is None
        
    # 4. Start Run B
    async with SessionLocal() as db:
        stmt = (
            update(Bug)
            .where(Bug.id == sample_bug.id)
            .values(
                classification_status=ClassificationStatus.ANALYZING,
                classification_run_id="run-B",
                analyzing_started_at=datetime.datetime.now(datetime.timezone.utc)
            )
        )
        await db.execute(stmt)
        await db.commit()
        
    # 5. Zombie Run A wakes up and tries to persist success
    from app.worker.tasks.ai_tasks import _mark_failed
    
    async with SessionLocal() as db:
        update_stmt = (
            update(Bug)
            .where(Bug.id == sample_bug.id, Bug.classification_run_id == "run-A")
            .values(classification_status=ClassificationStatus.CLASSIFIED)
        )
        result = await db.execute(update_stmt)
        await db.commit()
        assert result.rowcount == 0 # Must affect 0 rows
        
    # Zombie Run A tries to persist failure
    await _mark_failed(sample_bug.id, "run-A", "INTERNAL_ERROR")
    
    # Verify Run B is still authoritative and no state leaked from A
    async with SessionLocal() as db:
        result = await db.execute(select(Bug).where(Bug.id == sample_bug.id))
        bug = result.scalar_one()
        assert bug.classification_status == ClassificationStatus.ANALYZING
        assert bug.classification_run_id == "run-B"
