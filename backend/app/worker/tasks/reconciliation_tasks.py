import logging
import datetime
import sys
from sqlalchemy import select, update
from app.worker.celery_app import celery_app
from app.core.database import AsyncSessionLocal as SessionLocal
from app.models.bug import Bug, ClassificationStatus
from app.core.config import get_settings
from app.worker.tasks.ai_tasks import classify_bug_task

logger = logging.getLogger(__name__)
settings = get_settings()

@celery_app.task
def reconcile_stale_analyses_task():
    import asyncio
    async def _run_and_dispose():
        from app.core.database import engine
        try:
            await _async_reconcile_stale_analyses()
        finally:
            await engine.dispose()
            
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(_run_and_dispose())

async def _async_reconcile_stale_analyses():
    async with SessionLocal() as db:
        now_dt = datetime.datetime.now(datetime.timezone.utc)
        stale_threshold = datetime.timedelta(minutes=settings.AI_ANALYSIS_STALE_THRESHOLD_MINUTES)
        stale_time = now_dt - stale_threshold

        stmt = select(Bug).where(
            Bug.classification_status == ClassificationStatus.ANALYZING,
            Bug.analyzing_started_at < stale_time
        )
        
        result = await db.execute(stmt)
        stale_bugs = result.scalars().all()
        
        if not stale_bugs:
            return
            
        logger.info(f"Found {len(stale_bugs)} stale analyses. Reconciling...")
        
        for bug in stale_bugs:
            logger.info(f"Reconciling stale bug {bug.id}")
            # Invalidating old run
            update_stmt = (
                update(Bug)
                .where(Bug.id == bug.id, Bug.classification_run_id == bug.classification_run_id)
                .values(
                    classification_status=ClassificationStatus.FAILED,
                    classification_failure_reason="STALE_WORKER_TIMEOUT",
                    classification_run_id=None,
                    analyzing_started_at=None
                )
            )
            await db.execute(update_stmt)
            await db.commit()
            
            # Requeue analysis as per user preference (if recovery budget remains, we create a new run)
            # In this case we just reset to PENDING and requeue so a new run takes over
            update_stmt_2 = (
                update(Bug)
                .where(Bug.id == bug.id, Bug.classification_status == ClassificationStatus.FAILED, Bug.classification_failure_reason == "STALE_WORKER_TIMEOUT")
                .values(
                    classification_status=ClassificationStatus.PENDING,
                    classification_failure_reason=None
                )
            )
            await db.execute(update_stmt_2)
            await db.commit()
            
            classify_bug_task.delay(str(bug.id))
