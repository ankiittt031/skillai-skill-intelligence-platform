# SkillAI – AI-Powered Skill Intelligence and Personalized Learning Recommendation Platform for India’s Official Statistical System

## Academic Project Report Documentation (Ankit’s Module: AI Skill Intelligence Module)

---

### 1. Project Abstract
India’s Official Statistical System—comprising the Ministry of Statistics and Programme Implementation (MoSPI), the National Sample Survey Office (NSSO), the National Accounts Division (NAD), the Price Statistics Division (PSD), and the National Statistical Systems Training Academy (NSSTA)—relies on thousands of statistical officers whose roles are rapidly evolving with CAPI surveys, unit-level microdata analytics, machine learning, APIs, open data standards, and Digital Public Infrastructure (DPI). Traditional training allocation is largely uniform and manual, resulting in skill mismatches and suboptimal utilization of training resources such as iGOT Karmayogi and NSSTA TPAC programmes.

**SkillAI** is an AI-powered Skill Intelligence and Personalized Learning Recommendation platform designed specifically for India’s Official Statistical System. Implemented independently as the **AI Skill Intelligence Module** and architected for seamless LMS integration, SkillAI evaluates officer profiles using Natural Language Processing (NLP), semantic vector similarity (Sentence Transformers / 384-dimensional TF-IDF+SVD embeddings with `pgvector`), and conservative rule-based competency scoring across a structured 34-competency framework. It distinguishes clearly between *self-declared*, *AI-inferred*, and *assessment-verified* proficiencies, computes role-benchmarked skill gaps (`Skill Gap = Required Level − Current Level`), generates transparent multi-factor course recommendations across iGOT Karmayogi, NSSTA TPAC, and Internal Learning resources (using clearly labelled sample catalogues), constructs Beginner-to-Advanced learning pathways, and provides an explainable AI Assistant alongside Learner and Administrator analytics dashboards.

---

### 2. Problem Statement
Statistical officers across central and state statistical cadres possess diverse academic backgrounds and field experience, yet face four systemic capacity-building challenges:
1. **Unstructured Competency Visibility:** Officer capabilities are buried in resumes, previous postings, and ad-hoc training records without standardized mapping to an official statistical competency framework.
2. **Self-Assessment Inflation:** Relying purely on self-declared skill checklists causes proficiency inflation (assuming expertise from mere keyword presence) rather than evidence-backed or assessment-verified measurement.
3. **Static Role-Gap Diagnostics:** Divisions lack automated, quantitative comparisons between an officer’s current competencies and their target job role’s required competency matrix.
4. **Disconnected Training Discovery:** Officers struggle to sequence relevant courses from iGOT Karmayogi, NSSTA TPAC, and internal resources into coherent Beginner → Advanced learning pathways aligned with career goals and real skill deficits.

---

### 3. Project Objectives
1. Analyse officer profiles (qualifications, current assignments, work experience, training history, and declared skills) using structured persistence and NLP.
2. Standardize 34 official competencies across four pillars: *Statistical Competencies*, *Technical Competencies*, *Digital Governance*, and *Behavioural & Managerial*.
3. Assess competency levels conservatively on a 0–5 scale while explicitly separating *self-declared*, *AI-inferred*, and *assessment-verified* competencies with human-readable explanations.
4. Compute role-specific skill gaps (`Required Level − Current Level`), weighted readiness scores, domain attainment, missing skills, and critical priority deficits.
5. Recommend personalized training modules from iGOT Karmayogi, NSSTA TPAC, and Internal Learning sample catalogues using semantic similarity and a transparent multi-factor ranking algorithm.
6. Build sequenced Beginner → Intermediate → Advanced learning pathways and track completion progress.
7. Provide an explainable AI Assistant (supporting external LLM APIs when configured, with a grounded Local Analytical Engine fallback).
8. Deliver interactive Learner and Administrator Workforce Analytics dashboards with JWT & Role-Based Access Control.

---

### 4. Scope
- **Included Scope (AI Skill Intelligence Module):**
  - JWT Authentication & RBAC (`Learner`, `Trainer`, `Administrator`) with password reset flow.
  - Full Employee Profile CRUD and structured PostgreSQL/`pgvector` + SQLite-compatible schema (13 relational tables).
  - 34-competency official statistical framework and configurable Role-Competency Requirement Matrix.
  - Three assessment modes: AI Profile Analysis, 12-question Verification Questionnaire, and Manual Rating.
  - Automated Skill Gap Analysis engine and interactive visualizations.
  - Sample-catalogue Recommendation Engine & Sequenced Learning Pathways with progress tracking.
  - AI Explanation Assistant and Workforce Analytics Dashboard.
