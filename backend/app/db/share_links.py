import uuid
from sqlalchemy import text
from app.db.postgres import engine, init_db


def init_share():
    init_db()
    with engine.begin() as conn:
        conn.execute(text("""
        CREATE TABLE IF NOT EXISTS share_links(
            id BIGSERIAL PRIMARY KEY,
            user_id BIGINT,
            token VARCHAR(120) UNIQUE,
            created_at TIMESTAMP DEFAULT NOW()
        );
        """))


def create_share_link(user_id):
    init_share()
    token=str(uuid.uuid4())

    q=text("""
    INSERT INTO share_links(user_id,token)
    VALUES(:u,:t)
    RETURNING token
    """)

    with engine.begin() as conn:
        return conn.execute(q,{"u":user_id,"t":token}).scalar_one()


def get_user_by_token(token):
    q=text("SELECT user_id FROM share_links WHERE token=:t")
    with engine.begin() as conn:
        r=conn.execute(q,{"t":token}).first()
    return r[0] if r else None