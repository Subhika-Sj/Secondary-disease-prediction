# app/db/postgres.py

import os
import json
from typing import Optional, Any, Dict, List

from dotenv import load_dotenv
from sqlalchemy import create_engine, text

load_dotenv()

POSTGRES_URL = os.getenv("POSTGRES_URL")
if not POSTGRES_URL:
    raise RuntimeError("POSTGRES_URL not set in .env")

engine = create_engine(POSTGRES_URL, future=True, pool_pre_ping=True)


# ============================================================
# INIT DB
# ============================================================

def init_db():
    with engine.connect() as conn:
        conn = conn.execution_options(isolation_level="AUTOCOMMIT")

        # ---------------- USERS ----------------
        conn.execute(text("""
        CREATE TABLE IF NOT EXISTS users (
            id BIGSERIAL PRIMARY KEY,
            full_name VARCHAR(120),
            email VARCHAR(180) UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            role VARCHAR(20) DEFAULT 'user',
            created_at TIMESTAMP DEFAULT NOW()
        );
        """))

        # ---------------- PREDICTIONS ----------------
        conn.execute(text("""
        CREATE TABLE IF NOT EXISTS prediction_results (
            id BIGSERIAL PRIMARY KEY,
            created_at TIMESTAMP DEFAULT NOW(),
            disease_type VARCHAR(30) NOT NULL,
            user_id BIGINT NULL,
            request_json JSONB NOT NULL,
            response_json JSONB NOT NULL,
            hospital_name VARCHAR(255),
            hospital_verified BOOLEAN DEFAULT FALSE,
            hospital_id BIGINT NULL
        );
        """))

        try:
            conn.execute(text("""
                ALTER TABLE prediction_results
                ADD CONSTRAINT fk_prediction_user
                FOREIGN KEY (user_id) REFERENCES users(id)
                ON DELETE SET NULL;
            """))
        except Exception:
            pass

        # ---------------- USER PROFILE ----------------
        conn.execute(text("""
        CREATE TABLE IF NOT EXISTS user_profiles (
            id BIGSERIAL PRIMARY KEY,
            user_id BIGINT UNIQUE NOT NULL,
            age INT,
            gender VARCHAR(20),
            height_cm FLOAT,
            weight_kg FLOAT,
            city VARCHAR(120),
            location_enabled BOOLEAN DEFAULT FALSE,
            interested_modules JSONB DEFAULT '[]'::jsonb,

            phone VARCHAR(30),
            address_line1 VARCHAR(200),
            address_line2 VARCHAR(200),
            state VARCHAR(80),
            pincode VARCHAR(12),

            emergency_name VARCHAR(120),
            emergency_phone VARCHAR(30),
            emergency_relation VARCHAR(50),

            blood_group VARCHAR(10),
            allergies TEXT,
            chronic_conditions TEXT,

            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()
        );
        """))

        try:
            conn.execute(text("""
                ALTER TABLE user_profiles
                ADD CONSTRAINT fk_profile_user
                FOREIGN KEY (user_id) REFERENCES users(id)
                ON DELETE CASCADE;
            """))
        except Exception:
            pass

        # ---------------- REFRESH TOKENS ----------------
        conn.execute(text("""
        CREATE TABLE IF NOT EXISTS refresh_tokens (
            id BIGSERIAL PRIMARY KEY,
            user_id BIGINT NOT NULL,
            token TEXT UNIQUE NOT NULL,
            expires_at TIMESTAMP NOT NULL,
            created_at TIMESTAMP DEFAULT NOW()
        );
        """))

        # ---------------- HOSPITALS ----------------
        conn.execute(text("""
        CREATE TABLE IF NOT EXISTS hospitals (
            id BIGSERIAL PRIMARY KEY,
            name VARCHAR(255) UNIQUE NOT NULL,
            address TEXT,
            city VARCHAR(120),
            state VARCHAR(80),
            pincode VARCHAR(12),
            phone VARCHAR(30),
            lat DOUBLE PRECISION,
            lon DOUBLE PRECISION,
            specialties JSONB DEFAULT '[]'::jsonb,
            verified BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMP DEFAULT NOW()
        );
        """))

        # ==================================================
        # CUSTOM PROFILE FIELDS (DYNAMIC HEALTH DATA)
        # ==================================================
        conn.execute(text("""
        CREATE TABLE IF NOT EXISTS user_custom_fields (
            id BIGSERIAL PRIMARY KEY,
            user_id BIGINT NOT NULL,
            field_key VARCHAR(120) NOT NULL,
            field_label VARCHAR(150) NOT NULL,
            field_type VARCHAR(50) DEFAULT 'text',
            field_value TEXT,
            created_at TIMESTAMP DEFAULT NOW()
        );
        """))

        try:
            conn.execute(text("""
                ALTER TABLE user_custom_fields
                ADD CONSTRAINT fk_custom_user
                FOREIGN KEY (user_id) REFERENCES users(id)
                ON DELETE CASCADE;
            """))
        except Exception:
            pass

        # ==================================================
        # DOCUMENT STORAGE INDEX
        # ==================================================
        conn.execute(text("""
        CREATE TABLE IF NOT EXISTS user_documents (
            id BIGSERIAL PRIMARY KEY,
            user_id BIGINT NOT NULL,
            category VARCHAR(80) NOT NULL,
            file_name VARCHAR(255),
            file_path TEXT NOT NULL,
            mime_type VARCHAR(120),
            created_at TIMESTAMP DEFAULT NOW()
        );
        """))

        # ==================================================
        # PREDICTION FEEDBACK (Active Learning Loop)
        # ==================================================
        conn.execute(text("""
        CREATE TABLE IF NOT EXISTS prediction_feedback (
            id BIGSERIAL PRIMARY KEY,
            prediction_id BIGINT UNIQUE NOT NULL,
            user_id BIGINT NOT NULL,
            is_correct BOOLEAN NOT NULL,
            correct_label VARCHAR(50),
            comments TEXT,
            created_at TIMESTAMP DEFAULT NOW()
        );
        """))

        try:
            conn.execute(text("""
                ALTER TABLE user_documents
                ADD CONSTRAINT fk_docs_user
                FOREIGN KEY (user_id) REFERENCES users(id)
                ON DELETE CASCADE;
            """))
        except Exception:
            pass


