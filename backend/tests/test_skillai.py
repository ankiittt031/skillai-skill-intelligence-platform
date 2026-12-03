import asyncio
import os
import sys
import httpx
import pytest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

os.environ["DATABASE_URL"] = "sqlite:///./test_skillai.db"

from app.core.database import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.services.seed_data import seed_database  # noqa: E402


@pytest.fixture(scope="module", autouse=True)
def setup_test_db():
    if os.path.exists("test_skillai.db"):
        os.remove("test_skillai.db")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield
    engine.dispose()
    if os.path.exists("test_skillai.db"):
        os.remove("test_skillai.db")


def _run(coro):
    return asyncio.run(coro)


async def _req(method: str, path: str, **kwargs):
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        return await client.request(method, path, **kwargs)


def _login(email: str, password: str):
    resp = _run(_req("POST", "/api/auth/login", json={"email": email, "password": password}))
    assert resp.status_code == 200, resp.text
    return resp.json()


def test_health_and_seed_data():
    resp = _run(_req("GET", "/api/health"))
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "healthy"

    auth = _login("learner@mospi.gov.in", "Learner@123")
    headers = {"Authorization": f"Bearer {auth['access_token']}"}
    user_id = auth["user"]["id"]

    comps = _run(_req("GET", "/api/competencies", headers=headers))
    assert comps.status_code == 200
    assert len(comps.json()) == 34

    dash = _run(_req("GET", f"/api/dashboard/learner/{user_id}", headers=headers))
    assert dash.status_code == 200
    d = dash.json()
    assert d["profile_complete"] is True
    assert d["overall_competency_score"] > 0
    assert len(d["recommended_courses"]) > 0
    assert len(d["learning_path"]["pathways"]) > 0


def test_register_profile_ai_assessment_and_conservative_scoring():
    reg = _run(
        _req(
            "POST",
            "/api/auth/register",
            json={
                "email": "new.officer@mospi.gov.in",
                "full_name": "Vikram Desai",
                "password": "Password@123",
                "role": "Learner",
            },
        )
    )
    assert reg.status_code == 201, reg.text
    token = reg.json()["access_token"]
    user_id = reg.json()["user"]["id"]
    headers = {"Authorization": f"Bearer {token}"}

    prof = _run(
        _req(
            "PUT",
            f"/api/profile/{user_id}",
            headers=headers,
            json={
                "employee_id": "MOSPI-NEW-999",
                "name": "Vikram Desai",
                "email": "new.officer@mospi.gov.in",
                "department_name": "National Sample Survey Office (NSSO)",
                "designation": "Statistical Officer",
                "job_role_title": "Statistical Officer",
                "current_assignment": "Routine survey form checks",
                "educational_qualification": "B.Sc. Statistics",
                "work_experience_years": 1.0,
                "work_experience_summary": "1 year assisting field teams",
                "previous_training": "",
                "existing_technical_skills": ["Python", "Machine Learning"],
                "statistical_skills": ["Survey Design"],
                "behavioural_skills": ["Ethics"],
                "career_goals": "Learn Python, SQL, and ML for official survey processing",
            },
        )
    )
    assert prof.status_code == 200

    assess = _run(
        _req(
            "POST",
            "/api/assessment",
            headers=headers,
            json={"user_id": user_id, "mode": "ai_profile_analysis"},
        )
    )
    assert assess.status_code == 200, assess.text

    user_comps = _run(_req("GET", f"/api/competencies/user/{user_id}", headers=headers)).json()
    by_name = {c["competency_name"]: c for c in user_comps}
    assert by_name["Python"]["current_level"] < 4
    assert by_name["Machine Learning"]["current_level"] < 4
    assert by_name["Python"]["source_type"] in ("self_declared", "ai_inferred")
    assert by_name["Python"]["verified_level"] is None

    q_resp = _run(
        _req(
            "POST",
            "/api/assessment",
            headers=headers,
            json={
                "user_id": user_id,
                "mode": "questionnaire",
                "questionnaire_answers": [
                    {"question_id": "Q_TECH_1", "selected_option_index": 2},
                    {"question_id": "Q_TECH_2", "selected_option_index": 2},
                ],
            },
        )
    )
    assert q_resp.status_code == 200
    assert q_resp.json()["overall_score"] == 100.0

    gap_resp = _run(_req("POST", "/api/skill-gap/analyze", headers=headers, json={"user_id": user_id}))
    assert gap_resp.status_code == 200
    gap_data = gap_resp.json()
    assert 0.0 <= gap_data["overall_competency_score"] <= 100.0
    assert len(gap_data["detailed_items"]) > 0

    rec_resp = _run(_req("POST", "/api/recommendations/generate", headers=headers, json={"user_id": user_id}))
    assert rec_resp.status_code == 200
    recs = rec_resp.json()
    assert len(recs) > 0
    assert all(r["is_sample_catalogue"] is True for r in recs)

    first_res_id = recs[0]["resource_id"]
    prog_resp = _run(
        _req(
            "POST",
            "/api/learning-progress",
            headers=headers,
            json={"user_id": user_id, "resource_id": first_res_id, "status": "completed", "progress_percent": 100},
        )
    )
    assert prog_resp.status_code == 200
    assert prog_resp.json()["status"] == "completed"

    lp_resp = _run(_req("GET", f"/api/learning-path/{user_id}", headers=headers))
    assert lp_resp.status_code == 200
    assert len(lp_resp.json()["pathways"]) > 0

    for question in [
        "What are my major skill gaps?",
        "Why is Python recommended?",
        "Which competency should I improve first?",
        "How can I improve my competency score?",
    ]:
        ask_resp = _run(
            _req(
                "POST",
                "/api/assistant/ask",
                headers=headers,
                json={"user_id": user_id, "question": question},
            )
        )
        assert ask_resp.status_code == 200
        assert ask_resp.json()["is_llm_generated"] is False
        assert ask_resp.json()["engine_used"] == "local_analytical_engine"


