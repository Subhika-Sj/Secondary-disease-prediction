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
                "429", "rate limit",
                "401", "unauthorized",
                "403", "forbidden",
                "500", "502", "503", "504",
                "timeout"
            ])

            time.sleep(min(2 ** attempt, 16))

            if should_retry:
                continue

            break

    raise RuntimeError(f"Groq call failed after retries. Last error: {last_error}")


# =========================
# 2) JSON parsing
# =========================
REQUIRED_TOP_KEYS = [
    "secondary_ai_opinion",
    "precautions",
    "medication_guidance",
    "doctor_specialists",
    "scenario_forecast",
    "factor_analysis_table",
    "first_aid_and_emergency_prep",
    "personalized_lifestyle_advice",
]


def extract_json_object(text: str) -> str:

    text = text.strip()

    start = text.find("{")
    end = text.rfind("}")

    if start == -1 or end == -1:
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
# 3) Prompt builder
# =========================
def build_messages(user_profile: Dict[str, Any], model_outputs: Dict[str, Any]) -> List[Dict[str, str]]:

    primary = model_outputs.get("primary_disease", "")
    secondary = model_outputs.get("secondary_decision", "")

    system = f"""
You are a medical assistant AI providing educational health guidance.

Primary disease predicted:
{primary}

Specific condition detected:
{secondary}

IMPORTANT RULES:

1. The "secondary_decision" is the specific subtype or stage of the disease.

2. Inside "secondary_ai_opinion":
   - FIRST explain the secondary_decision condition.
   - THEN suggest other possible secondary conditions.
   - Do NOT repeat the primary disease.

3. Inside "scenario_forecast":
   - ALWAYS mention specific medicine names (e.g. Metformin, Atorvastatin, Lisinopril) from medication_guidance.
   - For primary_disease_with_medicine and secondary_disease_with_medicine, INCLUDE the medicine names being used.
   - For without_medicine, describe what happens without those medicines.

4. Other rules:
   - Educational guidance only
   - No medication dosages
   - Short bullet points
   - Return valid JSON only
""".strip()

    schema = """
Return JSON with EXACTLY these keys:

secondary_ai_opinion
precautions
medication_guidance
doctor_specialists
scenario_forecast
first_aid_and_emergency_prep
personalized_lifestyle_advice

Schema:

{
  "secondary_ai_opinion": {

    "secondary_condition_focus":{
      "name":"string",
      "risk_level":"Low|Medium|High",
      "why":["bullet","bullet"],
      "common_factor_causing_both_primary_and_secondary":"string",
      "monitor_symptoms":["bullet","bullet"]
    },

    "suggested_secondary_conditions":[
      {"name":"string","risk_level":"Low|Medium|High","why":["bullet","bullet"]}
    ],

    "primary_to_secondary_factors":[
      {"factor":"string","reason":"string"}
    ]
  },

  "precautions":{
    "do_now":["bullet","bullet"],
    "avoid":["bullet","bullet"],
    "monitor":["bullet","bullet"]
  },

  "medication_guidance":{
    "note":"string",
    "examples_common_medicines":["bullet","bullet"],
    "what_they_help_with":["bullet","bullet"],
    "do_not_do":["bullet","bullet"],
    "ask_doctor_about":["bullet","bullet"]
  },

  "doctor_specialists":{
    "primary":["bullet","bullet"],
    "secondary":["bullet","bullet"],
    "when_to_seek_urgent_care":["bullet","bullet"]
  },

  "scenario_forecast":{
    "primary_disease_with_medicine":{"medicines_used":["string"],"5_year":["bullet","bullet"],"10_year":["bullet","bullet"]},
    "primary_disease_without_medicine":{"5_year":["bullet","bullet"],"10_year":["bullet","bullet"]},
    "secondary_disease_with_medicine":{"medicines_used":["string"],"5_year":["bullet","bullet"],"10_year":["bullet","bullet"]},
    "secondary_disease_without_medicine":{"5_year":["bullet","bullet"],"10_year":["bullet","bullet"]},
    "risk_trend":"Decrease|Stable|Increase",
    "why_risk_trend":["bullet","bullet"]
  },

  "factor_analysis_table": [
    {
      "parameter": "string (name of biomarker or factor)",
      "normal_value": "string (e.g. < 100 mg/dL)",
      "primary_disease_value": "string (the value indicating primary disease)",
      "secondary_disease_value": "string (the value exacerbating the secondary disease)"
    }
  ],

  "first_aid_and_emergency_prep":{
    "red_flags_call_emergency":["bullet","bullet"],
    "home_first_aid":["bullet","bullet"],
    "emergency_kit_items":["bullet","bullet"]
  },

  "personalized_lifestyle_advice":{
    "summary":["bullet","bullet"],
    "nutrition":["bullet","bullet"],
    "activity":["bullet","bullet"],
    "sleep_stress":["bullet","bullet"],
    "habits_smoking_alcohol":["bullet","bullet"]
  }
}
""".strip()

    payload = {
        "user_profile": user_profile,
        "model_outputs": model_outputs
    }

    return [
        {"role": "system", "content": system},
        {"role": "user", "content": schema + "\n\nINPUT:\n" + json.dumps(payload, default=str)}
    ]


# =========================
# 4) Pipeline
# =========================
def run_health_pipeline(
    user_profile: Dict[str, Any],
    model_outputs: Dict[str, Any],
    model: str = DEFAULT_MODEL,
) -> Dict[str, Any]:

    base_messages = build_messages(user_profile, model_outputs)

    raw1 = groq_chat_raw(base_messages, model=model)

    ok1, obj1, cleaned1 = try_parse_json(raw1)

    if ok1 and obj1 and not missing_keys(obj1):
        return obj1

    regen_messages = base_messages + [
        {"role": "user", "content": "Your previous output was invalid. Return valid JSON using the schema."}
    ]

    raw2 = groq_chat_raw(regen_messages, model=model)

    ok2, obj2, cleaned2 = try_parse_json(raw2)

    if ok2 and obj2 and not missing_keys(obj2):
        return obj2

    raw3 = groq_chat_raw(regen_messages, model=model, temperature=0)

    ok3, obj3, cleaned3 = try_parse_json(raw3)

    if ok3 and obj3 and not missing_keys(obj3):
        return obj3

    raise RuntimeError(
        "AI response schema invalid.\n"
        f"Attempt1:\n{cleaned1[:300]}\n\n"
        f"Attempt2:\n{cleaned2[:300]}\n\n"
        f"Attempt3:\n{cleaned3[:300]}"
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