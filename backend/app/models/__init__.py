from sqlalchemy import Column, Integer, String, DateTime, Text, ForeignKey, Boolean
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    name = Column(String(255), nullable=False)
    password_hash = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    projects = relationship("Project", back_populates="owner")
    builds = relationship("Build", back_populates="owner")
    ai_connections = relationship("AIConnection", back_populates="owner")


class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    framework = Column(String(100), nullable=False)
    status = Column(String(50), default="active")
    zip_path = Column(String(500))
    detected_structure = Column(Text)
    owner_id = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    owner = relationship("User", back_populates="projects")
    builds = relationship("Build", back_populates="project")


class Build(Base):
    __tablename__ = "builds"

    id = Column(Integer, primary_key=True, index=True)
    build_id = Column(String(100), unique=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    build_type = Column(String(20))  # apk or aab
    status = Column(String(50), default="pending")  # pending, running, success, failed
    output_path = Column(String(500))
    file_size = Column(Integer)
    logs = Column(Text)
    duration = Column(String(50))
    owner_id = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    completed_at = Column(DateTime(timezone=True))

    project = relationship("Project", back_populates="builds")
    owner = relationship("User", back_populates="builds")
    reports = relationship("Report", back_populates="build")


class AIConnection(Base):
    __tablename__ = "ai_connections"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    provider = Column(String(100), nullable=False)
    model = Column(String(200), nullable=False)
    api_key_encrypted = Column(Text, nullable=False)
    endpoint = Column(String(500))
    is_default = Column(Boolean, default=False)
    is_connected = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    owner = relationship("User", back_populates="ai_connections")


class Report(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True)
    report_id = Column(String(100), unique=True, index=True)
    build_id = Column(Integer, ForeignKey("builds.id"))
    status = Column(String(50))  # passed, failed, running
    tests_passed = Column(Integer, default=0)
    tests_total = Column(Integer, default=0)
    duration = Column(String(50))
    risk_level = Column(String(50))  # low, medium, high
    evidence_path = Column(String(500))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    build = relationship("Build", back_populates="reports")