# ============================================================
# USERS
# ============================================================

def create_user(full_name: str, email: str, password_hash: str, role="user") -> int:
    init_db()
    q = text("""
        INSERT INTO users (full_name,email,password_hash,role)
        VALUES (:n,:e,:p,:r)
        RETURNING id
    """)
    with engine.begin() as conn:
        user_id = conn.execute(q, {
            "n": full_name.strip(),
            "e": email.lower().strip(),
            "p": password_hash,
            "r": (role or "user").strip().lower()
        }).scalar_one()
    return user_id


def set_user_role(user_id: int, role: str):
    init_db()
    with engine.begin() as conn:
        conn.execute(text("UPDATE users SET role = :role WHERE id = :uid"), {"role": role, "uid": user_id})


def get_user_by_email(email: str) -> Optional[Dict]:
    init_db()
    q = text("SELECT * FROM users WHERE email=:e")
    with engine.begin() as conn:
        r = conn.execute(q, {"e": email.lower().strip()}).mappings().first()
    return dict(r) if r else None


def get_user_by_id(uid: int):
    init_db()
    q = text("SELECT * FROM users WHERE id=:i")
    with engine.begin() as conn:
        r = conn.execute(q, {"i": uid}).mappings().first()
    return dict(r) if r else None


def update_user_full_name(user_id: int, full_name: str) -> bool:
    init_db()
    q = text("""
        UPDATE users
        SET full_name = :n
        WHERE id = :u
    """)
    with engine.begin() as conn:
        res = conn.execute(q, {"n": (full_name or "").strip(), "u": user_id})
    return (res.rowcount or 0) > 0


