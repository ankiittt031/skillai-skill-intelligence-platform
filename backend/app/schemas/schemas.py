from datetime import datetime
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, EmailStr, Field


# ---------- Auth Schemas ----------
class UserRegister(BaseModel):
    email: EmailStr
    full_name: str = Field(..., min_length=2, max_length=150)
    password: str = Field(..., min_length=6, max_length=128)
    role: Literal["Learner", "Trainer", "Administrator"] = "Learner"
    department_name: Optional[str] = "National Sample Survey Office (NSSO)"
    designation: Optional[str] = "Statistical Officer"
    job_role_title: Optional[str] = "Statistical Officer"


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    email: EmailStr
    reset_token: str
    new_password: str = Field(..., min_length=6, max_length=128)


class UserOut(BaseModel):
    id: int
    email: EmailStr
    full_name: str
    role: str
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------- Profile Schemas ----------
class ProfileUpsert(BaseModel):
    user_id: Optional[int] = None
    employee_id: str = Field(..., min_length=2, max_length=50)
    name: str = Field(..., min_length=2, max_length=150)
    email: EmailStr
    department_name: str = Field(..., min_length=2, max_length=200)
    designation: str = Field(..., min_length=2, max_length=150)
    job_role_title: str = Field(..., min_length=2, max_length=150)
    current_assignment: Optional[str] = ""
    educational_qualification: Optional[str] = ""
    work_experience_years: float = Field(default=0.0, ge=0.0, le=60.0)
    work_experience_summary: Optional[str] = ""
    previous_training: Optional[str] = ""
    existing_technical_skills: List[str] = Field(default_factory=list)
    statistical_skills: List[str] = Field(default_factory=list)
    behavioural_skills: List[str] = Field(default_factory=list)
    career_goals: Optional[str] = ""


class ProfileOut(BaseModel):
    id: int
    user_id: int
    employee_id: str
    name: str
    email: EmailStr
    department_id: Optional[int]
    department_name: str
    designation: str
    job_role_id: Optional[int]
    job_role_title: str
    current_assignment: Optional[str]
    educational_qualification: Optional[str]
    work_experience_years: float
    work_experience_summary: Optional[str]
    previous_training: Optional[str]
    existing_technical_skills: List[str]
    statistical_skills: List[str]
    behavioural_skills: List[str]
    career_goals: Optional[str]
    updated_at: datetime

    model_config = {"from_attributes": True}


# ---------- Competency Schemas ----------
class CompetencyCreate(BaseModel):
    code: str = Field(..., min_length=2, max_length=64)
    name: str = Field(..., min_length=2, max_length=150)
    category: Literal[
        "Statistical Competencies",
        "Technical Competencies",
        "Digital Governance",
        "Behavioural and Managerial",
    ]
    description: str
    keywords: List[str] = Field(default_factory=list)
    is_emerging: bool = False


class CompetencyOut(BaseModel):
    id: int
    code: str
    name: str
    category: str
    description: str
    keywords: List[str]
    is_emerging: bool

    model_config = {"from_attributes": True}


class UserCompetencyOut(BaseModel):
    id: int
    user_id: int
    competency_id: int
    competency_name: str
    category: str
    current_level: int
    self_declared_level: Optional[int]
    ai_inferred_level: Optional[int]
    verified_level: Optional[int]
    source_type: str
    confidence_score: float
    explanation: Optional[str]
    updated_at: datetime


class RoleCompetencyUpdateItem(BaseModel):
    competency_id: int
    required_level: int = Field(..., ge=0, le=5)
    priority_weight: float = Field(default=1.0, ge=0.5, le=3.0)


class RoleCompetencyUpdate(BaseModel):
    requirements: List[RoleCompetencyUpdateItem]


# ---------- Assessment Schemas ----------
class ManualSkillItem(BaseModel):
    competency_id: int
    level: int = Field(..., ge=0, le=5)
    notes: Optional[str] = None


class QuestionnaireAnswer(BaseModel):
    question_id: str
    selected_option_index: int = Field(..., ge=0, le=5)


class AssessmentRequest(BaseModel):
    user_id: Optional[int] = None
    mode: Literal["ai_profile_analysis", "manual_assessment", "questionnaire"] = "ai_profile_analysis"
    manual_skills: List[ManualSkillItem] = Field(default_factory=list)
    questionnaire_answers: List[QuestionnaireAnswer] = Field(default_factory=list)


class AssessmentResultOut(BaseModel):
    id: int
    user_id: int
    assessment_type: str
    overall_score: float
    skills_evaluated_count: int
    summary: str
    details: Dict[str, Any]
    created_at: datetime

    model_config = {"from_attributes": True}


# ---------- Skill Gap Schemas ----------
class SkillGapAnalyzeRequest(BaseModel):
    user_id: Optional[int] = None


class SkillGapReportOut(BaseModel):
    id: int
    user_id: int
    job_role_title: str
    overall_competency_score: float
    domain_scores: Dict[str, Any]
    missing_skills: List[Dict[str, Any]]
    weak_competencies: List[Dict[str, Any]]
    critical_skill_gaps: List[Dict[str, Any]]
    achieved_competencies: List[Dict[str, Any]]
    priority_breakdown: Dict[str, int]
    detailed_items: List[Dict[str, Any]]
    narrative_summary: str
    created_at: datetime

    model_config = {"from_attributes": True}


# ---------- Recommendations & Learning Schemas ----------
class RecommendationGenerateRequest(BaseModel):
    user_id: Optional[int] = None


class CourseRecommendationOut(BaseModel):
    id: int
    resource_id: int
    code: str
    title: str
    provider: str
    is_sample_catalogue: bool
    related_skill: str
    difficulty_level: str
    duration_hours: float
    priority: str
    relevance_score: float
    semantic_similarity: float
    gap_addressed: int
    reason: str
    expected_outcome: str
    course_url: Optional[str]
    score_breakdown: Dict[str, Any]
    progress_status: str = "pending"
    progress_percent: int = 0


class LearningProgressUpdate(BaseModel):
    user_id: Optional[int] = None
    resource_id: int
    status: Literal["pending", "in_progress", "completed"]
    progress_percent: int = Field(default=0, ge=0, le=100)
    notes: Optional[str] = None


class AssistantQuestionRequest(BaseModel):
    question: str = Field(..., min_length=2, max_length=1000)
    user_id: Optional[int] = None
