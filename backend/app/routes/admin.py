# app/routes/admin.py

import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text

from app.db.postgres import engine
from app.services.admin_dependency import get_admin_user

router = APIRouter(prefix="/api/admin", tags=["Admin"])


# ----------------------------
# Dashboard
# ----------------------------
@router.get("/dashboard")
def admin_dashboard(admin=Depends(get_admin_user)):
    with engine.begin() as conn:
        total_users = conn.execute(text("SELECT COUNT(*) FROM users")).scalar_one()
        total_predictions = conn.execute(text("SELECT COUNT(*) FROM prediction_results")).scalar_one()
        total_hospitals = conn.execute(text("SELECT COUNT(*) FROM hospitals")).scalar_one()
        unverified_hospital_entries = conn.execute(text("""
            SELECT COUNT(*)
            FROM prediction_results
            WHERE hospital_id IS NULL
              AND hospital_name IS NOT NULL
              AND hospital_name <> ''
        """)).scalar_one()

    return {
        "total_users": int(total_users),
        "total_predictions": int(total_predictions),
        "total_hospitals": int(total_hospitals),
        "unverified_hospital_entries": int(unverified_hospital_entries),
    }


# ----------------------------
# Patients
# ----------------------------
@router.get("/patients")
def list_patients(
    limit: int = 50,
    search: str | None = None,
    gender: str | None = None,
    blood_group: str | None = None,
    admin=Depends(get_admin_user),
):
    params = {"limit": limit}
    where_clauses = ["u.role = 'user'"]
    
    if search:
        where_clauses.append("(LOWER(u.email) LIKE :q OR LOWER(u.full_name) LIKE :q OR LOWER(p.city) LIKE :q)")
        params["q"] = f"%{search.lower()}%"
    
    if gender:
        where_clauses.append("LOWER(p.gender) = LOWER(:gender)")
        params["gender"] = gender
        
    if blood_group:
        where_clauses.append("LOWER(p.blood_group) = LOWER(:blood_group)")
        params["blood_group"] = blood_group

    where = "WHERE " + " AND ".join(where_clauses)

    with engine.begin() as conn:
        rows = conn.execute(text(f"""
            SELECT 
                u.id, u.full_name, u.email, u.role, u.created_at,
                p.age, p.gender, p.blood_group, p.city
            FROM users u
            LEFT JOIN user_profiles p ON u.id = p.user_id
            {where}
            ORDER BY u.id DESC
            LIMIT :limit
        """), params).mappings().all()

    return {"count": len(rows), "results": [dict(r) for r in rows]}


@router.get("/patients/{user_id}")
def patient_details(user_id: int, admin=Depends(get_admin_user)):
    with engine.begin() as conn:
        user = conn.execute(text("""
            SELECT id, full_name, email, role, created_at
            FROM users
            WHERE id = :id
        """), {"id": user_id}).mappings().first()

        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        prof = conn.execute(text("""
            SELECT *
            FROM user_profiles
            WHERE user_id = :id
        """), {"id": user_id}).mappings().first()

    return {"user": dict(user), "profile": dict(prof) if prof else None}


@router.get("/patients/{user_id}/history")
def patient_history(user_id: int, limit: int = 20, admin=Depends(get_admin_user)):
    with engine.begin() as conn:
        rows = conn.execute(text("""
            SELECT id, created_at, disease_type, user_id,
                   request_json, response_json,
                   hospital_name, hospital_verified, hospital_id
            FROM prediction_results
            WHERE user_id = :uid
            ORDER BY id DESC
            LIMIT :limit
        """), {"uid": user_id, "limit": limit}).mappings().all()

    return {"count": len(rows), "results": [dict(r) for r in rows]}


# ----------------------------
# Doctors
# ----------------------------
@router.get("/doctors")
def list_doctors(
    limit: int = 50,
    search: str | None = None,
    admin=Depends(get_admin_user),
):
    params = {"limit": limit}
    where = "WHERE role = 'doctor'"
    if search:
        where += " AND (LOWER(email) LIKE :q OR LOWER(full_name) LIKE :q)"
        params["q"] = f"%{search.lower()}%"

    with engine.begin() as conn:
        rows = conn.execute(text(f"""
            SELECT id, full_name, email, role, created_at
            FROM users
            {where}
            ORDER BY id DESC
            LIMIT :limit
        """), params).mappings().all()

    return {"count": len(rows), "results": [dict(r) for r in rows]}


