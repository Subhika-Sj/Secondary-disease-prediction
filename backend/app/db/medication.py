from sqlalchemy import text
from app.db.postgres import engine, init_db


def init_medication():
    init_db()
    with engine.begin() as conn:
        conn.execute(text("""
        CREATE TABLE IF NOT EXISTS medications (
            id BIGSERIAL PRIMARY KEY,
            user_id BIGINT,
            medicine_name VARCHAR(150),
            dosage VARCHAR(80),
            schedule_time VARCHAR(50),
            notes TEXT,
            created_at TIMESTAMP DEFAULT NOW()
        );
        """))


def add_medication(user_id, name, dosage, schedule, notes):
    init_medication()
    q = text("""
        INSERT INTO medications
        (user_id, medicine_name, dosage, schedule_time, notes)
        VALUES (:u,:n,:d,:s,:no)
        RETURNING id
    """)
    with engine.begin() as conn:
        return conn.execute(q,{
            "u":user_id,"n":name,"d":dosage,"s":schedule,"no":notes
        }).scalar_one()


def list_medications(user_id):
    init_medication()
    q=text("SELECT * FROM medications WHERE user_id=:u ORDER BY id DESC")
    with engine.begin() as conn:
        rows=conn.execute(q,{"u":user_id}).mappings().all()
    return [dict(r) for r in rows]