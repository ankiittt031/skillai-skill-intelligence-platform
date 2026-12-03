# SkillAI – AI-Powered Skill Intelligence & Personalized Learning Recommendation Platform

**Domain:** India’s Official Statistical System (MoSPI / NSSO / NSSTA)  
**Module:** AI Skill Intelligence Module (Ankit’s Module — standalone & LMS-integration-ready)

---

## Key Features
- **JWT Authentication & RBAC (Module A):** Login, Officer Registration, Forgot/Reset Password, and Role-Based Access Control (`Learner`, `Trainer`, `Administrator`) with pre-seeded demo accounts.
- **Officer Competency Profile (Module B):** Full profile creation and editing covering qualifications, assignments, experience, prior training, technical/statistical/behavioural skills, and career goals.
- **Official Statistical Competency Framework (Module C):** 34 competencies organized into 4 pillars (*Statistical Competencies*, *Technical Competencies*, *Digital Governance*, *Behavioural & Managerial*) on a 0–5 proficiency scale with Admin/Trainer configurable Job Role matrices.
- **Explainable AI Competency Assessment Engine (Module D):**
  - NLP phrase extraction + 384-dim semantic vector matching + conservative rule-based proficiency scoring.
  - Explicitly separates **Self-Declared**, **AI-Inferred**, and **Assessment-Verified** competencies (never assumes Expert level from mere keyword presence).
  - Includes a 12-question **Verification Questionnaire** and **Manual Rating** modes.
- **Automated Skill Gap Analysis (Module E):** Computes `Skill Gap = Required Level − Current Level`, weighted readiness score, domain attainment, missing skills, critical gaps, and narrative reports.
- **Personalized Course Recommendations & Learning Pathways (Modules F & G):**
  - Ranks clearly labelled **sample catalogue** courses across **iGOT Karmayogi**, **NSSTA TPAC**, and **Internal Learning** using a transparent multi-factor formula (45% Gap Severity + 25% Semantic Match + 20% Difficulty Fit + 10% Novelty).
  - Builds sequenced Beginner → Intermediate → Advanced learning roadmaps with interactive progress tracking.
  - Includes integration-ready adapter interfaces (`IGOTKarmayogiAdapter`, `NSSTATPACAdapter`) for future official API credentials.
- **AI Explanation Assistant (Module H):** Grounded Q&A assistant supporting external OpenAI-compatible LLM APIs when configured, with a transparent **Local Analytical Engine** fallback.
- **Learner & Admin Analytics Dashboards (Modules I & J):** Interactive Recharts visualizations (Radar, Bar, Horizontal Bar, Pie), department/role filters, emerging skill demand, and workforce directory.

---

## Project Structure

```text
Capstone/
├── backend/
│   ├── app/
│   │   ├── api/            # FastAPI routers (auth, profile, competencies, assessment, skill_gap, recommendations, dashboard)
│   │   ├── core/           # Settings, SQLAlchemy + pgvector/SQLite DB, JWT & bcrypt security
│   │   ├── models/         # 13 relational SQLAlchemy ORM tables
│   │   ├── schemas/        # Pydantic v2 request/response schemas
│   │   └── services/       # AI assessment, skill gap, recommender, assistant, seed data, integrations
│   ├── tests/              # Automated unit & integration tests
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/            # Fetch REST client
│   │   ├── components/     # GovTech Layout shell & status badges
│   │   ├── context/        # Auth & Light/Dark theme context
│   │   └── pages/          # 10 full-featured React pages
│   ├── Dockerfile
│   └── package.json
├── docs/
│   ├── PROJECT_REPORT.md
│   └── ARCHITECTURE_AND_API.md
├── migrations/
│   └── 001_init_pgvector.sql
├── docker-compose.yml
└── .env.example
```

---

## Local Setup & Running Instructions

### Option 1: Run Locally (Zero-Config SQLite + Vector Similarity Fallback)

#### 1. Backend (FastAPI)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
- API Docs (Swagger UI): `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/api/health`

#### 2. Frontend (React + Vite + Tailwind)
```powershell
cd frontend
npm install
npm run dev
```
- Web Application: `http://localhost:5173`

### Option 2: Docker Compose (PostgreSQL + `pgvector`)
```powershell
docker compose up --build
```
This launches `pgvector/pgvector:pg16`, runs `migrations/001_init_pgvector.sql`, starts the FastAPI backend on port `8000`, and serves the Vite frontend on port `5173`.

---

## Demo Accounts (Sample Data)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Learner** (Statistical Officer, NSSO) | `learner@mospi.gov.in` | `Learner@123` |
| **Learner** (Data Scientist, DIID) | `priya.nair@mospi.gov.in` | `Learner@123` |
| **Learner** (Junior Statistical Officer, PSD) | `rajesh.verma@mospi.gov.in` | `Learner@123` |
| **Learner** (Senior Statistical Officer, NAD) | `meera.iyer@mospi.gov.in` | `Learner@123` |
| **Trainer** (Faculty, NSSTA) | `trainer@nssta.gov.in` | `Trainer@123` |
| **Administrator** (Director, DIID) | `admin@mospi.gov.in` | `Admin@123` |

---

## Running Tests
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest tests\test_skillai.py -v
```

---

## External API Limitations & Integration Notes
- **iGOT Karmayogi & NSSTA TPAC:** Course entries are clearly marked as **Sample Catalogue Data**. Configure `IGOT_API_BASE_URL` / `IGOT_API_KEY` and `NSSTA_API_BASE_URL` / `NSSTA_API_KEY` in `.env` when official portal credentials are available.
- **External LLM:** Leave `LLM_API_KEY` blank to run the deterministic **Local Analytical Engine** (never fabricates LLM output). Set `LLM_PROVIDER=openai` and `LLM_API_KEY` in `.env` to enable external LLM synthesis.
