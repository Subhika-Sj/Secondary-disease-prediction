import json
import os

BASE_DIR = os.path.dirname(__file__)
KB_PATH = os.path.join(BASE_DIR, "medical_kb.json")

def get_kb_snippets(disease: str) -> dict:
    try:
        with open(KB_PATH, "r", encoding="utf-8") as f:
            kb = json.load(f)
        return kb.get(disease, {})
    except Exception:
        return {}
