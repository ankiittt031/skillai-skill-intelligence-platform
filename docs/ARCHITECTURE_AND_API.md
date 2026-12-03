# SkillAI – System Architecture, Database Schema & API Documentation

## 1. System Architecture

```mermaid
flowchart LR
    UI["React + Vite + Tailwind + Recharts UI"] -->|HTTPS / REST + JWT| API["FastAPI REST Gateway"]
    API --> AUTH["Auth & RBAC Layer (JWT + bcrypt)"]
    API --> AI["AI Competency Assessment Engine (NLP + Semantic Cosine + Rules)"]
    API --> GAP["Skill Gap Analysis Engine"]
    API --> REC["Recommendation & Pathway Engine"]
    API --> ASST["AI Explanation Assistant (LLM API / Local Analytical Fallback)"]
    AI --> DB[("PostgreSQL + pgvector / SQLite Fallback")]
    GAP --> DB
    REC --> DB
    REC --> EXT["Integration Adapters (iGOT Karmayogi / NSSTA TPAC)"]
```

## 2. Relational Database Schema (13 Core Tables)

1. **`users`**: Authentication credentials, RBAC role (`Learner`, `Trainer`, `Administrator`), reset tokens.
2. **`departments`**: Official statistical divisions (NSSO, NAD, PSD, SSD, ESD, DIID, NSSTA).
3. **`job_roles`**: Standardized statistical cadres and grades.
4. **`employee_profiles`**: Officer metadata, assignments, qualifications, experience, declared skill arrays, career goals.
5. **`competencies`**: 34 competencies across 4 categories with NLP keywords, emerging flag, and 384-dim `EmbeddingVector`.
6. **`role_competencies`**: Configurable required proficiency level (`0–5`) and priority weight per job role.
7. **`user_competencies`**: Current effective level alongside separate `self_declared_level`, `ai_inferred_level`, `verified_level`, `source_type`, confidence score, and AI explanation.
8. **`assessment_results`**: Immutable audit log of AI profile analyses, questionnaire attempts, and manual ratings.
9. **`skill_gap_reports`**: Stored role-readiness scores, domain scores, missing/weak/critical/achieved lists, and narrative summary.
10. **`learning_resources`**: Sample course catalogue (`iGOT Karmayogi`, `NSSTA TPAC`, `Internal Learning`) with embeddings and sequence orders.
11. **`course_recommendations`**: Ranked course matches with `score_breakdown` and explainable `reason`.
12. **`learning_pathways`**: Sequenced Beginner → Intermediate → Advanced learning roadmaps per target competency.
13. **`learning_progress`**: Course status (`pending`, `in_progress`, `completed`), percentage, and timestamps.

## 3. REST API Reference

Interactive Swagger UI is served automatically at `/docs` and ReDoc at `/redoc`.

### Authentication
- `POST /api/auth/register` — Register a new officer account and initialize profile.
- `POST /api/auth/login` — Authenticate credentials and issue JWT bearer token.
- `POST /api/auth/forgot-password` — Generate time-limited reset token.
- `POST /api/auth/reset-password` — Reset password using token.
- `GET /api/auth/me` — Fetch authenticated user profile.

### Employee Profile & Reference Data
- `POST /api/profile` — Create or update employee profile.
- `GET /api/profile/{user_id}` — Retrieve employee profile (owner or Trainer/Admin).
- `PUT /api/profile/{user_id}` — Update employee profile.
- `GET /api/departments` — List statistical divisions.
- `GET /api/roles` — List standardized job roles.

### Competency Framework
- `GET /api/competencies` — List all framework competencies (optional `?category=` filter).
- `POST /api/competencies` — Add a new competency (Trainer/Admin only).
- `GET /api/competencies/user/{user_id}` — Retrieve user competency ledger with provenance & AI explanations.
- `GET /api/roles/{role_id}/competencies` — Fetch required competency matrix for a job role.
- `PUT /api/roles/{role_id}/competencies` — Configure required levels for a job role (Trainer/Admin only).

### AI Competency Assessment Engine
- `GET /api/assessment/questions` — Retrieve verification questionnaire items (answer keys stripped).
- `POST /api/assessment` — Execute assessment (`ai_profile_analysis` | `questionnaire` | `manual_assessment`).
- `GET /api/assessment/{user_id}` — Retrieve historical assessment audit records.

### Skill Gap Analysis
- `POST /api/skill-gap/analyze` — Compute and store a new skill gap report.
- `GET /api/skill-gap/{user_id}` — Retrieve latest skill gap report.

### Recommendations & Learning Pathways
- `POST /api/recommendations/generate` — Rank courses and build sequenced learning pathways.
- `GET /api/recommendations/{user_id}` — List personalized course recommendations with score breakdowns.
- `GET /api/learning-path/{user_id}` — Retrieve Beginner → Advanced pathways and completion metrics.
- `POST /api/learning-progress` — Update course status (`pending`, `in_progress`, `completed`).
- `GET /api/resources` — Browse sample learning resource catalogue.
- `GET /api/integrations/status` — Check iGOT Karmayogi and NSSTA TPAC adapter status.

### Dashboards & AI Assistant
- `GET /api/dashboard/learner/{user_id}` — Consolidated learner metrics, charts, gaps, recommendations, pathways.
- `GET /api/dashboard/admin` — Workforce analytics (filterable by `department` and `job_role`, Trainer/Admin only).
- `POST /api/assistant/ask` — Query the AI Explanation Assistant.
- `GET /api/health` — System health, database dialect, embedding engine, and LLM configuration status.
