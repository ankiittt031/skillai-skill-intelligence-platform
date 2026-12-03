from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from app.core.database import Base, EmbeddingVector


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    full_name = Column(String(150), nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(32), nullable=False, default="Learner")  # Learner | Trainer | Administrator
    is_active = Column(Boolean, default=True, nullable=False)
    reset_token = Column(String(255), nullable=True)
    reset_token_expires_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    profile = relationship("EmployeeProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    competencies = relationship("UserCompetency", back_populates="user", cascade="all, delete-orphan")
    assessments = relationship("AssessmentResult", back_populates="user", cascade="all, delete-orphan")
    skill_gap_reports = relationship("SkillGapReport", back_populates="user", cascade="all, delete-orphan")
    recommendations = relationship("CourseRecommendation", back_populates="user", cascade="all, delete-orphan")
    pathways = relationship("LearningPathway", back_populates="user", cascade="all, delete-orphan")
    learning_progress = relationship("LearningProgress", back_populates="user", cascade="all, delete-orphan")


class Department(Base):
    __tablename__ = "departments"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(32), unique=True, nullable=False)
    name = Column(String(200), unique=True, nullable=False)
    description = Column(Text, nullable=True)

    profiles = relationship("EmployeeProfile", back_populates="department")


class JobRole(Base):
    __tablename__ = "job_roles"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(50), unique=True, nullable=False)
    title = Column(String(150), unique=True, nullable=False)
    grade = Column(String(80), nullable=True)
    description = Column(Text, nullable=True)

    profiles = relationship("EmployeeProfile", back_populates="job_role")
    role_competencies = relationship("RoleCompetency", back_populates="job_role", cascade="all, delete-orphan")


class EmployeeProfile(Base):
    __tablename__ = "employee_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    employee_id = Column(String(50), unique=True, nullable=False, index=True)
    name = Column(String(150), nullable=False)
    email = Column(String(255), nullable=False)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=True)
    department_name = Column(String(200), nullable=False)
    designation = Column(String(150), nullable=False)
    job_role_id = Column(Integer, ForeignKey("job_roles.id"), nullable=True)
    job_role_title = Column(String(150), nullable=False)
    current_assignment = Column(Text, nullable=True)
    educational_qualification = Column(Text, nullable=True)
    work_experience_years = Column(Float, default=0.0, nullable=False)
    work_experience_summary = Column(Text, nullable=True)
    previous_training = Column(Text, nullable=True)
    existing_technical_skills = Column(JSON, default=list, nullable=False)
    statistical_skills = Column(JSON, default=list, nullable=False)
    behavioural_skills = Column(JSON, default=list, nullable=False)
    career_goals = Column(Text, nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="profile")
    department = relationship("Department", back_populates="profiles")
    job_role = relationship("JobRole", back_populates="profiles")


class Competency(Base):
    __tablename__ = "competencies"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(64), unique=True, nullable=False, index=True)
    name = Column(String(150), unique=True, nullable=False)
    category = Column(String(100), nullable=False, index=True)
    description = Column(Text, nullable=False)
    keywords = Column(JSON, default=list, nullable=False)
    is_emerging = Column(Boolean, default=False, nullable=False)
    embedding = Column(EmbeddingVector(384), nullable=True)

    role_requirements = relationship("RoleCompetency", back_populates="competency", cascade="all, delete-orphan")
    user_levels = relationship("UserCompetency", back_populates="competency", cascade="all, delete-orphan")
    resources = relationship("LearningResource", back_populates="competency")


class RoleCompetency(Base):
    __tablename__ = "role_competencies"
    __table_args__ = (UniqueConstraint("job_role_id", "competency_id", name="uq_role_competency"),)

    id = Column(Integer, primary_key=True, index=True)
    job_role_id = Column(Integer, ForeignKey("job_roles.id", ondelete="CASCADE"), nullable=False)
    competency_id = Column(Integer, ForeignKey("competencies.id", ondelete="CASCADE"), nullable=False)
    required_level = Column(Integer, nullable=False, default=3)  # 0 to 5
    priority_weight = Column(Float, nullable=False, default=1.0)

    job_role = relationship("JobRole", back_populates="role_competencies")
    competency = relationship("Competency", back_populates="role_requirements")