@router.get("/doctors/{doctor_id}/activity")
def doctor_activity(doctor_id: int, limit: int = 50, admin=Depends(get_admin_user)):
    """
    Returns all feedback/validations submitted by a specific doctor,
    including prediction details, disease type, verdict, and timestamps.
    """
    with engine.begin() as conn:
        # Verify doctor exists
        doctor = conn.execute(text("""
            SELECT id, full_name, email, created_at
            FROM users
            WHERE id = :id AND role = 'doctor'
        """), {"id": doctor_id}).mappings().first()

        if not doctor:
            raise HTTPException(status_code=404, detail="Doctor not found")

        # Get all feedbacks by this doctor
        feedbacks = conn.execute(text("""
            SELECT
                f.id as feedback_id,
                f.prediction_id,
                f.is_correct,
                f.correct_label,
                f.comments,
                f.created_at as feedback_date,
                pr.disease_type,
                pr.created_at as prediction_date,
                pr.user_id as patient_id,
                u.full_name as patient_name,
                u.email as patient_email,
                pr.response_json->pr.disease_type->>'level' as ai_level,
                pr.response_json->pr.disease_type->>'score' as ai_score
            FROM prediction_feedback f
            JOIN prediction_results pr ON pr.id = f.prediction_id
            JOIN users u ON u.id = pr.user_id
            WHERE f.user_id = :doctor_id
            ORDER BY f.created_at DESC
            LIMIT :limit
        """), {"doctor_id": doctor_id, "limit": limit}).mappings().all()

        # Summary stats
        total = len(feedbacks)
        agreed = sum(1 for f in feedbacks if f["is_correct"])
        disagreed = total - agreed

    return {
        "doctor": dict(doctor),
        "summary": {
            "total_reviews": total,
            "agreed_with_ai": agreed,
            "disagreed_with_ai": disagreed,
            "agreement_rate": round(agreed / total * 100, 1) if total > 0 else 0,
        },
        "feedbacks": [dict(f) for f in feedbacks],
    }


@router.post("/doctors")
def create_doctor(payload: dict, admin=Depends(get_admin_user)):
    from app.services.auth_service import hash_password # Import here to avoid circulars if any
    
    full_name = payload.get("full_name")
    email = payload.get("email")
    password = payload.get("password")

    if not all([full_name, email, password]):
        raise HTTPException(status_code=400, detail="full_name, email, and password are required")

    from app.db.postgres import create_user, get_user_by_email # Helper reference
    
    existing = get_user_by_email(email)
    if existing:
        raise HTTPException(status_code=409, detail="Email already registered")

    user_id = create_user(full_name, email, hash_password(password), role="doctor")
    return {"message": "Doctor created", "user_id": user_id}


# ----------------------------
# Feedbacks
# ----------------------------
@router.get("/feedbacks")
def list_feedbacks(limit: int = 50, admin=Depends(get_admin_user)):
    with engine.begin() as conn:
        rows = conn.execute(text("""
            SELECT f.*, u.full_name as doctor_name, u.email as doctor_email,
                   pr.disease_type, pr.response_json->pr.disease_type->>'level' as ai_level
            FROM prediction_feedback f
            JOIN users u ON u.id = f.user_id
            JOIN prediction_results pr ON pr.id = f.prediction_id
            ORDER BY f.created_at DESC
            LIMIT :limit
        """), {"limit": limit}).mappings().all()

    return {"count": len(rows), "results": [dict(r) for r in rows]}


# ----------------------------
# Hospitals (Verified)
# ----------------------------
@router.get("/hospitals")
def list_verified_hospitals(
    limit: int = 100,
    search: str | None = None,
    admin=Depends(get_admin_user),
):
    params = {"limit": limit}
    where = ""
    if search:
        where = "WHERE LOWER(name) LIKE :q"
        params["q"] = f"%{search.lower()}%"

    with engine.begin() as conn:
        rows = conn.execute(text(f"""
            SELECT *
            FROM hospitals
            {where}
            ORDER BY id DESC
            LIMIT :limit
        """), params).mappings().all()

    return {"count": len(rows), "results": [dict(r) for r in rows]}


