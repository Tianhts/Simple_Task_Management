# Frontend Moonlay TaskFlow

Siapkan backend sesuai panduan proyek. Lalu, jalankan perintah berikut dari direktori `frontend` dengan Node.js 22 LTS versi 22.18 atau lebih baru. [Panduan proyek](../README.md)

```sh
npm ci
npm run dev
```

Buka [Moonlay TaskFlow](http://localhost:3000). Alamat API bawaan adalah `http://127.0.0.1:8000/api`. Untuk alamat lain, atur `NEXT_PUBLIC_API_URL` di `.env.local` dan sertakan `/api` di akhir URL.

Gunakan `npm run lint` untuk memeriksa kode dan `npm run build` untuk membuat build produksi.
