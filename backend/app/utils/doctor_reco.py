def doctor_recommendation(diabetes_level=None, heart_level=None, parkinson_level=None, stroke_level=None, secondary_stroke=None):
    specialists = set()

    if diabetes_level in ("Medium", "High"):
        specialists.add("Endocrinologist")
    if heart_level in ("Medium", "High"):
        specialists.add("Cardiologist")
    if parkinson_level in ("Medium", "High"):
        specialists.add("Neurologist")
    if stroke_level in ("Medium", "High") or secondary_stroke in ("Medium", "High"):
        specialists.add("Neurologist")

    if not specialists:
        specialists.add("General Physician")

    return sorted(list(specialists))
