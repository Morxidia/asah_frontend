# Sultaf Smart Procurement

Repositori tim A26-CS130 untuk aplikasi pengadaan bahan baku Sultaf Restaurant.
Dokumen ini memusatkan rancangan integrasi Gen AI yang menjadi tanggung jawab
Oktavian. Branch ini sudah memiliki **prototipe FastAPI dengan integrasi Gemini
opsional**. Model intent dan sentimen belum dilatih. Frontend, backend Express,
data Sultaf, dan deployment belum ada.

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
disepakati Oktavian dan Gurat**. Endpoint procurement memakai Gemini bila
`GEMINI_API_KEY` tersedia, lalu menghitung jumlah dan biaya dari data request
secara lokal. Endpoint intent dan sentimen saat ini mengembalikan `503` karena
belum ada data maupun model terlatih.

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

## Menjalankan prototipe lokal

Jalankan dari akar repo dengan Python 3.11 atau lebih baru:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r ai_service/requirements.txt
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
# Isi GENAI_SERVICE_TOKEN dan GEMINI_API_KEY di .env dengan nilai milikmu.
python -m uvicorn ai_service.main:app --reload
```

Buka `http://localhost:8000/docs`, klik **Authorize**, lalu isi
`GENAI_SERVICE_TOKEN` dari `.env`. File `.env` diabaikan Git. Bila key Gemini
tidak ada atau request Gemini gagal, layanan tetap membuat draft dengan parser
deterministik; respons menandai asal hasil melalui `generation_mode`.

Gemini hanya menerima pesan koki, nama/ID/satuan bahan, serta nama/ID resep.
Formula gramasi, harga, nama toko, dan kontak supplier tidak dikirim. Server
memvalidasi ID hasil Gemini dan menghitung porsi serta biaya dari data request.
Adapter memakai [Gemini generateContent REST](https://aistudio.google.com/api-reference/generate-content)
dengan [output JSON terstruktur](https://aistudio.google.com/docs/structured-output).

Contoh request di [tests/fixtures/synthetic_request.json](tests/fixtures/synthetic_request.json)
adalah **data fiktif untuk menguji alur**, bukan data, resep, harga, atau
supplier Sultaf. Jangan memakai nilai contoh itu untuk keputusan belanja.

Jalankan pengujian dari akar repo:

```powershell
python -m unittest discover -v
```

Prototipe `/procurement/generate` menafsirkan pesan lewat Gemini saat key
tersedia. Parser deterministik menjadi fallback. Layanan menghitung porsi dari
resep yang dikirim, mengonversi
`g`/`kg`/`ons` serta `ml`/`l`, dan memilih penawaran termurah yang satuannya
bisa dikonversi. Jika jumlah, bahan, atau konversi tidak jelas, hasil diberi
status `needs_clarification`. Jika harga tidak tersedia, estimasi bernilai
`null`. Belum ada RAG, klasifikasi intent, guardrails semantik, atau audit DB.
Pemilihan supplier berdasar jarak belum
tersedia karena kontrak belum memuat lokasi toko dan titik pembeli.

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
5. Setelah integrasi LLM: kuota habis, layanan gagal, atau lebih dari 15 detik
   harus memberi error jelas dan UI beralih ke input manual.
6. Setelah guardrails dibuat: pertanyaan di luar konteks memberi
   `out_of_scope`, tanpa `draft_items`.

Saat integrasi, cocokkan `/docs` dan `/openapi.json` milik layanan dengan
kontrak ini. Isi tabel hasil model, URL live, serta hasil UAT hanya setelah
bukti pengujian tersedia.