def test_rbac_admin_dashboard_and_role_matrix():
    learner = _login("learner@mospi.gov.in", "Learner@123")
    l_headers = {"Authorization": f"Bearer {learner['access_token']}"}
    assert _run(_req("GET", "/api/dashboard/admin", headers=l_headers)).status_code == 403
    assert (
        _run(
            _req(
                "POST",
                "/api/competencies",
                headers=l_headers,
                json={
                    "code": "TEST_COMP",
                    "name": "Test Comp",
                    "category": "Technical Competencies",
                    "description": "Unauthorized test",
                },
            )
        ).status_code
        == 403
    )

    # Trainer verifies a learner's manual competency
    trainer = _login("trainer@nssta.gov.in", "Trainer@123")
    t_headers = {"Authorization": f"Bearer {trainer['access_token']}"}
    comps = _run(_req("GET", "/api/competencies", headers=t_headers)).json()
    sql_comp = next(c for c in comps if c["name"] == "SQL")

    verify_resp = _run(
        _req(
            "POST",
            "/api/assessment",
            headers=t_headers,
            json={
                "user_id": learner["user"]["id"],
                "mode": "manual_assessment",
                "manual_skills": [{"competency_id": sql_comp["id"], "level": 3, "notes": "NSSTA lab passed"}],
            },
        )
    )
    assert verify_resp.status_code == 200
    u_comps = _run(_req("GET", f"/api/competencies/user/{learner['user']['id']}", headers=t_headers)).json()
    sql_uc = next(uc for uc in u_comps if uc["competency_name"] == "SQL")
    assert sql_uc["verified_level"] == 3
    assert sql_uc["source_type"] == "assessment_verified"

    # Admin analytics & filtering
    admin = _login("admin@mospi.gov.in", "Admin@123")
    a_headers = {"Authorization": f"Bearer {admin['access_token']}"}
    adm_dash = _run(_req("GET", "/api/dashboard/admin", headers=a_headers))
    assert adm_dash.status_code == 200
    data = adm_dash.json()
    assert data["total_registered_employees"] >= 6
    assert len(data["department_competency_distribution"]) > 0
    assert len(data["most_common_missing_skills"]) > 0

    filtered = _run(
        _req(
            "GET",
            "/api/dashboard/admin?department=National%20Sample%20Survey%20Office%20(NSSO)",
            headers=a_headers,
        )
    )
    assert filtered.status_code == 200
    assert filtered.json()["total_registered_employees"] >= 1


def test_forgot_and_reset_password():
    fp = _run(_req("POST", "/api/auth/forgot-password", json={"email": "rajesh.verma@mospi.gov.in"}))
    assert fp.status_code == 200
    token = fp.json()["demo_reset_token"]
    assert token

    rp = _run(
        _req(
            "POST",
            "/api/auth/reset-password",
            json={
                "email": "rajesh.verma@mospi.gov.in",
                "reset_token": token,
                "new_password": "NewPassword@123",
            },
        )
    )
    assert rp.status_code == 200
    login_new = _run(
        _req(
            "POST",
            "/api/auth/login",
            json={"email": "rajesh.verma@mospi.gov.in", "password": "NewPassword@123"},
        )
    )
    assert login_new.status_code == 200
