# OpenELARA Project State

## 1. Project Overview
OpenELARA is a robust, multi-tenant bug triage and repository intelligence platform. It features AI-powered bug classification, repository codebase indexing (using AST/Tree-sitter and GraphCodeBERT), and developer ranking for bug assignment.

## 2. Current Architecture
- **Frontend**: Next.js (App Router), React Query, Tailwind CSS. (`frontend/app/`)
- **Backend**: Python FastAPI, SQLAlchemy (async), Celery, Redis. (`backend/app/`)
- **Database**: PostgreSQL (managed via SQLAlchemy and Alembic migrations).
- **Vector Store**: Qdrant (`backend/app/ai/vector_store.py`).
- **Infrastructure**: AWS (Terraform in `terraform/`).

## 3. Repository / Module Map
- `frontend/`: Next.js frontend
- `backend/app/api/`: FastAPI routes (e.g., `v1/endpoints/organization_bugs.py`)
- `backend/app/models/`: SQLAlchemy ORM models (`bug.py`, `identity.py`, `organization.py`)
- `backend/app/services/`: Core business logic (`bug.py`, `repository_indexing.py`)
- `backend/app/ai/`: Intelligence layer (`llm/client.py`, `vector_store.py`, `embeddings.py`)
- `backend/app/worker/`: Celery application and tasks (`ai_tasks.py`, `reconciliation_tasks.py`)
- `backend/alembic/`: Database migrations
- `terraform/`: Infrastructure configurations

## 4. Database Architecture
PostgreSQL is used. Migrations are managed by Alembic. 
Multi-tenancy is enforced strictly at the database level via `organization_id` and `workspace_id`. Models include robust checks like `CheckConstraint("(workspace_id IS NULL) <> (organization_id IS NULL)")`.

## 5. AI Architecture
- **Provider**: Currently set up for OpenAI (`backend/app/ai/llm/client.py`), but abstracted behind `LLMClient`.
- **Fallback**: If `OPENAI_API_KEY` is missing in the `.env`, a mocked response is returned to prevent system crashes during local development.
- **Qwen Readiness**: The architecture is highly decoupled. The prompt structure and JSON schema extraction in `ai_tasks.py` are model-agnostic, supporting a future shift to a local Qwen 27B deployment (Phase C+).

## 6. Bug Classification Lifecycle
- **Status**: IMPLEMENTED (`backend/app/worker/tasks/ai_tasks.py`)
- **Flow**: Bug created -> Celery task `classify_bug_task` queued -> Lock acquired (`analyzing_started_at`, `classification_run_id` set) -> AI call -> JSON validation -> DB update.
- **Transient vs Permanent Errors**: Correctly implemented using Celery `autoretry_for` logic. Network timeouts trigger `self.retry()`, whereas malformed JSON results in an immediate `FAILED` state.
- **Zombie Worker Protection**: Atomic SQL updates ensure a worker cannot overwrite a newer run's results.

## 7. Celery Lifecycle
- **Status**: IMPLEMENTED
- A Celery Beat scheduler runs `_async_reconcile_stale_analyses` (`backend/app/worker/tasks/reconciliation_tasks.py`) to detect and requeue tasks stuck in `ANALYZING`.

## 8. Qdrant / Repository Ingestion
- **Status**: IMPLEMENTED (`backend/app/ai/vector_store.py`, `backend/app/ai/embeddings.py`)
- **Embeddings**: GraphCodeBERT (`microsoft/graphcodebert-base`) is actively used to generate 768-dimensional embeddings via PyTorch.
- **Multi-Tenancy**: Qdrant points strictly enforce payload filtering by `organization_id`.

## 9. Organization / Multitenancy
- **Status**: IMPLEMENTED (`backend/app/models/identity.py`, `backend/app/api/v1/endpoints/organization_bugs.py`)
- Organizations map to projects and workspaces, with route isolation and strict RBAC (`RequireOrganizationRole`).

## 10. Frontend Architecture
- **Status**: IMPLEMENTED (`frontend/components/bugs/BugIntelligence.tsx`)
- Beautifully designed Bug Intelligence UI that correctly interprets `PENDING`, `ANALYZING`, `FAILED`, and `INSUFFICIENT_EVIDENCE` states. It also safely renders the returned AI taxonomies, tags, reasoning, and evidence.

## 11. Test Status
- **Status**: IMPLEMENTED (`backend/scripts/test_classification_lifecycle.py`)
- The backend contains a robust `pytest` suite for the classification lifecycle, asserting zombie worker rejection, malformed JSON handling, and retry limits. 
- *Note: Tests were run and confirmed passing prior to this audit.*

## 12. Environment / Configuration Requirements
- `backend/.env` requires `OPENAI_API_KEY` to function without mocks.
- Requires PostgreSQL, Redis (for Celery), and Qdrant to be running.

## 13. Completed Milestones
- Bug intake and API setup.
- Repository ingestion and GraphCodeBERT embedding integration.
- Production Hardening of AI Bug Classification Lifecycle.

## 14. Current Work
- Providing valid API credentials to replace mocked responses.

## 15. Next Work
- Developer Knowledge and Ranking system.

## 16. Deferred Work
- Qwen 27B Local Inference deployment.

## 17. Architecture Decisions
- Use atomic `classification_run_id` updates to prevent zombie workers.
- Categorize LLM failures strictly (Transient vs. Permanent) to avoid infinite retries.

## 18. Known Technical Debt
- Heavy reliance on `scripts/` directory for integration tests rather than a fully normalized `tests/` structure.

## 19. Known Risks
- Without an `OPENAI_API_KEY`, the application degrades to returning mocked responses silently.

## 20. Documentation Drift
| Topic | Documentation says | Code actually does | Drift |
|------|--------------------|--------------------|-------|
| Developer Ranking | Mentioned as mocked/partially integrated | Models/Services do not exist yet in the codebase. | High |

## 21. WHERE WE LEFT OFF
1. **What feature was being worked on?** Production hardening of the AI Bug Classification lifecycle.
2. **What was completed?** The entire lifecycle (stale worker recovery, atomic locks, strict validation, UI surfacing).
3. **What remains incomplete?** The system is returning mocked responses because the `OPENAI_API_KEY` is missing from the environment.
4. **What should NOT be touched?** Do NOT modify the Celery classification loop (`ai_tasks.py`) or the UI (`BugIntelligence.tsx`); they are fully implemented and robust.
5. **What is the next logical engineering task?** Add an API key and then begin implementing the Developer Knowledge / Ranking system.
6. **What architectural decisions have been approved?** Atomic lock acquisition for Celery tasks, phase-based AI rollout (OpenAI now, Qwen later).
7. **What decisions are open?** The architecture for the Developer Ranking algorithms.

## 22. Recommended Next Task
- Insert `OPENAI_API_KEY` into `backend/.env`.
- Begin planning and scaffolding the Developer Knowledge and Ranking models.