@router.post("/hospitals")
def create_verified_hospital(payload: dict, admin=Depends(get_admin_user)):
    name = (payload.get("name") or "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="name is required")

    specialties = payload.get("specialties") or []
    specialties_json = json.dumps(specialties)  # JSON string for CAST(... AS jsonb)

    with engine.begin() as conn:
        existing = conn.execute(
            text("SELECT id FROM hospitals WHERE LOWER(name)=:n"),
            {"n": name.lower()},
        ).first()
        if existing:
            raise HTTPException(status_code=409, detail="Hospital already exists")

        hid = conn.execute(text("""
            INSERT INTO hospitals (name, address, city, state, pincode, phone, lat, lon, specialties, verified)
            VALUES (:name, :address, :city, :state, :pincode, :phone, :lat, :lon, CAST(:specialties AS jsonb), TRUE)
            RETURNING id
        """), {
            "name": name,
            "address": payload.get("address"),
            "city": payload.get("city"),
            "state": payload.get("state"),
            "pincode": payload.get("pincode"),
            "phone": payload.get("phone"),
            "lat": payload.get("lat"),
            "lon": payload.get("lon"),
            "specialties": specialties_json,
        }).scalar_one()

    return {"message": "Hospital created", "hospital_id": int(hid)}


@router.get("/hospitals/{hospital_id}/patients")
def patients_under_hospital(hospital_id: int, limit: int = 100, admin=Depends(get_admin_user)):
    """
    Returns patients linked to this verified hospital (by hospital_id)
    PLUS how many records are linked for each patient.
    """
    with engine.begin() as conn:
        hosp = conn.execute(
            text("SELECT id, name FROM hospitals WHERE id = :id"),
            {"id": hospital_id},
        ).mappings().first()
        if not hosp:
            raise HTTPException(status_code=404, detail="Hospital not found")

        rows = conn.execute(text("""
            SELECT
                u.id,
                u.full_name,
                u.email,
                u.role,
                u.created_at,
                COUNT(pr.id) AS records_count
            FROM prediction_results pr
            JOIN users u ON u.id = pr.user_id
            WHERE pr.hospital_id = :hid
            GROUP BY u.id, u.full_name, u.email, u.role, u.created_at
            ORDER BY records_count DESC, u.id DESC
            LIMIT :limit
        """), {"hid": hospital_id, "limit": limit}).mappings().all()

    return {
        "hospital": {"id": int(hosp["id"]), "name": hosp["name"]},
        "count": len(rows),
        "results": [dict(r) for r in rows]
    }


# ----------------------------
# Hospital Requests (Unverified -> Merge)
# ----------------------------
@router.get("/hospital-requests")
def hospital_requests(limit: int = 50, admin=Depends(get_admin_user)):
    """
    Groups unverified hospital_name usage from records not linked to a verified hospital_id.
    """
    with engine.begin() as conn:
        rows = conn.execute(text("""
            SELECT hospital_name, COUNT(*) AS count
            FROM prediction_results
            WHERE hospital_id IS NULL
              AND hospital_name IS NOT NULL
              AND hospital_name <> ''
            GROUP BY hospital_name
            ORDER BY count DESC
            LIMIT :limit
        """), {"limit": limit}).mappings().all()

    return {"count": len(rows), "results": [dict(r) for r in rows]}


@router.post("/hospital-requests/merge")
def merge_hospital_alias(payload: dict, admin=Depends(get_admin_user)):
    """
    payload:
      {
        "alias_name": "KMC",
        "hospital_id": 3
      }

    Relinks all prediction_results where hospital_name == alias_name
    to verified hospital_id and marks verified.
    """
    alias_name = (payload.get("alias_name") or "").strip()
    hospital_id = payload.get("hospital_id")

    if not alias_name or not hospital_id:
        raise HTTPException(status_code=400, detail="alias_name and hospital_id are required")

    with engine.begin() as conn:
        hosp = conn.execute(
            text("SELECT id, name FROM hospitals WHERE id=:id"),
            {"id": hospital_id},
        ).mappings().first()
        if not hosp:
            raise HTTPException(status_code=404, detail="Hospital not found")

        # also normalize hospital_name to canonical verified hospital name
        res = conn.execute(text("""
            UPDATE prediction_results
            SET hospital_id = :hid,
                hospital_verified = TRUE,
                hospital_name = (SELECT name FROM hospitals WHERE id = :hid)
            WHERE hospital_id IS NULL
              AND hospital_name = :alias
        """), {"hid": hospital_id, "alias": alias_name})

    return {"message": "Merged", "updated": int(res.rowcount or 0), "hospital_id": int(hospital_id)}