def list_users(limit: int = 50, search: Optional[str] = None) -> List[Dict[str, Any]]:
    init_db()
    where = ""
    params: Dict[str, Any] = {"limit": limit}
    if search:
        where = "WHERE (LOWER(email) LIKE :q OR LOWER(full_name) LIKE :q)"
        params["q"] = f"%{search.lower()}%"
    q = text(f"""
        SELECT id, full_name, email, role, created_at
        FROM users
        {where}
        ORDER BY id DESC
        LIMIT :limit
    """)
    with engine.begin() as conn:
        rows = conn.execute(q, params).mappings().all()
    return [dict(r) for r in rows]


# ============================================================
# PROFILE
# ============================================================

def upsert_user_profile(
    user_id: int,
    age=None,
    gender=None,
    height_cm=None,
    weight_kg=None,
    city=None,
    location_enabled=False,
    interested_modules=None,
    **extra
) -> int:
    init_db()

    q = text("""
    INSERT INTO user_profiles(
        user_id,age,gender,height_cm,weight_kg,
        city,location_enabled,interested_modules,
        phone,address_line1,address_line2,state,pincode,
        emergency_name,emergency_phone,emergency_relation,
        blood_group,allergies,chronic_conditions
    )
    VALUES(
        :uid,:age,:gender,:h,:w,
        :city,:loc,CAST(:mods AS jsonb),
        :phone,:a1,:a2,:state,:pin,
        :en,:ep,:er,
        :bg,:al,:cc
    )
    ON CONFLICT(user_id)
    DO UPDATE SET
        age = EXCLUDED.age,
        gender = EXCLUDED.gender,
        height_cm = EXCLUDED.height_cm,
        weight_kg = EXCLUDED.weight_kg,
        city = EXCLUDED.city,
        location_enabled = EXCLUDED.location_enabled,
        interested_modules = EXCLUDED.interested_modules,

        phone = EXCLUDED.phone,
        address_line1 = EXCLUDED.address_line1,
        address_line2 = EXCLUDED.address_line2,
        state = EXCLUDED.state,
        pincode = EXCLUDED.pincode,

        emergency_name = EXCLUDED.emergency_name,
        emergency_phone = EXCLUDED.emergency_phone,
        emergency_relation = EXCLUDED.emergency_relation,

        blood_group = EXCLUDED.blood_group,
        allergies = EXCLUDED.allergies,
        chronic_conditions = EXCLUDED.chronic_conditions,

        updated_at = NOW()
    RETURNING id;
    """)

    with engine.begin() as conn:
        pid = conn.execute(q, {
            "uid": user_id,
            "age": age,
            "gender": gender,
            "h": height_cm,
            "w": weight_kg,
            "city": city,
            "loc": bool(location_enabled),
            "mods": json.dumps(interested_modules or []),

            "phone": extra.get("phone"),
            "a1": extra.get("address_line1"),
            "a2": extra.get("address_line2"),
            "state": extra.get("state"),
            "pin": extra.get("pincode"),

            "en": extra.get("emergency_name"),
            "ep": extra.get("emergency_phone"),
            "er": extra.get("emergency_relation"),

            "bg": extra.get("blood_group"),
            "al": extra.get("allergies"),
            "cc": extra.get("chronic_conditions"),
        }).scalar_one()

    return int(pid)


def get_user_profile(user_id: int):
    init_db()
    q = text("""
        SELECT p.*, u.full_name, u.email
        FROM user_profiles p
        JOIN users u ON u.id = p.user_id
        WHERE p.user_id = :u
    """)
    with engine.begin() as conn:
        r = conn.execute(q, {"u": user_id}).mappings().first()
    return dict(r) if r else None


# ============================================================
# CUSTOM FIELDS (DYNAMIC)
# ============================================================

def add_custom_field(user_id: int, key: str, label: str, value: str, field_type="text") -> int:
    init_db()
    q = text("""
    INSERT INTO user_custom_fields
    (user_id,field_key,field_label,field_type,field_value)
    VALUES(:u,:k,:l,:t,:v)
    RETURNING id
    """)
    with engine.begin() as conn:
        fid = conn.execute(q, {
            "u": user_id,
            "k": key,
            "l": label,
            "t": field_type,
            "v": value
        }).scalar_one()
    return int(fid)

# ============================================================
# HOSPITALS
# ============================================================

