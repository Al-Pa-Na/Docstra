from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from pydantic import BaseModel
from database import SessionLocal, User, Appointment, Report
import nlp_engine
import services.summary_service as ai_service
from datetime import datetime
import pandas as pd
import io
import os

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# --- DATA MODELS ---
class UserSignup(BaseModel):
    username: str
    password: str
    role: str
    department: str = None

class UserLogin(BaseModel):
    username: str
    password: str

class TriageRequest(BaseModel):
    symptoms: str

class AppointmentRequest(BaseModel):
    patient_name: str
    symptoms: str

class AssignRequest(BaseModel):
    appointment_id: int
    department: str

class SummaryRequest(BaseModel):
    department: str
    symptoms: str
    patient_name: str

class QueryRequest(BaseModel):
    patient_name: str
    query: str

# --- AUTH ---
@app.post("/signup")
def signup(user: UserSignup, db: Session = Depends(get_db)):
    db_user = db.query(User).filter(User.username == user.username).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Username exists")
    new_user = User(username=user.username, password=user.password, role=user.role, department=user.department)
    db.add(new_user)
    db.commit()
    return {"message": "Created"}

@app.post("/login")
def login(user: UserLogin, db: Session = Depends(get_db)):
    db_user = db.query(User).filter(User.username == user.username, User.password == user.password).first()
    if not db_user:
        raise HTTPException(status_code=400, detail="Invalid")
    return {"username": db_user.username, "role": db_user.role, "department": db_user.department}

# --- SMART TRIAGE ---
@app.post("/triage")
def triage_only(req: TriageRequest):
    return {"assigned_department": nlp_engine.predict_department_triage(req.symptoms)}

@app.post("/book-appointment")
def book_appointment(req: AppointmentRequest, db: Session = Depends(get_db)):
    ai_dept = nlp_engine.predict_department_triage(req.symptoms)
    new_apt = Appointment(
        patient_name=req.patient_name,
        symptoms=req.symptoms,
        department=ai_dept,
        status="Pending",
        request_time=datetime.now().strftime("%Y-%m-%d %H:%M")
    )
    db.add(new_apt)
    db.commit()
    return {"assigned_department": ai_dept}

# --- NURSE ENDPOINTS ---
@app.get("/nurse/pending")
def get_pending(db: Session = Depends(get_db)):
    return db.query(Appointment).filter(Appointment.status == "Pending").all()

@app.get("/nurse/history") 
def get_nurse_history(db: Session = Depends(get_db)):
    return db.query(Appointment).filter(Appointment.status == "Approved").all()

@app.post("/nurse/assign")
def assign_doctor(req: AssignRequest, db: Session = Depends(get_db)):
    apt = db.query(Appointment).filter(Appointment.id == req.appointment_id).first()
    if apt:
        apt.department = req.department
        apt.status = "Approved"
        db.commit()
        print(f"✅ Nurse assigned Appointment {req.appointment_id} to {req.department}")
    return {"status": "assigned"}

# --- DOCTOR & REPORT HANDLING (SMART MODE) ---
@app.get("/doctor/appointments/{dept}")
def get_doctor_apts(dept: str, db: Session = Depends(get_db)):
    return db.query(Appointment).filter(Appointment.department == dept, Appointment.status == "Approved").all()

@app.post("/upload-report")
async def upload_report(patient_name: str = Form(...), file: UploadFile = File(...), db: Session = Depends(get_db)):
    print(f"📥 Receiving upload for: {patient_name}")
    content = await file.read()
    filename = f"storage_{patient_name}.csv"
    
    with open(filename, "wb") as f:
        f.write(content)
        
    new_report = Report(
        patient_name=patient_name,
        filename=file.filename,
        department="General",
        date=datetime.now().strftime("%Y-%m-%d")
    )
    db.add(new_report)
    db.commit()
    print(f"✅ Saved CSV as {filename}")
    
    return {"status": "CSV Saved", "filename": filename}

@app.get("/patient/reports/{username}")
def get_my_reports(username: str, db: Session = Depends(get_db)):
    return db.query(Report).filter(Report.patient_name == username).all()

# --- THE SMART READER LOGIC ---
def smart_read_csv(filename):
    """
    Intelligently reads CSVs even if they are formatted weirdly by Excel.
    """
    try:
        # Attempt 1: Standard Read
        df = pd.read_csv(filename)
        # If it read it all as 1 column, try forcing a comma separator
        if len(df.columns) == 1:
            print("⚠️ Detected single-column CSV. Attempting smart fix...")
            # Rewind and try detecting separator automatically
            df = pd.read_csv(filename, sep=None, engine='python')
        return df
    except Exception as e:
        print(f"CSV Read Error: {e}")
        return pd.DataFrame()

@app.post("/generate-summary")
def get_summary(req: SummaryRequest):
    print(f"🤖 Generating Summary for: {req.patient_name} in {req.department}")
    try:
        filename = f"storage_{req.patient_name}.csv"
        if not os.path.exists(filename):
             return {"summary": f"Error: No CSV file found for patient '{req.patient_name}'. Please upload one."}

        # USE SMART READER
        df = smart_read_csv(filename)
        
        # Clean Headers
        df.columns = df.columns.str.strip().str.title().str.replace(' ', '_')
        print(f"📊 Final Detected Columns: {df.columns.tolist()}")

        if 'Department' not in df.columns:
             return {"summary": f"System Error: CSV missing 'Department' column. Found: {df.columns.tolist()}"}
        
        # Filter Logic
        req_dept = req.department.strip()
        relevant_df = df[
            (df['Department'] == req_dept) | 
            (df['Department'] == 'General_Medicine')
        ]
        
        if relevant_df.empty:
             return {"summary": f"No records found specifically for {req_dept} in the CSV."}

        history_text = relevant_df.to_string(index=False)
        summary = ai_service.generate_soap_note(req.department, req.symptoms, history_text)
        return {"summary": summary}

    except Exception as e:
        print(f"❌ ERROR: {str(e)}")
        return {"summary": f"System Error: {str(e)}"}

@app.post("/doctor/query-data")
def query_patient_data(req: QueryRequest):
    try:
        filename = f"storage_{req.patient_name}.csv"
        if not os.path.exists(filename):
            return {"found": False, "message": "No data found."}

        # USE SMART READER
        df = smart_read_csv(filename)
        df.columns = df.columns.str.strip().str.title().str.replace(' ', '_')
        
        query = req.query.lower()
        target_metric = None
        
        if "sugar" in query or "glucose" in query: target_metric = "Fasting_Blood_Sugar"
        elif "bp" in query or "pressure" in query: target_metric = "Blood_Pressure"
        elif "pain" in query: target_metric = "Knee_Pain_Level"
            
        if target_metric and 'Test_Name' in df.columns:
            df['Test_Name'] = df['Test_Name'].str.replace(' ', '_').str.title()
            filtered = df[df['Test_Name'] == target_metric]
            return {
                "found": True, 
                "metric": target_metric, 
                "data": filtered[['Date', 'Value']].to_dict(orient='records')
            }
        return {"found": False, "message": "Metric not found in CSV."}
            
    except Exception as e:
        return {"found": False, "message": "No data found."}