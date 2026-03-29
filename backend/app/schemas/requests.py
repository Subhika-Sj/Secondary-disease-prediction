from pydantic import BaseModel
from typing import Optional, Literal

# ---------- Diabetes ----------
class DiabetesRequest(BaseModel):
    Pregnancies: float
    Glucose: float
    BloodPressure: float
    SkinThickness: float
    Insulin: float
    BMI: float
    DiabetesPedigreeFunction: float
    Age: float
    # Secondary fields for V2
    FBS: Optional[float] = None
    HbA1c: Optional[float] = None

# ---------- Heart ----------
class HeartRequest(BaseModel):
    age: float
    sex: int
    cp: int
    trestbps: float
    chol: float
    fbs: int
    restecg: int
    thalach: float
    exang: int
    oldpeak: float
    slope: int
    ca: int
    thal: int
    # Secondary fields for V2
    bp_sys: Optional[float] = None
    bp_dia: Optional[float] = None
    ldl: Optional[float] = None

# ---------- Stroke ----------
class StrokeRequest(BaseModel):
    gender: Literal["Male", "Female", "Other"]
    age: float
    hypertension: int
    heart_disease: int
    ever_married: Literal["Yes", "No"]
    work_type: Literal["Private", "Self-employed", "Govt_job", "children", "Never_worked"]
    residence_type: Literal["Urban", "Rural"]  # we normalize Residence_type -> residence_type
    avg_glucose_level: float
    bmi: Optional[float] = None
    smoking_status: Literal["formerly smoked", "never smoked", "smokes", "Unknown"]

# ---------- Unified (for one screen demo) ----------
class UnifiedPredictRequest(BaseModel):
    # diabetes block (optional)
    diabetes: Optional[DiabetesRequest] = None
    # heart block (optional)
    heart: Optional[HeartRequest] = None
    # stroke block (optional)
    stroke: Optional[StrokeRequest] = None

# ---------- Kidney ----------
class KidneyRequest(BaseModel):
    Creatinine: float
    BUN: float
    GFR: float
    Urine_Output: float
    Diabetes: int
    Hypertension: int
    Age: float
    Protein_in_Urine: float
    Water_Intake: float
    Medication: Optional[str] = None




# ---------- Dementia ----------
class DementiaRequest(BaseModel):
    Visit: int
    MR_Delay: int
    Age: int
    EDUC: int
    SES: Optional[float] = None
    MMSE: float
    CDR: float
    eTIV: int
    nWBV: float
    ASF: float
    M_F: str
    Hand: str

from app.schemas.parkinson_schema_generated import ParkinsonRequest
