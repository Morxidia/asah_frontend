# Sultaf Smart Procurement

Repositori tim A26-CS130 untuk aplikasi pengadaan bahan baku Sultaf Restaurant.
Dokumen ini memusatkan rancangan integrasi Gen AI yang menjadi tanggung jawab
Oktavian. **Saat ini branch ini baru berisi kontrak dan dokumentasi; layanan
FastAPI, frontend, backend, model, dataset, dan deployment belum ada.**

## Masalah dan peran AI

Kebutuhan belanja dapur masih dicatat di kertas. Staf belanja perlu mengetahui
jenis rempah, spesifikasi, jumlah, dan toko yang sesuai. AI Procurement
Assistant dirancang mengubah instruksi koki, termasuk jumlah porsi menu,
menjadi **draft** bahan belanja. Koki memeriksa dan mengedit draft sebelum
mengirimnya. Keputusan akhir dan transaksi tetap berada di aplikasi Express.

## Arsitektur yang direncanakan

```text
Koki di React
    -> Express /api/v1 (login, Joi, database PostgreSQL, audit)
    -> FastAPI Gen AI (draft belanja, intent, guardrails)
    -> Express memvalidasi hasil -> React menampilkan draft untuk diedit

Data Science -> katalog dan formula resep terkurasi -> Express -> FastAPI
Express -> supplier dan harga dari database -> FastAPI
```

Frontend tidak memanggil FastAPI langsung. Express memegang autentikasi
pengguna, `GENAI_SERVICE_URL`, dan `X-Service-Token`. Token tidak disimpan di
repo atau dikirim ke browser. Harga dan total biaya yang dihasilkan AI harus
dihitung atau divalidasi ulang oleh Express sebelum ditampilkan sebagai
estimasi. Data yang tidak tersedia tidak boleh diisi dengan angka rekaan.

## Kontrak API Gen AI

Spesifikasi OpenAPI 3.0 yang bisa diimpor ke Swagger/Postman:
[docs/api-contract.json](docs/api-contract.json). Statusnya **usulan untuk
disepakati Oktavian dan Gurat**, bukan bukti endpoint sudah berjalan.

| Endpoint FastAPI | Tujuan | Prioritas |
| --- | --- | --- |
| `POST /api/v1/procurement/generate` | Membuat draft belanja dari pesan koki, katalog, resep, dan penawaran supplier | Main Quest |
| `POST /api/v1/intent/route` | Mengklasifikasikan empat intent dan menandai pesan di luar konteks | Side Quest |
| `POST /api/v1/sentiment/analyze` | Mengklasifikasikan ulasan positif atau negatif | Side Quest, setelah MVP |

Express harus mengirim snapshot data dengan `id_bahan` dari `bahan_baku` dan
`id_toko` dari `toko`. Formula resep dari tim Data Science perlu memakai satuan
baku yang dapat dikonversi. `draft_items` yang dikembalikan AI wajib memakai ID
yang ada pada request. Bila bahan atau jumlah tidak jelas, respons memakai
`needs_clarification`; aplikasi tetap menyediakan input manual. Respons AI
tidak pernah langsung membuat order atau mengubah stok.

Dokumen SRS yang lebih lama menyebut `/chat` dan `/predict`. Master Plan tech
stack terbaru memberi nama endpoint `/api/v1/procurement/generate` dan
`/api/v1/intent/route`; kontrak ini mengikuti nama terbaru. Tim Full-Stack
perlu menyepakati apakah endpoint publik Express memakai nama yang sama.

## Data dan evaluasi yang diperlukan

- **Data:** katalog rempah, spesifikasi, supplier, harga, dan formula resep dari
  tim Data Science. Cantumkan sumber, izin pakai, serta label data asli atau
  dummy saat data tersedia. Jangan mengklaim data primer sudah terkumpul.
- **Preprocessing:** dokumentasikan normalisasi teks Indonesia dan slang pasar,
  pembersihan data, serta chunking dokumen jika RAG dibuat.
- **Intent:** bandingkan minimal dua model/konfigurasi pada set uji yang sama.
  Gunakan macro F1, precision, recall, confusion matrix, latency, dan ukuran
  model. Penanganan class imbalance hanya dilakukan bila distribusi kelas
  memang menunjukkan masalah.
- **Guardrails:** uji minimal 10 pertanyaan di luar konteks dan catat berapa
  yang ditolak. Jangan menyebut target sebagai hasil sebelum pengujian.
- **RAG:** gunakan dokumen katalog dan supplier yang berizin, simpan jejak
  sumber jawaban, dan uji relevansi retrieval sebelum dipakai di alur utama.

Model sentimen, RAG, local SLM, bot Telegram/WhatsApp, dan optimasi tambahan
adalah rencana Side Quest. Pengerjaannya mengikuti kesiapan alur utama.

## Pengujian kontrak sebelum integrasi

1. Koki meminta bahan yang ada dalam katalog: dapat `draft_ready`, ID valid,
   dan jumlah dalam satuan baku.
2. Koki meminta bahan yang tidak ada atau jumlah ambigu: dapat
   `needs_clarification`, tanpa ID atau harga rekaan.
3. Pesan kosong atau payload salah: `422`.
4. Token layanan salah: `401`.
5. Kuota habis, layanan gagal, atau lebih dari 15 detik: error yang jelas dan
   UI beralih ke input manual.
6. Pertanyaan di luar konteks: `out_of_scope`, tanpa `draft_items`.

Setelah FastAPI dibuat, cocokkan `/docs` dan `/openapi.json` milik layanan
dengan kontrak ini. Isi tabel hasil model, URL live, serta hasil UAT hanya
setelah bukti pengujian tersedia.
