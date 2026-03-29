from app.services.llm_service import generate_guidance_ollama

def _choose_main_disease(result: dict):
    candidates = []
    for k in ["diabetes", "heart", "stroke", "parkinson"]:
        s = result.get(k, {}).get("score")
        if s is not None:
            candidates.append((k, s))
    if not candidates:
        return "general"
    return max(candidates, key=lambda x: x[1])[0]

def generate_guidance_stub(result: dict) -> dict:
    # Build context for LLM
    main = _choose_main_disease(result)
    level = result.get(main, {}).get("level", "Unknown")

    context = {
        "main_disease": main,
        "risk_level": level,
        "scores": {
            "diabetes": result.get("diabetes", {}).get("score"),
            "heart": result.get("heart", {}).get("score"),
            "stroke": result.get("stroke", {}).get("score"),
            "parkinson": result.get("parkinson", {}).get("score"),
        },
        "secondary_risk": result.get("secondary_risk", {}),
        "specialists": result.get("doctor", {}).get("specialists", []),
    }

    # Try Ollama
    try:
        text = generate_guidance_ollama(context)
        if text:
            return {
                "mode": "ollama_local",
                "disclaimer": "General guidance only. Not a medical diagnosis.",
                "text": text
            }
    except Exception:
        pass

    # Fallback (no Ollama running)
    return {
        "mode": "fallback",
        "disclaimer": "This tool provides general guidance and does not replace professional medical advice.",
        "general_tips": [
            "Maintain a balanced diet, exercise regularly, and sleep 7–8 hours.",
            "Avoid smoking and limit alcohol.",
            "If risk is Medium/High, consult a doctor for clinical evaluation."
        ],
        "emergency_warning": "Seek urgent medical care for chest pain, sudden weakness, trouble speaking, or severe dizziness."
    }