- **Boundary & External Integration Note:**
  - Live iGOT Karmayogi and NSSTA TPAC APIs are not invoked without official government credentials; integration-ready adapter classes (`IGOTKarmayogiAdapter`, `NSSTATPACAdapter`) and clearly labelled sample catalogue datasets are provided until credentials are supplied.

---

### 5. Methodology
1. **Competency Taxonomy & Role Matrix Design:** Defined 34 official competencies across 4 domains and mapped baseline target levels (0–5) with priority weights across 5 statistical job roles (*Junior Statistical Officer*, *Statistical Officer*, *Senior Statistical Officer*, *Data Scientist (Official Statistics)*, *Assistant Director (ISS)*).
2. **Semantic Vector Representation:** Encoded competency descriptions, keywords, and course metadata into 384-dimensional L2-normalized semantic vectors (`SentenceTransformer` when installed, or `TfidfVectorizer` + `TruncatedSVD` fallback) stored via `pgvector` on PostgreSQL or JSON vectors on SQLite.
3. **Conservative AI Assessment Engine:**
   - Extracts explicit skill terms via boundary-safe NLP phrase matching and computes profile-to-competency cosine similarity.
   - Applies conservative rule caps: self-declared skills default to Basic (Level 2) and AI-inferred skills require experience/training evidence to reach Level 3–4, never auto-assigning Expert (Level 5) without verification.
   - Verification Questionnaire and Trainer/Admin Manual Endorsements record `assessment_verified` levels separately.
4. **Skill Gap Engine:** Computes weighted role attainment (`sum(min(current, required) * weight) / sum(required * weight) * 100`), classifies priorities (*Critical*, *High*, *Medium*, *Achieved*), and builds domain-level diagnostics.
5. **Transparent Multi-Factor Course Ranking:**
   - `Total Score = 45% Gap Severity + 25% Semantic Similarity + 20% Difficulty Alignment + 10% Training Novelty`.
   - Orders matched courses by `target_level` and `sequence_order` to produce Beginner → Advanced pathways.

---

### 6. Technology Justification
| Layer | Chosen Technology | Justification |
| :--- | :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS, Recharts, Lucide Icons | Fast SPA rendering, responsive enterprise GovTech UI, interactive radar/bar/pie analytics charts, and clean light/dark theming. |
| **Backend** | Python, FastAPI, Pydantic v2, SQLAlchemy 2.x | High-performance async-capable REST APIs, automatic OpenAPI/Swagger documentation, strict schema validation, and clean ORM portability. |
| **Database** | PostgreSQL + `pgvector` (with SQLite fallback) | Relational integrity across 13 normalized tables plus native vector similarity search; zero-config SQLite fallback simplifies academic evaluation. |
| **AI / ML** | Scikit-learn, NumPy, Sentence Transformers (optional), LLM API (optional) | Explainable NLP, cosine semantic matching, deterministic gap scoring, and transparent local fallback when external LLM/GPU packages are absent. |
| **Security** | JWT (`python-jose`), `bcrypt`, RBAC dependencies | Stateless token authentication, salted password hashing, and strict role separation (`Learner`, `Trainer`, `Administrator`). |

---

### 7. Future Enhancements
1. **Live iGOT Karmayogi & NSSTA TPAC Sync:** Connect `IGOTKarmayogiAdapter` and `NSSTATPACAdapter` using OAuth2/API keys to pull live course enrollments and completion certificates.
2. **Aadhaar/Parichay SSO Integration:** Replace local JWT login with NIC Parichay / e-Pramaan Single Sign-On for production government deployment.
3. **Automated Assessment Item Bank Expansion:** Dynamically generate domain-specific scenario questions using calibrated Item Response Theory (IRT) difficulty parameters.
4. **Longitudinal Cohort Impact Analytics:** Track pre-training vs post-training verified competency uplift across annual MoSPI training calendars.
5. **Multilingual Indic Support:** Support Hindi and regional language queries in the AI Explanation Assistant and Officer Profile portal.
