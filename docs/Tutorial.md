# Tutorial TaskFlow

Gunakan database demo yang baru diisi dengan `python seed.py`, lalu buka dashboard. Panduan ini bisa dijalankan dengan mode Gemini atau mode lokal. [Panduan menjalankan proyek](../README.md#menjalankan-proyek)

## Masuk dengan tiga akun demo

Setiap tombol mengisi email dan kata sandi. Klik **Masuk** untuk mengirim kredensial ke FastAPI. Ketiga akun memakai kata sandi demo `password123`.

| Tombol | Email | Nama yang tampil |
| --- | --- | --- |
| **Isi akun demo** | `arka-57@example.com` | Arka Demo |
| **Akun Nara demo** | `nara-84@example.com` | Nara Demo |
| **Akun admin demo** | `admin@moonlay.com` | Developer Moonlay |

Ketiganya dapat mengelola tugas di ruang kerja yang sama setelah masuk. Sebagai tamu, Anda bisa melihat daftar tugas, mencari, memakai filter, dan bertanya kepada Hola.

## Jalankan alur tugas untuk setiap akun

1. Pilih akun dari tabel, klik **Masuk**, dan cocokkan nama di bagian atas. Muat ulang halaman untuk memastikan sesi masih aktif.
2. Klik **Tambah Task Baru**. Gunakan judul seperti `Uji tutorial Nara`, isi deskripsi dan tenggat, lalu pilih nama akun yang sedang diuji sebagai **Assignee**. Klik **Simpan Task**.
3. Cari tugas lewat kolom **Cari task**. Buka ikon edit, ubah deskripsi, lalu simpan. Dari kartu tugas, ubah status ke **Done**. Pilih filter **Done** dan periksa bahwa kartu tampil.
4. Hapus tugas yang baru dibuat dan konfirmasi. Muat ulang untuk memastikan tugas sudah hilang. Klik **Keluar**, lalu ulangi untuk akun berikutnya.

Untuk memeriksa login gagal, isi salah satu akun demo, ubah kata sandinya, lalu klik **Masuk**. Dashboard menampilkan pesan **Email atau kata sandi salah.**

## Coba Hola di widget chat

1. Klik **Tanya Hola** di sudut kanan bawah. Hola menampilkan petunjuk yang sesuai dengan keadaan tamu atau sesi aktif.
2. Klik **Siapa assignee?**. Jika daftar memuat tugas dengan assignee, judul tugas tersebut masuk ke kolom pertanyaan. Anda bisa mengganti judulnya sebelum menekan **Enter** atau **Kirim pertanyaan**.
3. Coba juga **Task belum selesai**, **Jumlah task selesai**, dan **Deadline hari ini**. Bandingkan dengan data di dashboard. Untuk menguji perubahan data, tandai satu tugas uji sebagai **Done** dan tanyakan jumlahnya kembali.
4. Perhatikan emoji saat loading dan di akhir balasan, serta label **Gemini** atau **Mode lokal** pada jawaban. Tombol **Hentikan jawaban** tersedia selama chat memproses respons.

## Hasil pengujian

Ketiga akun lulus pengujian Chromium dengan FastAPI dan PostgreSQL. Setiap akun berhasil masuk, membuat tugas dengan assignee dan tenggat, mengedit, mengubah status, mencari, memfilter, mempertahankan sesi setelah reload, menghapus tugas, lalu keluar. Login dengan kata sandi keliru mengembalikan HTTP `401`.

Pada pengujian asisten, judul tugas yang baru dibuat langsung tersedia sebagai contoh pertanyaan. Jawaban streaming Gemini menyebut assignee yang sesuai dengan data tersimpan. Tugas uji dihapus dan API mengembalikan HTTP `404` saat masing-masing tugas diperiksa kembali.

Panel Hola lulus uji Chromium pada lebar 320 px. Tombol Escape menutup panel dan mengembalikan fokus ke peluncur. Uji desktop memverifikasi jawaban assignee dari Gemini dan teks yang muncul bertahap.

## File maskot

Tombol chat, kartu panduan, dan avatar balasan memakai satu file GIF animasi. [Aset Hola](../frontend/public/mascot/hola_mascot.gif)