class UserCompetency(Base):
    __tablename__ = "user_competencies"
    __table_args__ = (UniqueConstraint("user_id", "competency_id", name="uq_user_competency"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    competency_id = Column(Integer, ForeignKey("competencies.id", ondelete="CASCADE"), nullable=False)
    current_level = Column(Integer, nullable=False, default=0)  # 0 to 5
    self_declared_level = Column(Integer, nullable=True)
    ai_inferred_level = Column(Integer, nullable=True)
    verified_level = Column(Integer, nullable=True)
    source_type = Column(String(32), nullable=False, default="ai_inferred")  # self_declared | ai_inferred | assessment_verified
    confidence_score = Column(Float, nullable=False, default=0.5)
    explanation = Column(Text, nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="competencies")
    competency = relationship("Competency", back_populates="user_levels")


class AssessmentResult(Base):
    __tablename__ = "assessment_results"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    assessment_type = Column(String(40), nullable=False)  # ai_profile_analysis | manual_assessment | questionnaire
    overall_score = Column(Float, nullable=False, default=0.0)
    skills_evaluated_count = Column(Integer, nullable=False, default=0)
    summary = Column(Text, nullable=False)
    details = Column(JSON, default=dict, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", back_populates="assessments")


class SkillGapReport(Base):
    __tablename__ = "skill_gap_reports"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    job_role_title = Column(String(150), nullable=False)
    overall_competency_score = Column(Float, nullable=False, default=0.0)
    domain_scores = Column(JSON, default=dict, nullable=False)
    missing_skills = Column(JSON, default=list, nullable=False)
    weak_competencies = Column(JSON, default=list, nullable=False)
    critical_skill_gaps = Column(JSON, default=list, nullable=False)
    achieved_competencies = Column(JSON, default=list, nullable=False)
    priority_breakdown = Column(JSON, default=dict, nullable=False)
    detailed_items = Column(JSON, default=list, nullable=False)
    narrative_summary = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", back_populates="skill_gap_reports")


class LearningResource(Base):
    __tablename__ = "learning_resources"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(64), unique=True, nullable=False, index=True)
    title = Column(String(250), nullable=False)
    provider = Column(String(80), nullable=False, index=True)  # iGOT Karmayogi | NSSTA TPAC | Internal Learning
    is_sample_catalogue = Column(Boolean, default=True, nullable=False)
    competency_id = Column(Integer, ForeignKey("competencies.id"), nullable=True)
    related_skill = Column(String(150), nullable=False)
    difficulty_level = Column(String(32), nullable=False)  # Beginner | Intermediate | Advanced
    target_level = Column(Integer, nullable=False, default=2)  # Target proficiency 1-5
    sequence_order = Column(Integer, nullable=False, default=1)
    duration_hours = Column(Float, nullable=False, default=4.0)
    description = Column(Text, nullable=False)
    expected_outcome = Column(Text, nullable=False)
    course_url = Column(String(500), nullable=True)
    tags = Column(JSON, default=list, nullable=False)
    embedding = Column(EmbeddingVector(384), nullable=True)

    competency = relationship("Competency", back_populates="resources")
    recommendations = relationship("CourseRecommendation", back_populates="resource", cascade="all, delete-orphan")
    progress_records = relationship("LearningProgress", back_populates="resource", cascade="all, delete-orphan")


class CourseRecommendation(Base):
    __tablename__ = "course_recommendations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    resource_id = Column(Integer, ForeignKey("learning_resources.id", ondelete="CASCADE"), nullable=False)
    priority = Column(String(32), nullable=False)  # Critical | High | Medium | Low
    relevance_score = Column(Float, nullable=False, default=0.0)
    semantic_similarity = Column(Float, nullable=False, default=0.0)
    gap_addressed = Column(Integer, nullable=False, default=0)
    reason = Column(Text, nullable=False)
    score_breakdown = Column(JSON, default=dict, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", back_populates="recommendations")
    resource = relationship("LearningResource", back_populates="recommendations")


class LearningPathway(Base):
    __tablename__ = "learning_pathways"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    target_competency = Column(String(150), nullable=False)
    current_level = Column(Integer, nullable=False, default=0)
    target_level = Column(Integer, nullable=False, default=3)
    expected_improvement = Column(Float, nullable=False, default=0.0)
    steps = Column(JSON, default=list, nullable=False)  # Ordered list of steps with resource_id, title, difficulty, status
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", back_populates="pathways")


class LearningProgress(Base):
    __tablename__ = "learning_progress"
    __table_args__ = (UniqueConstraint("user_id", "resource_id", name="uq_user_resource_progress"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    resource_id = Column(Integer, ForeignKey("learning_resources.id", ondelete="CASCADE"), nullable=False)
    status = Column(String(32), nullable=False, default="pending")  # pending | in_progress | completed
    progress_percent = Column(Integer, nullable=False, default=0)
    notes = Column(Text, nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="learning_progress")
    resource = relationship("LearningResource", back_populates="progress_records")