def list_verified_hospitals() -> List[Dict[str, Any]]:
    init_db()
    with engine.begin() as conn:
        rows = conn.execute(text("""
            SELECT id, name, address, city, state, pincode, phone, verified
            FROM hospitals
            WHERE verified = TRUE
            ORDER BY name ASC
        """)).mappings().all()
    return [dict(r) for r in rows]


def list_custom_fields(user_id: int) -> List[Dict[str, Any]]:
    init_db()
    q = text("""
    SELECT id,field_key,field_label,field_type,field_value,created_at
    FROM user_custom_fields
    WHERE user_id=:u
    ORDER BY id DESC
    """)
    with engine.begin() as conn:
        rows = conn.execute(q, {"u": user_id}).mappings().all()
    return [dict(r) for r in rows]


def delete_custom_field(user_id: int, field_id: int) -> bool:
    init_db()
    q = text("DELETE FROM user_custom_fields WHERE id=:id AND user_id=:u")
    with engine.begin() as conn:
        res = conn.execute(q, {"id": field_id, "u": user_id})
    return (res.rowcount or 0) > 0


# ============================================================
# DOCUMENTS
# ============================================================

def insert_document(user_id: int, category: str, file_name: str, file_path: str, mime: str) -> int:
    init_db()
    q = text("""
    INSERT INTO user_documents
    (user_id,category,file_name,file_path,mime_type)
    VALUES(:u,:c,:n,:p,:m)
    RETURNING id
    """)
    with engine.begin() as conn:
        did = conn.execute(q, {
            "u": user_id,
            "c": category,
            "n": file_name,
            "p": file_path,
            "m": mime
        }).scalar_one()
    return int(did)


def list_documents(user_id: int) -> List[Dict[str, Any]]:
    init_db()
    q = text("""
    SELECT *
    FROM user_documents
    WHERE user_id=:u
    ORDER BY id DESC
    """)
    with engine.begin() as conn:
        rows = conn.execute(q, {"u": user_id}).mappings().all()
    return [dict(r) for r in rows]


def get_document_by_id(doc_id: int, user_id: int) -> Optional[Dict[str, Any]]:
    init_db()
    q = text("SELECT * FROM user_documents WHERE id=:id AND user_id=:u")
    with engine.begin() as conn:
        row = conn.execute(q, {"id": doc_id, "u": user_id}).mappings().first()
    return dict(row) if row else None


def get_document_by_id_clinical(doc_id: int) -> Optional[Dict[str, Any]]:
    init_db()
    q = text("SELECT * FROM user_documents WHERE id=:id")
    with engine.begin() as conn:
        row = conn.execute(q, {"id": doc_id}).mappings().first()
    return dict(row) if row else None


def delete_document(doc_id: int, user_id: int) -> int:
    init_db()
    q = text("DELETE FROM user_documents WHERE id=:id AND user_id=:u")
    with engine.begin() as conn:
        res = conn.execute(q, {"id": doc_id, "u": user_id})
    return int(res.rowcount or 0)


# ============================================================
# ADMIN SEED
# ============================================================

def ensure_admin_seed():
    init_db()
    from app.services.auth_service import hash_password

    email = "admin@example.com"
    existing = get_user_by_email(email)
    if existing:
        if existing.get("role") != "admin":
            set_user_role(existing["id"], "admin")
        return int(existing["id"])

    q = text("""
    INSERT INTO users(full_name,email,password_hash,role)
    VALUES(:n,:e,:p,'admin')
    RETURNING id
    """)
    with engine.begin() as conn:
        uid = conn.execute(q, {
            "n": "System Admin",
            "e": email,
            "p": hash_password("admin@123")
        }).scalar_one()
    return int(uid)


# ============================================================
# REFRESH TOKENS
# ============================================================

def save_refresh_token(user_id: int, token: str, expires_at) -> int:
    init_db()
    q = text("""
        INSERT INTO refresh_tokens (user_id, token, expires_at)
        VALUES (:u, :t, :e)
        RETURNING id;
    """)
    with engine.begin() as conn:
        rid = conn.execute(q, {"u": user_id, "t": token, "e": expires_at}).scalar_one()
    return int(rid)


