import os
from datetime import datetime
from dotenv import load_dotenv
from pymongo import MongoClient

load_dotenv()

MONGO_URL = os.getenv("MONGO_URL", "mongodb://localhost:27017")
MONGO_DB = os.getenv("MONGO_DB", "health_logs")
MONGO_COLLECTION = os.getenv("MONGO_COLLECTION", "api_logs")

client = MongoClient(MONGO_URL)
db = client[MONGO_DB]
logs_col = db[MONGO_COLLECTION]
clinical_audit_col = db["clinical_audit_logs"]

def log_event(doc: dict):
    doc["created_at"] = datetime.utcnow()
    logs_col.insert_one(doc)

def log_clinical_event(user_id: int, action: str, resource_type: str, resource_id: str, details: dict = None):
    """
    Structured logging for clinical actions (HIPAA/GDPR compliance inspired).
    """
    event = {
        "user_id": user_id,
        "action": action,
        "resource_type": resource_type,
        "resource_id": resource_id,
        "details": details or {},
        "timestamp": datetime.utcnow()
    }
    clinical_audit_col.insert_one(event)


# ------------------ Hospitals ------------------

hospitals_col = db["hospitals_cache"]

verified_hospitals = db["verified_hospitals"]
hospital_aliases = db["hospital_aliases"]
def cache_hospitals(city: str, hospitals: list):
    hospitals_col.update_one(
        {"city": city.lower()},
        {
            "$set": {
                "city": city.lower(),
                "hospitals": hospitals,
                "updated_at": datetime.utcnow(),
            }
        },
        upsert=True,
    )


def get_cached_hospitals(city: str):
    doc = hospitals_col.find_one({"city": city.lower()})
    return doc["hospitals"] if doc else None