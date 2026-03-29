from fastapi import APIRouter, Depends
from app.services.auth_dependency import get_current_user
from app.db.postgres import (
    get_user_profile,
    list_custom_fields,
    get_history,
    get_record_by_id,
)
from app.services.llm_service import generate_guidance_ollama

router = APIRouter(prefix="/api/ai", tags=["AI Health"])


@router.get("/summary")
def health_summary(user=Depends(get_current_user)):
    profile=get_user_profile(user["id"]) or {}
    custom=list_custom_fields(user["id"])
    history=get_history(user_id=user["id"],limit=20)

    summary={
        "profile":profile,
        "custom_fields":custom,
        "recent_predictions":history,
        "ai_summary":
            "User health data aggregated. Recommend periodic checkups and monitoring."
    }

    return summary


@router.post("/chat/{record_id}")
def chat_with_report(record_id: int, payload: dict, user=Depends(get_current_user)):
    """
    Interactive chat about a specific medical record.
    """
    message = payload.get("message")
    if not message:
        return {"error": "Message is required"}

    # If user is not doctor/admin, restrict by user_id
    user_id = user["id"] if user.get("role") not in ["admin", "doctor"] else None

    record = get_record_by_id(record_id, user_id)
    if not record:
        return {"error": "Record not found"}

    # Construct context for the LLM
    context = {
        "main_disease": record["disease_type"],
        "risk_level": record["response_json"].get(record["disease_type"], {}).get("level", "Unknown"),
        "scores": record["response_json"].get(record["disease_type"], {}).get("score", "N/A"),
        "user_query": message,
        "history": record["request_json"]
    }

    # Extend llm_service to handle custom queries
    # For now, we'll use a slightly modified prompt via the same service or a new one
    # Reusing generate_guidance_ollama logic with the user query
    response = generate_guidance_ollama(context)
    
    return {"response": response}