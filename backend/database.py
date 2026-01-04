from sqlalchemy import create_engine, Column, Integer, String, Text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

# Create a local database file (no installation needed)
SQLALCHEMY_DATABASE_URL = "sqlite:///./docstra.db"

engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# --- TABLE DEFINITIONS ---
class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    password = Column(String) # In real prod, hash this!
    role = Column(String)     # "Patient", "Nurse", "Doctor"
    department = Column(String, nullable=True) # For Doctors

class Appointment(Base):
    __tablename__ = "appointments"
    id = Column(Integer, primary_key=True, index=True)
    patient_name = Column(String)
    symptoms = Column(Text)
    department = Column(String) # The assigned department
    status = Column(String, default="Pending") # Pending -> Approved
    request_time = Column(String)

class Report(Base):
    __tablename__ = "reports"
    id = Column(Integer, primary_key=True, index=True)
    patient_name = Column(String)
    filename = Column(String)
    department = Column(String)
    date = Column(String)

# Create tables instantly
Base.metadata.create_all(bind=engine)