def get_refresh_token(token: str):
    init_db()
    q = text("""
        SELECT id, user_id, token, expires_at, created_at
        FROM refresh_tokens
        WHERE token = :t
    """)
    with engine.begin() as conn:
        row = conn.execute(q, {"t": token}).mappings().first()
    return dict(row) if row else None


def delete_refresh_token(token: str) -> int:
    init_db()
    q = text("DELETE FROM refresh_tokens WHERE token = :t")
    with engine.begin() as conn:
        res = conn.execute(q, {"t": token})
    return int(res.rowcount or 0)


# ============================================================
# PREDICTIONS
# ============================================================

def insert_prediction(
    disease_type: str,
    request_json: dict,
    response_json: dict,
    user_id: Optional[int] = None,
    hospital_name: Optional[str] = None,
    hospital_verified: bool = False,
    hospital_id: Optional[int] = None,
) -> int:
    init_db()

    q = text("""
        INSERT INTO prediction_results
            (disease_type, user_id, request_json, response_json,
             hospital_name, hospital_verified, hospital_id)
        VALUES
            (:disease_type, :user_id,
             CAST(:request_json AS jsonb), CAST(:response_json AS jsonb),
             :hospital_name, :hospital_verified, :hospital_id)
        RETURNING id;
    """)

    req_str = json.dumps(request_json, default=str)
    res_str = json.dumps(response_json, default=str)

    with engine.begin() as conn:
        inserted_id = conn.execute(q, {
            "disease_type": disease_type,
            "user_id": user_id,
            "request_json": req_str,
            "response_json": res_str,
            "hospital_name": hospital_name,
            "hospital_verified": hospital_verified,
            "hospital_id": hospital_id,
        }).scalar_one()

    return int(inserted_id)


def get_history(
    limit: int = 10,
    disease_type: Optional[str] = None,
    user_id: Optional[int] = None,
) -> List[Dict[str, Any]]:
    init_db()

    where = []
    params: Dict[str, Any] = {"limit": limit}

    if disease_type:
        where.append("disease_type = :disease_type")
        params["disease_type"] = disease_type

    if user_id is not None:
        where.append("user_id = :user_id")
        params["user_id"] = user_id

    where_sql = ("WHERE " + " AND ".join(where)) if where else ""

    q = text(f"""
        SELECT id, created_at, disease_type, user_id,
               request_json, response_json,
               hospital_name, hospital_verified, hospital_id,
               EXISTS(SELECT 1 FROM prediction_feedback f WHERE f.prediction_id = prediction_results.id) as is_clinically_verified
        FROM prediction_results
        {where_sql}
        ORDER BY id DESC
        LIMIT :limit
    """)

    with engine.begin() as conn:
        rows = conn.execute(q, params).mappings().all()

    return [dict(row) for row in rows]


def get_record_by_id(record_id: int, user_id: int = None) -> Optional[Dict]:
    init_db()
    # If user_id is provided, it must match (ownership) UNLESS user is a doctor/admin (handled at route level)
    q = """
        SELECT *, 
               EXISTS(SELECT 1 FROM prediction_feedback f WHERE f.prediction_id = prediction_results.id) as is_clinically_verified
        FROM prediction_results 
        WHERE id = :rid
    """
    params = {"rid": record_id}
    if user_id:
        q += " AND user_id = :uid"
        params["uid"] = user_id
    
    with engine.connect() as conn:
        row = conn.execute(text(q), params).mappings().first()
    return dict(row) if row else None


def attach_hospital_to_record(
    record_id: int,
    user_id: int,
    hospital_name: str,
    hospital_verified: bool = False,
    hospital_id: Optional[int] = None,
) -> bool:
    init_db()

    q = text("""
        UPDATE prediction_results
        SET hospital_name = :hospital_name,
            hospital_verified = :hospital_verified,
            hospital_id = :hospital_id
        WHERE id = :record_id AND user_id = :user_id
    """)

    with engine.begin() as conn:
        res = conn.execute(q, {
            "hospital_name": hospital_name,
            "hospital_verified": hospital_verified,
            "hospital_id": hospital_id,
            "record_id": record_id,
            "user_id": user_id
        })

    return (res.rowcount or 0) > 0




