def risk_level(score: float) -> str:
    if score is None:
        return None
    if score >= 0.70:
        return "High"
    if score >= 0.40:
        return "Medium"
    return "Low"
