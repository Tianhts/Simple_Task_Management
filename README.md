# Moonlay Task Management

Aplikasi manajemen tugas untuk technical test Front-End & Back-End Developer Intern. Dashboard Next.js menyediakan login, daftar dan filter tugas, CRUD, serta pemilihan assignee dari API. FastAPI menggunakan JWT untuk operasi perubahan tugas dan PostgreSQL untuk menyimpan data.

## Menjalankan proyek

Siapkan Python 3.13, Node.js 22 LTS (22.18 atau lebih baru), dan PostgreSQL.

### 1. PostgreSQL

Gunakan database PostgreSQL kosong dengan akun yang dapat membuat tabel. Untuk membuat database demo lokal dengan Docker, jalankan perintah berikut.

```sh
docker run --name moonlay-postgres -e POSTGRES_USER=moonlay -e POSTGRES_PASSWORD=local_password -e POSTGRES_DB=moonlay_db -p 127.0.0.1:5432:5432 -d postgres:16
```

Nilai `DATABASE_URL` di `backend/.env.example` sesuai dengan container di atas. Jika memakai PostgreSQL yang sudah tersedia, gunakan URL database Anda sendiri.

### 2. Backend

Dari root repositori, buat virtual environment.

```sh
cd backend
python -m venv venv
```

Pada PowerShell

```powershell
.\venv\Scripts\Activate.ps1
Copy-Item .env.example .env
```

Pada macOS atau Linux

```sh
source venv/bin/activate
cp .env.example .env
```

Isi `DATABASE_URL` di `backend/.env`. Untuk `SECRET_KEY`, salin hasil perintah berikut ke file yang sama.

```sh
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Setelah PostgreSQL siap, instal dependensi, isi database demo, lalu jalankan API.

```sh
python -m pip install -r requirements.txt
python seed.py
python -m uvicorn main:app --reload
```

Data demo mencakup pengguna, tugas untuk ketiga status, dan sebuah tugas dengan deadline hari ini. Jalankan seeder pada database demo. Gunakan [Swagger UI](http://127.0.0.1:8000/docs) untuk melihat kontrak API.

### 3. Frontend

Jalankan perintah berikut dari root repositori di terminal terpisah.

```sh
cd frontend
npm ci
npm run dev
```

Buka [dashboard](http://localhost:3000) dan masuk dengan email `septian@moonlay.com` dan password `password123` dari seeder. Ubah status langsung dari kartu tugas atau melalui form edit. Pada konfigurasi standar, browser mengakses `http://127.0.0.1:8000/api`. Jika lokasi API berbeda, atur `NEXT_PUBLIC_API_URL` di `frontend/.env.local` dengan URL yang diakhiri `/api`. Jika origin frontend berubah, sesuaikan `CORS_ORIGINS` di `backend/.env`.

`npm run lint` dan `npm run build` dapat dijalankan dari `frontend/`.

## API dan ERD

- Impor koleksi dan jalankan dari awal agar request berikutnya dapat memakai token dan ID hasil request sebelumnya. Variabel `baseUrl` default mengarah ke `http://127.0.0.1:8000`. Gunakan database demo karena runner membuat akun pengujian yang tersimpan. Task pengujian dihapus di akhir. [Postman Collection](docs/Moonlay_API.postman_collection.json)
- Satu pengguna dapat menjadi assignee untuk banyak tugas. Setiap tugas dapat memiliki satu assignee atau belum ditugaskan. Kolom `tasks.assignee_id` mengacu ke `users.id`. [Diagram ERD](docs/ERD.png) · [Sumber DBML](docs/ERD.dbml)
- `backend/` memuat konfigurasi koneksi, model SQLAlchemy, validasi Pydantic, autentikasi, dan endpoint. `frontend/app/` memuat dashboard Next.js. `docs/` memuat artefak penilaian.

## Bonus AI chatbot

Buka widget chat di dashboard. Endpoint `POST /api/chatbot` membaca tugas terbaru dan informasi assignee dari PostgreSQL. Jika `GEMINI_API_KEY` diisi di `backend/.env`, backend mengirimkan pertanyaan beserta konteks tugas ke API Gemini `generateContent` melalui `urllib.request` bawaan Python. Model default adalah `gemini-3.5-flash-lite` dan bisa diatur melalui `GEMINI_MODEL`. Jalankan ulang backend setelah mengubah konfigurasi.

Jika API key kosong atau penyedia tidak dapat menjawab, chatbot menggunakan pencocokan pola dan data terbaru dari database untuk menjawab skenario demo berikut.

- “Tampilkan semua task yang statusnya belum selesai.”
- “Berapa jumlah task yang sudah selesai?”
- “Tugas apa saja yang deadlinenya hari ini?”
- “Siapa assignee dari task Integrasi Endpoint CRUD Task?”

Gunakan data demo saat mengaktifkan Gemini karena konteks tugas dikirim ke penyedia.
