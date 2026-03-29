import os
import json
import time
import random
from typing import Any, Dict, List, Optional, Tuple

from groq import Groq
from dotenv import load_dotenv

load_dotenv()

DEFAULT_MODEL = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant")


# =========================
# 1) API key rotation
# =========================
def load_groq_keys() -> List[str]:
    keys = os.getenv("GROQ_API_KEYS", "").strip()
    if keys:
        return [k.strip() for k in keys.split(",") if k.strip()]

    single = os.getenv("GROQ_API_KEY", "").strip()
    if single:
        return [single]

    raise RuntimeError("No GROQ_API_KEYS or GROQ_API_KEY found in environment.")


GROQ_KEYS = load_groq_keys()


def groq_chat_raw(
    messages: List[Dict[str, str]],
    model: str = DEFAULT_MODEL,
    temperature: float = 0.2,
    max_tokens: int = 1400,
    max_retries: int = 8,
) -> str:
    """
    Calls Groq with key rotation + retry/backoff.
    Returns raw text.
    """
    keys = GROQ_KEYS[:]
    random.shuffle(keys)
    last_error: Optional[Exception] = None

    for attempt in range(max_retries):
        key = keys[attempt % len(keys)]
        client = Groq(api_key=key)

        try:
            resp = client.chat.completions.create(
                model=model,
                messages=messages,
                temperature=temperature,
                max_completion_tokens=max_tokens,
                top_p=1,
                stream=False,
            )
            return (resp.choices[0].message.content or "").strip()

        except Exception as e:
            last_error = e
            msg = str(e).lower()

            should_retry = any(s in msg for s in [
                "429", "too many requests", "rate limit",
                "401", "unauthorized",
                "403", "forbidden",
                "500", "502", "503", "504",
                "timeout"
            ])

            # exponential backoff
            time.sleep(min(2 ** attempt, 16))
            if should_retry:
                continue
            break

    raise RuntimeError(f"Groq call failed after retries. Last error: {last_error}")


# =========================
# 2) Strict JSON parsing
# =========================
REQUIRED_TOP_KEYS = [
    "secondary_ai_opinion",
    "precautions",
    "medication_guidance",
    "doctor_specialists",
    "scenario_forecast",
    "first_aid_and_emergency_prep",
    "personalized_lifestyle_advice",
]


def extract_json_object(text: str) -> str:
    text = text.strip()
    start = text.find("{")
    end = text.rfind("}")
    if start == -1 or end == -1 or end <= start:
        return text
    return text[start:end + 1]


def try_parse_json(text: str) -> Tuple[bool, Optional[Dict[str, Any]], str]:
    cleaned = extract_json_object(text)
    try:
        return True, json.loads(cleaned), cleaned
    except Exception:
        return False, None, cleaned


def missing_keys(obj: Dict[str, Any]) -> List[str]:
    return [k for k in REQUIRED_TOP_KEYS if k not in obj]


