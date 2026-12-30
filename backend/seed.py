from datetime import date, timedelta
from database import SessionLocal, engine
import models, auth

def seed_data():
    models.Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    # Cek apakah sudah ada data
    if db.query(models.User).count() == 0:
        print("🌱 Seeding Users...")
        users = [
            models.User(name="Septian Hutasoit", email="septian@moonlay.com", password_hash=auth.get_password_hash("password123")),
            models.User(name="Elisabeth Sihombing", email="elisabeth@moonlay.com", password_hash=auth.get_password_hash("password123")),
            models.User(name="Developer Moonlay", email="admin@moonlay.com", password_hash=auth.get_password_hash("password123")),
        ]
        db.add_all(users)
        db.commit()

        print("🌱 Seeding Tasks...")
        today = date.today()
        tasks = [
            models.Task(
                title="Desain Arsitektur Database",
                description="Membuat skema ERD untuk tabel users dan tasks",
                status="Done",
                deadline=today - timedelta(days=1),
                assignee_id=1
            ),
            models.Task(
                title="Integrasi Endpoint CRUD Task",
                description="Menghubungkan frontend Next.js dengan API FastAPI",
                status="In Progress",
                deadline=today,
                assignee_id=1
            ),
            models.Task(
                title="Pengujian Fitur AI Chatbot",
                description="Uji respons query task yang belum selesai dan task hari ini",
                status="Todo",
                deadline=today + timedelta(days=2),
                assignee_id=2
            ),
        ]
        db.add_all(tasks)
        db.commit()
        print("✅ Seeding selesai! Database Neon Anda sekarang sudah terisi data awal.")
    else:
        print("ℹ️ Database sudah memiliki data, seeding dilewati.")
    db.close()

if __name__ == "__main__":
    seed_data()