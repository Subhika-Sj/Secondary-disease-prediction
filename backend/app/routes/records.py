# app/routes/records.py

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from fastapi.responses import StreamingResponse

from app.services.auth_dependency import get_current_user
from app.db.postgres import engine
from app.services.pdf_service import generate_report
from app.db.mongo import log_clinical_event
from app.db.postgres import engine, submit_prediction_feedback

router = APIRouter(prefix="/api/records", tags=["Records"])


@router.get("/{record_id}")
def get_record(record_id: int, user=Depends(get_current_user)):
    with engine.begin() as conn:
        query = """
            SELECT id, created_at, disease_type, user_id,
                   request_json, response_json,
                   hospital_name, hospital_verified, hospital_id
            FROM prediction_results
            WHERE id = :id
        """
        params = {"id": record_id}
        
        if user.get("role") not in ["admin", "doctor"]:
            query += " AND user_id = :uid"
            params["uid"] = user["id"]
            
        rec = conn.execute(text(query), params).mappings().first()

    if not rec:
        raise HTTPException(status_code=404, detail="Record not found")

    log_clinical_event(
        user_id=user["id"],
        action="VIEW_RECORD",
        resource_type="prediction_result",
        resource_id=str(record_id),
        details={"disease_type": rec["disease_type"]}
    )

    return dict(rec)


@router.post("/{record_id}/hospital")
def attach_hospital(record_id: int, hospital: dict, user=Depends(get_current_user)):
    name = (hospital.get("name") or "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="hospital.name is required")

    with engine.begin() as conn:
        h = conn.execute(
            text("SELECT id, name FROM hospitals WHERE LOWER(name) = :n"),
            {"n": name.lower()},
        ).mappings().first()

        hospital_id = int(h["id"]) if h else None
        hospital_verified = True if h else False

        query = """
            UPDATE prediction_results
            SET hospital_name = :hospital_name,
                hospital_id = :hospital_id,
                hospital_verified = :hospital_verified
            WHERE id = :rid
        """
        params = {
            "hospital_name": name,
            "hospital_id": hospital_id,
            "hospital_verified": hospital_verified,
            "rid": record_id,
        }

        if user.get("role") not in ["admin", "doctor"]:
            query += " AND user_id = :uid"
            params["uid"] = user["id"]

        res = conn.execute(text(query), params)

        if (res.rowcount or 0) == 0:
            raise HTTPException(status_code=404, detail="Record not found")

    return {
        "message": "Hospital attached",
        "hospital_name": name,
        "hospital_id": hospital_id,
        "hospital_verified": hospital_verified,
    }


@router.get("/{record_id}/pdf")
def download_pdf(record_id: int, user=Depends(get_current_user)):
    with engine.begin() as conn:
        query = "SELECT * FROM prediction_results WHERE id = :id"
        params = {"id": record_id}
        
        if user.get("role") not in ["admin", "doctor"]:
            query += " AND user_id = :uid"
            params["uid"] = user["id"]

        rec = conn.execute(text(query), params).mappings().first()

    if not rec:
        raise HTTPException(status_code=404, detail="Record not found")

    log_clinical_event(
        user_id=user["id"],
        action="DOWNLOAD_PDF",
        resource_type="prediction_result",
        resource_id=str(record_id),
        details={"disease_type": rec["disease_type"]}
    )

    pdf_bytes_io = generate_report(dict(rec))

    return StreamingResponse(
        pdf_bytes_io,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=record_{record_id}.pdf"}
    )


@router.post("/{record_id}/feedback")
def record_feedback(record_id: int, payload: dict, user=Depends(get_current_user)):
    """
    Submit clinical feedback for a specific prediction.
    """
    is_correct = payload.get("is_correct")
    if is_correct is None:
        raise HTTPException(status_code=400, detail="is_correct is required")

    feedback_id = submit_prediction_feedback(
        prediction_id=record_id,
        user_id=user["id"],
        is_correct=is_correct,
        correct_label=payload.get("correct_label"),
        comments=payload.get("comments")
    )

    log_clinical_event(
        user_id=user["id"],
        action="SUBMIT_FEEDBACK",
        resource_type="prediction_result",
        resource_id=str(record_id),
        details={"is_correct": is_correct}
    )

    return {"feedback_id": feedback_id, "status": "success"}