# =========================
# 3) Prompt builder (schema + bullets)
# =========================
def build_messages(user_profile: Dict[str, Any], model_outputs: Dict[str, Any]) -> List[Dict[str, str]]:
    system = """
    You are a medical-assistant language model. Provide general educational guidance only (not diagnosis).
    Do NOT provide dosages or schedules.
    Do NOT say the patient should take a specific drug.
    You MAY mention medicine/tablet names as EXAMPLES ONLY.

    Critical rules:
    - NEVER list the primary disease as a "secondary condition".
    - Secondary conditions must be DIFFERENT from the primary disease.
    - Use short bullet strings only (no long paragraphs).
    - "red_flags_call_emergency" must include TRUE emergencies only (FAST stroke signs, chest pain, severe breathing difficulty, fainting, severe injury).
    - "emergency_kit_items" must be NON-PRESCRIPTION items only. Do NOT include "medications" as a generic term.
    Return ONLY valid JSON. No markdown. No extra text.
    """.strip()

    schema = """
Return JSON with EXACTLY these top-level keys:
secondary_ai_opinion, precautions, medication_guidance, doctor_specialists,
scenario_forecast, first_aid_and_emergency_prep, personalized_lifestyle_advice

Schema:
{
  "secondary_ai_opinion": {
    "suggested_secondary_conditions": [
      {"name":"string","risk_level":"Low|Medium|High","why":["bullet","bullet"]}
    ],
    "primary_to_secondary_factors": [
      {"factor":"string","reason":"string"}
    ]
  },
  "precautions": {"do_now":["bullet","bullet"],"avoid":["bullet","bullet"],"monitor":["bullet","bullet"]},
  "medication_guidance": {
    "note":"string",
    "examples_common_medicines":["bullet","bullet"],
    "what_they_help_with":["bullet","bullet"],
    "do_not_do":["bullet","bullet"],
    "ask_doctor_about":["bullet","bullet"]
  },
  "doctor_specialists": {
    "primary":["bullet","bullet"],
    "secondary":["bullet","bullet"],
    "when_to_seek_urgent_care":["bullet","bullet"]
  },
  "scenario_forecast": {
    "with_doctor":{"5_year":["bullet","bullet"],"10_year":["bullet","bullet"]},
    "without_doctor":{"5_year":["bullet","bullet"],"10_year":["bullet","bullet"]},
    "risk_trend":"Decrease|Stable|Increase",
    "why_risk_trend":["bullet","bullet"]
  },
  "first_aid_and_emergency_prep": {
    "red_flags_call_emergency":["bullet","bullet"],
    "home_first_aid":["bullet","bullet"],
    "emergency_kit_items":["bullet","bullet"]
  },
  "personalized_lifestyle_advice": {
    "summary":["bullet","bullet"],
    "nutrition":["bullet","bullet"],
    "activity":["bullet","bullet"],
    "sleep_stress":["bullet","bullet"],
    "habits_smoking_alcohol":["bullet","bullet"]
  }
}

Rules for secondary conditions:
- Do NOT include the primary disease name in suggested_secondary_conditions.
- Pick 2–4 secondary conditions relevant to the primary disease and user profile.

Rules for medicines:
- You MAY include medicine/tablet names as EXAMPLES ONLY (no dose/timing, no “take now”).
- Prefer these example lists based on primary disease:

Allowed examples:
Diabetes: ["Metformin", "Glimepiride (example)", "Sitagliptin (example)", "Empagliflozin (example)", "Semaglutide (example)", "Insulin (various types)"]
Heart Disease: ["Atorvastatin (example)", "Amlodipine (example)", "Losartan (example)", "Metoprolol (example)", "Hydrochlorothiazide (example)", "Aspirin (only if doctor advises)"]
Parkinson: ["Levodopa/carbidopa", "Pramipexole (example)", "Ropinirole (example)", "Rasagiline (example)", "Selegiline (example)", "Entacapone (example)", "Amantadine (example)"]

Rules for emergency kit:
- NON-PRESCRIPTION items only (examples: thermometer, BP monitor, glucometer, ORS, bandages, antiseptic, ice pack, walking cane).
- Do NOT write “medications” as a generic item.
""".strip()

    user_payload = {
        "user_profile": user_profile,
        "model_outputs": model_outputs,
        "task": "Generate the JSON exactly in the schema above. Fill all fields."
    }

    return [
        {"role": "system", "content": system},
        {"role": "user", "content": schema + "\n\nINPUT:\n" + json.dumps(user_payload, ensure_ascii=False)}
    ]


# =========================
# 4) Main: generate JSON strictly (regenerate if missing)
# =========================
def run_health_pipeline(
    user_profile: Dict[str, Any],
    model_outputs: Dict[str, Any],
    model: str = DEFAULT_MODEL,
) -> Dict[str, Any]:
    """
    Calls Groq up to 3 times:
      - First generation
      - If invalid/missing keys -> regenerate from scratch (same schema + input)
      - If still bad -> regenerate with temperature=0
    """
    base_messages = build_messages(user_profile, model_outputs)

    # Attempt 1
    raw1 = groq_chat_raw(base_messages, model=model, temperature=0.2)
    ok1, obj1, cleaned1 = try_parse_json(raw1)
    if ok1 and obj1 is not None and not missing_keys(obj1):
        return obj1

    # Attempt 2: regenerate from scratch (explicit)
    regen_messages = base_messages + [
        {"role": "user", "content": "Your last output was invalid or missing keys. REGENERATE FROM SCRATCH. Output JSON only."}
    ]
    raw2 = groq_chat_raw(regen_messages, model=model, temperature=0.2)
    ok2, obj2, cleaned2 = try_parse_json(raw2)
    if ok2 and obj2 is not None and not missing_keys(obj2):
        return obj2

    # Attempt 3: temperature 0 for stricter formatting
    raw3 = groq_chat_raw(regen_messages, model=model, temperature=0.0)
    ok3, obj3, cleaned3 = try_parse_json(raw3)
    if ok3 and obj3 is not None and not missing_keys(obj3):
        return obj3

    # If still failing, show debugging
    miss = missing_keys(obj3) if obj3 else REQUIRED_TOP_KEYS
    raise RuntimeError(
        "Groq could not produce complete schema.\n"
        f"Missing keys: {miss}\n\n"
        f"Attempt1 snippet:\n{cleaned1[:400]}\n\n"
        f"Attempt2 snippet:\n{cleaned2[:400]}\n\n"
        f"Attempt3 snippet:\n{cleaned3[:400]}"
    )


# =========================
# Example run
# =========================
if __name__ == "__main__":
    user_profile = {
        "patient_name": "Test User",
        "age": 45,
        "gender": "Male",
        "height_cm": 170,
        "weight_kg": 84,
        "bmi": 29.1,
        "family_history": ["diabetes"],
        "smoking": "yes",
        "alcohol": "occasionally",
        "physical_activity": "low"
    }

    model_outputs = {
        "primary_disease": "Diabetes",
        "prediction": 1,
        "probability": 0.56,
        "secondary_decision": "Diabetes Detected",
        "shap_top_features": [
            {"feature": "Glucose", "impact": 1.41},
            {"feature": "Age", "impact": 0.11}
        ]
    }

    result = run_health_pipeline(user_profile, model_outputs)
    print(json.dumps(result, indent=2, ensure_ascii=False))