# ----------------------------
# Doctor / Clinician Helpers
# ----------------------------
def get_pending_validations(limit: int = 50):
    """
    Get all prediction results that have not yet been validated by any doctor.
    """
    with engine.begin() as conn:
        return conn.execute(text("""
            SELECT pr.id, pr.created_at, pr.disease_type, pr.user_id,
                   u.full_name as patient_name, u.email as patient_email,
                   pr.response_json->pr.disease_type->>'level' as level
            FROM prediction_results pr
            JOIN users u ON u.id = pr.user_id
            WHERE NOT EXISTS (
                SELECT 1 FROM prediction_feedback f WHERE f.prediction_id = pr.id
            )
            ORDER BY pr.created_at DESC
            LIMIT :limit
        """), {"limit": limit}).mappings().all()


def get_doctor_stats(user_id: int):
    """
    Get statistics for a specific doctor.
    """
    with engine.begin() as conn:
        stats = conn.execute(text("""
            SELECT 
                COUNT(*) as total_validations,
                SUM(CASE WHEN is_correct THEN 1 ELSE 0 END) as accurate_count
            FROM prediction_feedback
            WHERE user_id = :uid
        """), {"uid": user_id}).mappings().first()

        recent = conn.execute(text("""
            SELECT f.*, pr.disease_type, pr.created_at as original_date
            FROM prediction_feedback f
            JOIN prediction_results pr ON pr.id = f.prediction_id
            WHERE f.user_id = :uid
            ORDER BY f.created_at DESC
            LIMIT 5
        """), {"uid": user_id}).mappings().all()

        return {
            "total_validations": stats["total_validations"] or 0,
            "accurate_count": stats["accurate_count"] or 0,
            "recent_validations": [dict(r) for r in recent]
        }


# ============================================================
# DASHBOARD HELPERS
# ============================================================

def get_recent_predictions(user_id: int, limit: int = 5) -> List[Dict[str, Any]]:
    init_db()
    q = text("""
        SELECT id, disease_type, response_json, created_at,
               hospital_name, hospital_verified, hospital_id,
               EXISTS(SELECT 1 FROM prediction_feedback f WHERE f.prediction_id = prediction_results.id) as is_clinically_verified
        FROM prediction_results
        WHERE user_id = :user_id
        ORDER BY id DESC
        LIMIT :limit
    """)
    with engine.begin() as conn:
        rows = conn.execute(q, {"user_id": user_id, "limit": limit}).mappings().all()
    return [dict(r) for r in rows]


def get_prediction_stats(user_id: int) -> Dict[str, Any]:
    init_db()

    q_total = text("""
        SELECT COUNT(*) AS total
        FROM prediction_results
        WHERE user_id = :user_id
    """)

    q_last = text("""
        SELECT disease_type AS last_disease
        FROM prediction_results
        WHERE user_id = :user_id
        ORDER BY id DESC
        LIMIT 1
    """)

    with engine.begin() as conn:
        total_row = conn.execute(q_total, {"user_id": user_id}).mappings().first()
        last_row = conn.execute(q_last, {"user_id": user_id}).mappings().first()

    return {
        "total": int(total_row["total"]) if total_row else 0,
        "last_disease": last_row["last_disease"] if last_row else None,
    }


# ============================================================
# FEEDBACK
# ============================================================

def submit_prediction_feedback(prediction_id: int, user_id: int, is_correct: bool, correct_label: str = None, comments: str = None) -> int:
    init_db()
    q = text("""
        INSERT INTO prediction_feedback (prediction_id, user_id, is_correct, correct_label, comments)
        VALUES (:pid, :uid, :ic, :cl, :cm)
        ON CONFLICT (prediction_id) DO UPDATE SET
            is_correct = EXCLUDED.is_correct,
            correct_label = EXCLUDED.correct_label,
            comments = EXCLUDED.comments,
            created_at = NOW()
        RETURNING id;
    """)
    with engine.begin() as conn:
        fid = conn.execute(q, {
            "pid": prediction_id,
            "uid": user_id,
            "ic": is_correct,
            "cl": correct_label,
            "cm": comments
        }).scalar_one()
    return int(fid)