def secondary_stroke_risk(diabetes_score: float, heart_score: float, stroke_score: float = None) -> str:
    # If direct stroke model ran, prefer it
    if stroke_score is not None:
        if stroke_score >= 0.70:
            return "High"
        if stroke_score >= 0.40:
            return "Medium"
        return "Low"

    d = diabetes_score or 0.0
    h = heart_score or 0.0

    if d >= 0.70 or h >= 0.70:
        return "High"
    if d >= 0.40 or h >= 0.40:
        return "Medium"
    return "Low"
