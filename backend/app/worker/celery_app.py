from celery import Celery
from app.core.config import get_settings

settings = get_settings()
settings.validate_production_qdrant()

celery_app = Celery(
    "elara_worker",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    worker_prefetch_multiplier=1,
)

# Autodiscover tasks in the tasks module
celery_app.autodiscover_tasks(["app.worker"])

import app.worker.tasks.org_tasks
import app.worker.tasks.ai_tasks
import app.worker.tasks.reconciliation_tasks

from celery.schedules import crontab, schedule

celery_app.conf.beat_schedule = {
    "cleanup-stale-workspaces-every-hour": {
        "task": "cleanup_stale_workspaces",
        "schedule": crontab(minute=0, hour="*"),
    },
    "reconcile-stale-analyses": {
        "task": "app.worker.tasks.reconciliation_tasks.reconcile_stale_analyses_task",
        "schedule": 60.0, # Every 60 seconds
    },
}