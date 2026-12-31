# TaskFlow_Simple Task Management

**Technical Test Front-End & Back-End Developer Intern**

Aplikasi untuk mengelola tugas tim melalui dashboard Next.js. Pengguna dapat melihat dan mencari tugas, masuk untuk menambah, mengedit, menghapus atau mengganti status, serta memilih assignee dari daftar pengguna PostgreSQL. **Hola**, asisten tugas TaskFlow, menjawab pertanyaan tentang data tugas melalui Google Gemini.

[Menjalankan proyek](#menjalankan-proyek) · [Tutorial tiga akun](docs/Tutorial.md) · [API dan Postman](#api-dan-postman) · [ERD](#erd) · [Bonus chatbot](#bonus-chatbot-hola) · [Cakupan penilaian](#cakupan-penilaian)

## Menjalankan proyek

Siapkan **Python 3.13**, **Node.js 22 LTS (22.18 atau lebih baru)**, npm, dan **PostgreSQL**. Setup ini menggunakan PostgreSQL 16. Semua perintah dimulai dari root repositori kecuali setelah perintah `cd`.

### 1. Siapkan PostgreSQL

Gunakan database PostgreSQL kosong dengan pengguna yang memiliki izin membuat tabel. Jika menggunakan Docker, buat database demo lokal dan tunggu sampai siap menerima koneksi.

```sh
docker run --detach --name moonlay-postgres -e POSTGRES_USER=moonlay -e POSTGRES_PASSWORD=local_password -e POSTGRES_DB=moonlay_db -p 127.0.0.1:5432:5432 postgres:16
docker exec moonlay-postgres pg_isready -h 127.0.0.1 -U moonlay -d moonlay_db
```

`DATABASE_URL` di [template backend](backend/.env.example) sudah sesuai dengan container di atas. Jika memakai instance PostgreSQL sendiri, isi URL database tersebut di `backend/.env`. Untuk menggunakan kembali container yang sudah dibuat tetapi berhenti, jalankan `docker start moonlay-postgres`.

### 2. Jalankan FastAPI

```sh
cd backend
python -m venv venv
```

**Windows PowerShell**

```powershell
.\venv\Scripts\Activate.ps1
Copy-Item .env.example .env
```

**macOS atau Linux**

```sh
source venv/bin/activate
cp .env.example .env
```

Jika sudah memiliki `backend/.env`, gunakan file tersebut dan cocokkan variabelnya dengan template. Jalankan perintah ini untuk menghasilkan nilai `SECRET_KEY`, lalu salin hasilnya ke `.env`.

```sh
python -c "import secrets; print(secrets.token_urlsafe(32))"
python -m pip install -r requirements.txt
```

Isi database dengan data demo dan mulai server.

```sh
python seed.py
python -m uvicorn main:app --reload
```

Buka [endpoint pemeriksaan API](http://127.0.0.1:8000/) dan [Swagger UI](http://127.0.0.1:8000/docs). Seeder membuat tabel jika diperlukan dan menambahkan tiga akun serta tiga tugas ketika tabel `users` masih kosong. Pada database yang sudah memiliki akun, seeder melewati pengisian data. FastAPI juga menyiapkan tabel yang diperlukan saat startup.

### 3. Jalankan Next.js

Buka terminal baru dari root repositori.

```sh
cd frontend
npm ci
npm run dev
```

Buka dashboard, pilih akun demo atau isi kredensial, lalu klik **Masuk**. [Dashboard](http://localhost:3000)

| Akun demo | Email | Kata sandi |
| --- | --- | --- |
| Arka Demo | `arka-57@example.com` | `password123` |
| Nara Demo | `nara-84@example.com` | `password123` |
| Admin demo | `admin@moonlay.com` | `password123` |

Ketiga akun diautentikasi melalui API dan mendapat akses kelola tugas yang sama pada dashboard tim. Nama akun admin yang tampil setelah login adalah **Developer Moonlay**. [Tutorial login dan CRUD untuk tiap akun](docs/Tutorial.md)

### Konfigurasi environment

| File | Variabel | Kegunaan |
| --- | --- | --- |
| `backend/.env` | `DATABASE_URL` | Koneksi PostgreSQL. Gunakan URL database demo atau instance yang disiapkan untuk proyek. |
| `backend/.env` | `SECRET_KEY` | Nilai acak untuk penandatanganan JWT, minimal 32 byte. |
| `backend/.env` | `ALGORITHM` | Algoritma JWT. Template menggunakan `HS256`. |
| `backend/.env` | `ACCESS_TOKEN_EXPIRE_MINUTES` | Masa berlaku JWT. Nilai bawaan `1440` menit. |
| `backend/.env` | `CORS_ORIGINS` | Origin frontend yang diizinkan, dipisahkan dengan koma. Nilai bawaan `http://localhost:3000,http://127.0.0.1:3000`. |
| `backend/.env` | `GEMINI_API_KEY` | API key opsional untuk mode LLM. Nilai kosong mengaktifkan mode lokal. |
| `backend/.env` | `GEMINI_MODEL` | Nama model Gemini. Nilai bawaan `gemini-3.5-flash-lite`. |
| `frontend/.env.local` | `NEXT_PUBLIC_API_URL` | Base URL yang dipakai browser. Nilai bawaan `http://127.0.0.1:8000/api`. |

URL frontend harus mencakup akhiran `/api`. Jika frontend berjalan di host atau port lain, tambahkan origin tersebut ke `CORS_ORIGINS`. Simpan kredensial database, secret JWT, dan key Gemini di konfigurasi backend lokal. `.gitignore` mengecualikan file konfigurasi lokal dari Git.

## Skenario demo

| Langkah | Hasil yang dapat diperiksa |
| --- | --- |
| 1. Buka dashboard | Daftar, kartu ringkasan status, pencarian berdasarkan judul, deskripsi dan assignee, serta filter status tampil. Tamu dapat membaca tugas dan membuka chatbot. |
| 2. Masuk dengan salah satu dari tiga akun demo | Pengguna dapat membuat, mengedit, mengganti status, dan menghapus tugas. Sesi tetap tersedia setelah halaman dimuat ulang. |
| 3. Klik **Tambah Task Baru** | Isi judul, deskripsi, status, deadline, dan pilih salah satu **Assignee**. Pilihan pengguna berasal dari `GET /api/users`. Tugas baru tampil dengan nama assignee. |
| 4. Edit tugas dan ubah status | Ubah detail melalui formulir edit, lalu ubah status langsung dari kartu ke `Done`. Filter `Done` menampilkan tugas tersebut dan ringkasan ikut diperbarui. |
| 5. Tanya **Hola** | Perhatikan sumber jawaban dan teks yang muncul bertahap. Tanyakan jumlah tugas selesai sebelum dan sesudah perubahan status, lalu bandingkan jawabannya dengan daftar tugas. |
| 6. Hapus tugas demo yang dibuat | Hapus melalui tombol pada kartu dan konfirmasi. Pencarian atau pemuatan ulang memastikan tugas sudah hilang. |

## API dan Postman

Base URL lokal adalah `http://127.0.0.1:8000`. Login menerima JSON dengan `email` dan `password`, lalu mengembalikan `access_token`, `token_type`, dan `user`. Untuk request yang mengubah tugas, kirim header `Authorization: Bearer <access_token>`.

| Metode | Endpoint | Akses | Respons sukses | Fungsi |
| --- | --- | --- | --- | --- |
| GET | `/` | Publik | `200` | Memeriksa respons API. |
| POST | `/api/auth/register` | Publik | `200` | Membuat akun dengan `name`, `email`, dan `password`. |
| POST | `/api/auth/login` | Publik | `200` | Memvalidasi kredensial dan menerbitkan JWT. |
| GET | `/api/users` | Publik | `200` | Mengambil daftar pengguna untuk dropdown assignee. |
| GET | `/api/tasks` | Publik | `200` | Mengambil daftar tugas. Filter opsional, misalnya `?status=In%20Progress`. |
| POST | `/api/tasks` | JWT | `201` | Membuat tugas dan mengembalikan data tersimpan. |
| GET | `/api/tasks/{task_id}` | Publik | `200` | Mengambil satu tugas berdasarkan ID. |
| PUT | `/api/tasks/{task_id}` | JWT | `200` | Memperbarui field yang dikirim, termasuk status saja. |
| DELETE | `/api/tasks/{task_id}` | JWT | `200` | Menghapus tugas dan mengembalikan pesan konfirmasi. |
| POST | `/api/chatbot` | Publik | `200` | Menerima `message` dan mengembalikan `reply`. |
| POST | `/api/chatbot/stream` | Publik | `200` | Menerima `message` dan mengirim sumber, potongan teks, serta status akhir dalam format NDJSON. |

**Contoh payload** untuk `POST /api/tasks`. Gunakan ID assignee dari respons `GET /api/users`.

```json
{
  "title": "Tinjau dokumentasi API",
  "description": "Jalankan koleksi Postman dan cek respons tiap endpoint.",
  "status": "Todo",
  "deadline": "2027-01-05",
  "assignee_id": 1
}
```

Judul wajib diisi dan maksimal 200 karakter. Status yang diterima adalah `Todo`, `In Progress`, dan `Done`. Saat membuat tugas, status bawaan adalah `Todo` dan format deadline adalah `YYYY-MM-DD`. Untuk mengubah status saja, kirim `{"status":"Done"}` melalui `PUT`. Field yang tidak disertakan mempertahankan nilai sebelumnya. Kirim `null` untuk mengosongkan deskripsi, deadline, atau assignee.

Respons kesalahan yang dapat dicoba meliputi `400` untuk registrasi dengan email duplikat, `401` untuk login gagal atau JWT tidak berlaku pada request tulis, `404` untuk ID tugas yang tidak ditemukan, dan `422` untuk payload yang gagal validasi seperti status di luar pilihan atau assignee yang tidak ada.

### Jalankan koleksi

1. Impor [Moonlay API Postman Collection](docs/Moonlay_API.postman_collection.json). Contoh request dan response tersimpan untuk setiap endpoint.
2. Buka **Collection Runner** dan periksa variabel `baseUrl`. Nilai default adalah `http://127.0.0.1:8000`. Gunakan alamat backend tanpa akhiran `/api`.
3. Jalankan seluruh koleksi dalam urutan yang tersedia. Skrip koleksi membuat akun uji, meneruskan JWT dan ID antar-request, menguji CRUD, empat pertanyaan chatbot, dan urutan event streaming, lalu menghapus tugas uji. Akun uji tetap tersimpan di database.
4. Untuk mengulang assertion chatbot secara konsisten, jalankan backend dengan `GEMINI_API_KEY` kosong. Untuk skenario deadline hari ini, gunakan tanggal lokal yang sama di mesin Postman dan backend.

Jika Newman sudah terpasang, jalankan perintah berikut dari root repositori.

```sh
newman run docs/Moonlay_API.postman_collection.json --env-var "baseUrl=http://127.0.0.1:8000"
```

## ERD

![ERD PostgreSQL yang memperlihatkan relasi users.id dengan tasks.assignee_id](docs/ERD.png)

| Tabel | Data yang disimpan |
| --- | --- |
| `users` | `id` sebagai primary key, nama, email unik, hash kata sandi dengan bcrypt, dan waktu dibuat. |
| `tasks` | `id` sebagai primary key, judul, deskripsi, status, deadline, `assignee_id` sebagai foreign key, serta waktu dibuat dan diperbarui. |

Relasi **satu ke banyak** menghubungkan `users.id` ke `tasks.assignee_id`. Satu pengguna bisa ditugaskan ke banyak tugas, sedangkan satu tugas memiliki paling banyak satu assignee. `assignee_id` boleh kosong untuk tugas yang belum dibagikan. Skema ORM dan definisi ERD dapat diperiksa dari sumbernya. [Model SQLAlchemy](backend/app/models.py) · [Sumber diagram DBML](docs/ERD.dbml)

## Bonus chatbot Hola

### Cara mengaktifkan Gemini

1. Buat API key untuk Gemini di Google AI Studio. [Panduan API key Gemini](https://aistudio.google.com/docs/api-key)
2. Isi nilai `GEMINI_API_KEY` di `backend/.env` dengan key milik Anda. Untuk model bawaan, gunakan konfigurasi berikut.

   ```dotenv
   GEMINI_API_KEY=isi_dengan_api_key_anda
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```

3. Mulai ulang FastAPI, buka dashboard, lalu buka **Hola**. Asisten ini menunjukkan cara bertanya dan mengambil contoh judul assignee dari daftar tugas. Lihat label sumber pada jawaban. Untuk mencoba mode lokal, kosongkan `GEMINI_API_KEY` dan mulai ulang FastAPI. [Tutorial Hola](docs/Tutorial.md#coba-hola-di-widget-chat)

### Cara kerja

1. Widget mengirim pertanyaan ke `POST /api/chatbot/stream` dalam bentuk `{"message":"..."}`. API menerima 1–2.000 karakter setelah spasi tepi dihapus.
2. Backend mengambil snapshot saat request diterima menggunakan SQLAlchemy. Snapshot memuat ID tugas, judul, deskripsi, status, deadline, dan nama assignee. Tanggal dari server backend dipakai untuk mengartikan **hari ini**.
3. Saat key tersedia, backend memanggil Gemini 3.5 Flash-Lite melalui REST `streamGenerateContent` menggunakan `urllib.request` dari pustaka standar Python. Model menerima pertanyaan, snapshot JSON, dan instruksi untuk menjawab dalam bahasa Indonesia berdasarkan data tersebut. API key dipakai di backend dan konteks tugas dikirim ke Gemini, sehingga gunakan data demo saat mencoba fitur ini. [Model Gemini](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) · [Referensi streaming Gemini](https://aistudio.google.com/api-reference/generate-content/stream-generate-content)
4. Widget membaca event `source` untuk menampilkan label **Gemini** atau **Mode lokal**, lalu merangkai teks asli dari event `delta` dan memunculkannya kata demi kata. Emoji dan indikator loading adalah bagian dari antarmuka.
5. Jika key kosong atau Gemini gagal sebelum mengirim teks, backend menghitung jawaban lokal dari snapshot database yang sama. Jika stream terputus setelah teks mulai muncul, widget memberi status bahwa jawaban belum lengkap. Endpoint `POST /api/chatbot` juga tersedia untuk klien yang membutuhkan satu respons JSON dengan field `reply`.

Contoh respons streaming pada mode lokal, dengan satu objek JSON per baris.

```ndjson
{"type":"source","source":"local"}
{"type":"delta","text":"Jumlah task yang sudah selesai saat ini ada 1 dari total 3 task."}
{"type":"done"}
```

### Empat pertanyaan penilaian

Hasil berikut berlaku pada hari seeding untuk database demo baru, sebelum tugas diubah. Mode Gemini dapat memakai susunan kalimat yang berbeda.

| Pertanyaan | Data yang semestinya muncul |
| --- | --- |
| “Tampilkan semua task yang statusnya belum selesai.” | **Integrasi Endpoint CRUD Task** (`In Progress`) dan **Pengujian Fitur AI Chatbot** (`Todo`). |
| “Berapa jumlah task yang sudah selesai?” | **1 dari 3 tugas**, yaitu **Desain Arsitektur Database**. |
| “Tugas apa saja yang deadlinenya hari ini?” | **Integrasi Endpoint CRUD Task**, karena seeder mengatur deadline-nya ke tanggal seeding. |
| “Siapa assignee dari task Integrasi Endpoint CRUD Task?” | **Arka Demo**. Gunakan judul tugas lengkap agar mode lokal dapat mencocokkannya. |

Untuk menguji bahwa jawaban mengikuti data terbaru, ubah satu tugas dari `Todo` ke `Done`, lalu tanyakan kembali jumlah tugas selesai. Untuk demo deadline pada hari berikutnya, set deadline salah satu tugas ke tanggal saat pengujian.

Contoh request `POST /api/chatbot` pada data seed awal.

```json
{"message": "Berapa jumlah task yang sudah selesai?"}
```

Contoh respons `200 OK` dari mode lokal.

```json
{"reply": "Jumlah task yang sudah selesai saat ini ada 1 dari total 3 task."}
```

## Arsitektur dan struktur proyek

```mermaid
flowchart LR
    U["Reviewer / pengguna"] --> F["Next.js · dashboard dan widget"]
    F -->|"REST JSON · JWT untuk perubahan task"| B["FastAPI · validasi dan autentikasi"]
    B -->|"SQLAlchemy · psycopg2"| D[("PostgreSQL")]
    B -->|"streamGenerateContent jika key tersedia"| G["Gemini"]
    B -->|"Mode lokal"| L["Jawaban berbasis aturan"]
```

| Lokasi | Tanggung jawab |
| --- | --- |
| [frontend/app/](frontend/app/) | Titik masuk Next.js App Router, layout, dan gaya global. |
| [Dashboard](frontend/features/dashboard/), [autentikasi](frontend/features/auth/), [tugas](frontend/features/tasks/), [chatbot](frontend/features/chat/) | Dashboard menyusun fitur. Modul autentikasi mengelola sesi, modul tugas mengelola daftar dan formulir, serta modul chatbot mengelola percakapan. Antarmuka menggunakan Tailwind CSS dan Lucide. |
| [frontend/lib/](frontend/lib/) | Klien Axios dan tipe TypeScript untuk data yang dipakai fitur. |
| [backend/main.py](backend/main.py), [config.py](backend/app/config.py) | Perakitan aplikasi FastAPI, lifecycle, CORS, dan konfigurasi runtime. |
| [backend/app/routers/](backend/app/routers/) | Endpoint REST untuk autentikasi, pengguna, tugas, dan chatbot. |
| [database.py](backend/app/database.py), [models.py](backend/app/models.py), [schemas.py](backend/app/schemas.py) | Sesi dan koneksi PostgreSQL, relasi SQLAlchemy, serta validasi dan kontrak respons Pydantic. |
| [security.py](backend/app/security.py), [dependencies.py](backend/app/dependencies.py) | Hash dan verifikasi kata sandi dengan bcrypt, pengolahan JWT dengan python-jose, serta dependency untuk pengguna terautentikasi. |
| [backend/app/services/](backend/app/services/) | Pengambilan snapshot tugas, jawaban lokal, dan klien Gemini. |
| [backend/seed.py](backend/seed.py), [docs/](docs/) | Data demo serta artefak penilaian API dan ERD. |

## Cakupan penilaian

| Kriteria technical test | Bagian yang dapat diperiksa |
| --- | --- |
| Fungsionalitas aplikasi | Login, tambah, lihat, edit, hapus, perubahan status, dan dropdown assignee. [Skenario demo](#skenario-demo) |
| Query PostgreSQL | Data pengguna dan tugas tersimpan di PostgreSQL. Collection Runner menguji penyimpanan, detail, filter status, dan penghapusan melalui API. [API dan Postman](#api-dan-postman) |
| Struktur kode | Dashboard dipisah per fitur. Backend memisahkan routing, autentikasi, validasi, database, dan layanan chatbot. [Arsitektur dan struktur proyek](#arsitektur-dan-struktur-proyek) |
| Dokumentasi API | Koleksi memuat contoh request dan response untuk setiap endpoint, termasuk alur JWT. [Postman Collection](docs/Moonlay_API.postman_collection.json) |
| Kesesuaian ERD | Diagram menunjukkan relasi satu ke banyak melalui foreign key assignee. [ERD](#erd) |
| Bonus chatbot | Cara mengaktifkan Gemini, model dan pustaka, fallback, serta empat pertanyaan dari instruksi. [Bonus chatbot Hola](#bonus-chatbot-hola) |

## Verifikasi dan pemecahan masalah

| Verifikasi | Hasil |
| --- | --- |
| PostgreSQL 16.16 dan Newman | **18 request, 36 assertion lulus**. Cakupannya login, JWT, relasi assignee, validasi status, CRUD, filter, empat pertanyaan chatbot mode lokal, urutan event streaming, dan pemeriksaan tugas setelah dihapus. |
| Kompatibilitas | API tugas, autentikasi, dan chatbot JSON tetap tersedia. Stream chatbot memakai endpoint tersendiri. Pengujian database juga mencakup perubahan status saja, nilai `null` untuk field opsional, dan penolakan ID assignee yang tidak ada. |
| Chromium pada viewport 320 px dan 1440 px | Login admin, tampilan nama akun, CRUD, assignee, pencarian, filter, dan sesi setelah refresh diuji dengan backend dan PostgreSQL. Uji chat mencakup pemunculan kata secara bertahap, source label, penghentian stream, dan preferensi pengurangan animasi. |
| Frontend | Instalasi bersih dengan `npm ci`, lint dengan `npm run lint`, dan build dengan `npm run build` berhasil. Jalankan dari direktori `frontend/`. |
| Jalur Gemini | Streaming langsung dari `gemini-3.5-flash-lite` mengembalikan HTTP `200`, sumber `gemini`, empat event teks, dan `done`. Jawaban menyebut judul dan assignee dari PostgreSQL. Uji simulasi juga mencakup kegagalan sebelum teks muncul dan koneksi putus setelah sebagian teks dikirim. |

| Gejala | Pemeriksaan |
| --- | --- |
| Backend gagal terhubung ke database | Cek status PostgreSQL, port, dan `DATABASE_URL`. Untuk Docker, periksa dengan `docker exec moonlay-postgres pg_isready -h 127.0.0.1 -U moonlay -d moonlay_db`. |
| Dashboard gagal memuat tugas | Buka Swagger UI untuk memastikan backend aktif. Cocokkan `NEXT_PUBLIC_API_URL` dengan alamat backend dan pastikan origin frontend tercantum di `CORS_ORIGINS`. |
| Form gagal memuat daftar assignee | Klik **Muat ulang assignee** di formulir dan cek apakah `GET /api/users` dapat diakses. Form edit tetap menampilkan assignee yang sudah tersimpan. |
| Akun demo gagal masuk | Pastikan seeder dijalankan pada database yang sama dengan backend. Gunakan database demo kosong bila seeder melewati pengisian karena akun sudah tersedia. |
| API mengembalikan `401` saat mengubah tugas | Masuk kembali untuk mendapatkan token aktif. Jika memakai Postman, jalankan ulang request login atau seluruh koleksi. |
| Pertanyaan deadline hari ini menghasilkan daftar kosong | Cocokkan deadline tugas dengan tanggal lokal server backend dan periksa kapan data demo diisi. |
| Chatbot memakai jawaban lokal saat Gemini dikonfigurasi | Periksa `GEMINI_API_KEY`, `GEMINI_MODEL`, koneksi backend ke provider, dan log FastAPI. |
