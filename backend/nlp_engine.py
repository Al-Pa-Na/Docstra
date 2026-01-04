import re
from datetime import datetime
import spacy

# Load a small English model (run: python -m spacy download en_core_web_sm)
try:
    nlp = spacy.load("en_core_web_sm")
except:
    nlp = None # Fallback if not installed

DEPARTMENTS = ['Orthopedics', 'Cardiology', 'Neurology', 'General Medicine', 'Dermatology']

def extract_metadata_locally(text):
    """
    Extracts Date and Department using Rules & Regex (NO API CALLS).
    """
    # 1. Department Detection (Keyword Matching)
    found_dept = "General Medicine"
    text_lower = text.lower()
    
    # Keywords mapping
    keywords = {
        'Orthopedics': ['bone', 'fracture', 'joint', 'knee', 'ortho', 'spine'],
        'Cardiology': ['heart', 'cardio', 'ecg', 'pulse', 'bp', 'chest pain'],
        'Neurology': ['brain', 'nerve', 'seizure', 'migraine', 'neuro'],
        'Dermatology': ['skin', 'rash', 'derma', 'acne']
    }
    
    for dept, keys in keywords.items():
        if any(k in text_lower for k in keys):
            found_dept = dept
            break

    # 2. Date Extraction (Regex)
    # Looks for YYYY-MM-DD, DD/MM/YYYY, etc.
    date_pattern = r'\b(\d{4}-\d{2}-\d{2}|\d{2}/\d{2}/\d{4})\b'
    match = re.search(date_pattern, text)
    found_date = match.group(0) if match else datetime.now().strftime("%Y-%m-%d")

    return {"department": found_dept, "date": found_date}

def predict_department_triage(symptoms):
    """
    Simple keyword triage. Fast and Deterministic.
    """
    return extract_metadata_locally(symptoms)["department"]