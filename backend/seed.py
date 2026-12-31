from datetime import date, timedelta

from sqlalchemy import select

from app.database import SessionLocal, engine
from app.models import Base, Task, User
from app.security import get_password_hash


def seed_data():
    Base.metadata.create_all(bind=engine)
    with SessionLocal.begin() as db:
        if db.scalar(select(User.id).limit(1)) is not None:
            print("Database sudah memiliki pengguna. Data demo dilewati.")
            return

        septian, elisabeth, developer = [
            User(name=name, email=email, password_hash=get_password_hash("password123"))
            for name, email in [
                ("Septian Hutasoit", "septian@moonlay.com"),
                ("Elisabeth Sihombing", "elisabeth@moonlay.com"),
                ("Developer Moonlay", "admin@moonlay.com"),
            ]
        ]
        db.add_all([septian, elisabeth, developer])

        today = date.today()
        db.add_all([
            Task(
                title="Desain Arsitektur Database",
                description="Membuat skema ERD untuk tabel users dan tasks",
                status="Done",
                deadline=today - timedelta(days=1),
                assignee=septian,
            ),
            Task(
                title="Integrasi Endpoint CRUD Task",
                description="Menghubungkan frontend Next.js dengan API FastAPI",
                status="In Progress",
                deadline=today,
                assignee=septian,
            ),
            Task(
                title="Pengujian Fitur AI Chatbot",
                description="Uji respons untuk task yang belum selesai dan task hari ini",
                status="Todo",
                deadline=today + timedelta(days=2),
                assignee=elisabeth,
            ),
        ])
    print("Data demo berhasil disimpan.")


if __name__ == "__main__":
    seed_data()
