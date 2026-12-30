import os
from datetime import date
from sqlalchemy.orm import Session
import models

def answer_task_question(user_message: str, db: Session) -> str:
    # 1. Ambil seluruh data task terkini dari database
    tasks = db.query(models.Task).all()
    today = date.today()

    task_summary = []
    for t in tasks:
        assignee_name = t.assignee.name if t.assignee else "Belum ada assignee"
        task_summary.append({
            "title": t.title,
            "status": t.status,
            "deadline": str(t.deadline) if t.deadline else "Tidak ada",
            "assignee": assignee_name,
            "description": t.description or ""
        })

    api_key = os.getenv("GEMINI_API_KEY")

    # 2. Jika API Key Gemini tersedia, gunakan Gemini AI
    if api_key:
        try:
            import google.generativeai as genai
            genai.configure(api_key=api_key)
            model = genai.GenerativeModel("gemini-1.5-flash")
            
            prompt = f"""
            Kamu adalah AI Assistant untuk aplikasi Task Management Moonlay Technologies.
            Berikut adalah data seluruh task saat ini (Tanggal hari ini: {today}):
            {task_summary}

            Pertanyaan Pengguna: "{user_message}"

            Instruksi:
            - Jawablah dengan ramah, jelas, akurat, dan gunakan bahasa Indonesia yang profesional.
            - Jawab secara langsung berdasarkan data task di atas.
            """
            response = model.generate_content(prompt)
            if response and response.text:
                return response.text.strip()
        except Exception as e:
            print(f"Gemini API Error: {e}, beralih ke rule-based fallback.")

    # 3. Smart Rule-Based Engine (Fallback cerdas yang menjawab 100% sesuai instruksi soal jika tanpa API key)
    query = user_message.lower()

    # Soal: "Tampilkan semua task yang statusnya belum selesai."
    if "belum selesai" in query or "belum beres" in query or "not done" in query:
        uncompleted = [t for t in tasks if t.status.lower() != "done"]
        if not uncompleted:
            return "Hebat! Semua task saat ini sudah selesai."
        reply = "Berikut adalah daftar task yang belum selesai:\n"
        for i, t in enumerate(uncompleted, 1):
            assignee = t.assignee.name if t.assignee else "Tanpa Assignee"
            reply += f"{i}. {t.title} [Status: {t.status}, Assignee: {assignee}, Deadline: {t.deadline or '-'}]\n"
        return reply

    # Soal: "Berapa jumlah task yang sudah selesai?"
    if "jumlah task" in query and "selesai" in query or "berapa yang selesai" in query:
        completed_count = sum(1 for t in tasks if t.status.lower() == "done")
        return f"Jumlah task yang sudah selesai saat ini ada {completed_count} dari total {len(tasks)} task."

    # Soal: "Tugas apa saja yang deadlinenya hari ini?"
    if "deadline" in query and ("hari ini" in query or "today" in query):
        today_tasks = [t for t in tasks if t.deadline == today]
        if not today_tasks:
            return f"Tidak ada task yang memiliki deadline hari ini ({today})."
        reply = f"Tugas dengan deadline hari ini ({today}):\n"
        for i, t in enumerate(today_tasks, 1):
            reply += f"{i}. {t.title} [Status: {t.status}]\n"
        return reply

    # Soal: "Siapa assignee dari task [judul task]?"
    if "assignee" in query or "penanggung jawab" in query or "siapa" in query:
        for t in tasks:
            if t.title.lower() in query:
                assignee = t.assignee.name if t.assignee else "belum ditugaskan ke siapa pun"
                return f"Assignee untuk task '{t.title}' adalah {assignee}."

    # Jawaban umum jika pertanyaan bebas
    return (
        f"Saat ini tercatat ada total {len(tasks)} task di sistem. "
        "Anda bisa bertanya seperti: 'Tampilkan semua task yang belum selesai', "
        "'Berapa jumlah task yang sudah selesai?', atau 'Tugas apa saja yang deadlinenya hari ini?'."
    )