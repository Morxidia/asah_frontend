# Sultaf Smart Procurement

Repositori tim A26-CS130 untuk aplikasi pengadaan bahan baku Sultaf Restaurant.
Peta status, roadmap, checklist, tech stack, kontrak API, dan kebutuhan data ada
di [docs/README.md](docs/README.md). **Untuk asesor:** peta bukti per butir rubrik
Gen AI ada di [docs/RUBRIK.md](docs/RUBRIK.md).
Dokumen ini memusatkan rancangan integrasi Gen AI yang menjadi tanggung jawab
Oktavian. Branch ini sudah memiliki **prototipe FastAPI** dengan lapisan provider
LLM (DeepSeek → Gemini → aturan lokal). Model intent dan model sentimen dua kelas
sudah dilatih dengan data sintetis; frontend, backend Express, database, dan
eksekusi deployment belum ada di branch ini.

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
secara lokal. Endpoint intent memakai model lokal dan aturan stok dapur
mendesak; endpoint sentimen masih mengembalikan `503`.

| Endpoint FastAPI | Tujuan | Prioritas |
| --- | --- | --- |
| `POST /api/v1/procurement/generate` | Membuat draft belanja dari pesan koki, katalog, resep, dan penawaran supplier | Main Quest |
| `POST /api/v1/intent/route` | Mengklasifikasikan empat intent dan menandai pesan di luar konteks | Side Quest |
| `POST /api/v1/knowledge/search` | Mencari sumber sintetis dan panduan draft dengan BM25 + Chroma; mendukung filter metadata | Debug retrieval |
| `POST /api/v1/chat/respond` | Chat intent-routed: draft belanja atau jawaban RAG bersumber | Prototipe lokal |
| `GET /api/v1/chat/logs` | Metadata mode respons terbaru, hanya untuk backend bertoken | Diagnostik lokal |
| `GET /api/v1/chat/misses` | Jawaban yang perlu ditinjau: klarifikasi, luar konteks, fallback | Diagnostik lokal |
| `POST /api/v1/supplier/assess` | Skor aspek supplier berbobot + narasi bersumber angka lokal | Prototipe lokal |
| `POST /api/v1/supplier/recommend` | Rekomendasi cepat supplier: harga + skor aspek | Prototipe lokal |
| `POST /api/v1/actions/execute` | Menjalankan quick action setelah konfirmasi pengguna | Semi-agentic, Telegram mock |
| `POST /api/v1/sentiment/analyze` | Klasifikasi ulasan positif/negatif (TF-IDF + LogReg, data sintetis) | Aktif lokal |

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

## Analisis & Prediksi Stok (diambil alih AE)

Pipeline DS dijalankan di layanan AE agar alur belanja punya proyeksi:

- **Data**: [histori_stok.csv](data_science/inventory/histori_stok.csv) — 120 hari
  × 61 bahan, sintetis, berlabel `synthetic_demo`, dibuat mundur dari stok saat ini
  (generator: [generate_stock_history.py](tools/generate_stock_history.py)).
- **Feature engineering**: lag 1/2/3/7 hari, rata-rata 7 hari, indikator akhir pekan.
- **Split waktu** (bukan acak): 20% terakhir per bahan sebagai uji.
- **Dua model dibandingkan**: moving-average baseline vs regresi linier, metrik
  MAE/RMSE. Hasil terakhir: MAE **88,5** vs **100,0** (regresi linier dipilih,
  ~11,5% lebih baik); laporan di [stock-forecast-report.json](docs/stock-forecast-report.json).
- **Keluaran**: proyeksi 7 hari, perkiraan hari sampai habis, dan rekomendasi
  jumlah beli. Proyeksi mengasumsikan **tanpa restock**.
- **Akses**: `POST /api/v1/stock/forecast` dan chat "prediksi stok" / "kapan habis".

Semua angka sintetis; ini bukti pipeline, bukan prediksi operasional Sultaf.

## Alur percakapan bernama

`POST /api/v1/assistant/turn` menjalankan satu giliran dan mengembalikan
`state` sesi: `menu_id`, `menu_name`, `portions`, dan `stage`
(`menu → shortage → priority → recommendation → draft`). Balasan chat biasa
(`/chat/respond`) juga mendapat baris **"Konteks: …"** dan saran langkah
berikutnya ketika sesi sudah menyebut menu. Contoh alurnya:

```
saya mau beli bahan untuk nasi kebuli kambing
30 porsi
prioritas untuk dibeli?
rekomendasi yang harus dibeli?
```

Balasan "30 porsi" mengisi slot porsi pada menu yang sama, bukan memulai
percakapan baru. State hanya di memori dengan TTL; Express tetap pemilik
riwayat permanen.

## Ketahanan input (typo, Inggris, campuran)

Semua routing memakai satu normalizer ([normalize.py](ai_service/normalize.py)):
casefold, buang tanda baca, kamus slang/typo + kamus Inggris→Indonesia di
[data_science/nlp/kamus_normalisasi.csv](data_science/nlp/kamus_normalisasi.csv),
lalu pencocokan fuzzy untuk nama menu dan kata kunci (`nasi kebli`, `kurng`).
Set uji badai ([storm_cases.csv](data_science/nlp/storm_cases.csv)) menjalankan
kalimat typo, Inggris, campuran, dan slang lewat jalur aturan tanpa LLM:

```powershell
$env:PYTHONPATH = "."
python tools/evaluate_routing.py
```

Hasil saat ini **36/36 (100%)** pada set yang ditulis manual untuk repo ini —
bukan holdout independen. Setiap kalimat yang gagal saat Anda uji sebaiknya
ditambahkan ke CSV itu, bukan ditambal sebagai regex baru.

## Penyedia LLM

Lapisan `ai_service/llm.py` memilih penyedia berurutan: **DeepSeek** (bila
`DEEPSEEK_API_KEY` ada), lalu **Gemini**, lalu **aturan lokal**. Paksa salah satu
dengan `LLM_PROVIDER=deepseek|gemini`. DeepSeek memakai API kompatibel OpenAI
(`DEEPSEEK_BASE_URL`, default `https://api.deepseek.com`), model default
`deepseek-chat`. Bila semua gagal, fitur tetap berjalan dari perhitungan lokal
dan `generation_mode` menandai fallback-nya.

## Aksi cepat, guardrail, dan penilaian supplier

- **Guardrail domain** berjalan sebelum model intent: 20/20 pertanyaan di luar
  pengadaan ditolak pada set regresi `tools/evaluate_guardrails.py`, sementara
  model intent saja masih meloloskan 15/20. Set ini ditulis manual untuk repo,
  bukan holdout independen.
- **Edit draft multi-turn**: kirim `session_id` di `/chat/respond`, lalu pesan
  seperti "ubah beras basmati jadi 5 kg" mengubah draft sebelumnya. Draft hanya
  disimpan singkat di memori; Express tetap pemilik riwayat.
- **Quick action** muncul di `quick_actions[]`. Tombol baru berjalan lewat
  `/actions/execute` dengan `confirmed=true`; tiket sekali pakai. Tanpa
  `TELEGRAM_BOT_TOKEN`, statusnya `mocked` dan tidak ada pesan yang benar-benar
  terkirim.
- **Penilaian supplier** memberi bobot eksplisit pada harga, kualitas,
  pengiriman, pelayanan, dan kelengkapan. Angka dihitung lokal; Gemini hanya
  menulis narasi dan ditolak bila menyebut angka di luar payload. Detail,
  termasuk batas klaim evaluasinya, ada di [docs/supplier-assessment.md](docs/supplier-assessment.md).
- **Alur beli**: draft yang siap memunculkan dua tombol — ringkasan dan
  **"Kirim permintaan beli"** dengan format `Tolong belikan <bahan> <jumlah> di
  <toko>`. Keduanya tetap butuh konfirmasi; rekomendasi supplier juga
  menyediakan tombol permintaan beli untuk toko terpilih.
- **Alur rekomendasi supplier**: pesan dibaca untuk mendeteksi kebutuhan
  (mendesak, hemat, kualitas, dst.), data supplier diambil dari RAG, skor aspek
  diberi bobot sesuai kebutuhan, lalu **LLM hanya memilih** di antara kandidat
  yang sudah dihitung. Contoh: `rekomendasi supplier beras basmati termurah`
  atau rantai `cari supplier untuk bahan yang menipis`.
- **Cek stok dapur**: data stok sintetis
  ([stok_dapur.csv](data_science/inventory/stok_dapur.csv)) membuat pertanyaan
  seperti "bahan menu yang kurang apa" dijawab langsung — bahan di bawah minimum,
  statusnya, dan menu yang paling terdampak — tanpa LLM dan tanpa menebak.
- **Kontak supplier**: 16 kontak sintetis
  (`data_science/supplier_contacts/kontak_supplier.csv`) masuk ke dokumen RAG.
  Nomor telepon/WhatsApp dan email **disamarkan sebelum dikirim ke Gemini**;
  kontak hanya ditampilkan lewat jawaban terstruktur lokal. Data kontak asli
  mitra belum ada dan harus diverifikasi sebelum dipakai.
- **MCP**: layanan yang sama juga tersedia sebagai MCP server stdio
  (`python -m ai_service.mcp_server`) dengan empat tool — chat, penilaian
  supplier, rekomendasi cepat, dan pencarian RAG. Kontak tetap diredaksi.
  Detail dan cara menyambungkannya ada di [docs/mcp.md](docs/mcp.md).
- **Batas permintaan dan waktu**: setiap endpoint punya anggaran per menit
  (`429` + `Retry-After`); panggilan Gemini diulang beberapa kali, dan pada
  `/procurement/generate` dapat dikembalikan sebagai `504`/`429` bila
  `GENAI_UPSTREAM_STRICT=1` (default: fallback deterministik).
- Daftar variabel lingkungan ada di [.env.example](.env.example). Jangan
  mengaktifkan `AE_USE_SYNTHETIC_DEMO` di lingkungan operasional.

Halaman demo `/demo/chat` menampilkan tombol quick action dan mengirim
`session_id` otomatis, sehingga alur edit draft bisa dicoba di browser.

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
`null`. Chat RAG lokal memakai ChromaDB/TF-IDF dan BM25 dengan filter metadata;
log diagnostik lokal tersedia, sedangkan guardrails semantik lengkap belum ada.
Pemilihan supplier berdasar jarak belum
tersedia karena kontrak belum memuat lokasi toko dan titik pembeli.

## Data dan evaluasi yang diperlukan

### Sprint 2: model intent sintetis

Prototipe RAG dan chatbot berikutnya dijelaskan di [RAG dan chatbot lokal](docs/rag-chat.md).
Untuk mencoba bentuk chatbot di browser, aktifkan `AE_USE_SYNTHETIC_DEMO=1`,
jalankan Uvicorn, lalu buka `http://127.0.0.1:8000/demo/chat`.

Dua baseline intent telah dilatih dari 578 kalimat handoff DS dan 80 contoh
`urgent_stockout` sintetis buatan AE. Linear SVM mendapat macro F1 0,880 pada
holdout berbasis grup template; recall `urgent_stockout` masih 0,50. Angka ini
**bukan performa pada data Sultaf nyata**. Metode, keterbatasan, dan artefak
ada di [laporan Sprint 2](docs/sprint2-intent-report.md). Endpoint intent
aktif lokal dengan aturan eksplisit stok dapur mendesak, tetapi belum diuji
pada kalimat staf Sultaf asli. Nilai `confidence` dari SVM adalah skor relatif,
bukan probabilitas terkalibrasi.

### Sprint 1: paket sintetis DS

Paket handoff Kemal v0.1.0 ada di `data_science/handoff/paket_ai_engineer/`.
Seluruh isinya sintetis dan hanya untuk development/demo. Untuk menguji request
pertama, gunakan `05_format_api_ae/contoh_request_TC001.json` sebagai body
`POST /api/v1/procurement/generate` dengan header `X-Service-Token`.
Endpoint tetap menerima context dari caller; server tidak membaca data demo
secara otomatis.

Evaluasi offline deterministik (tanpa biaya Gemini):

```powershell
$env:PYTHONPATH = "."
python tools/evaluate_procurement.py
```

Laporan per kasus ditulis ke `docs/sprint1-evaluation.json`. Hasil saat ini:
**41/41 kasus yang dapat dinilai lulus** setelah alias dari CSV DS ditambahkan
ke context demo dan parser mengenali satuan `kilo`.
TC009, TC016, dan TC020 perlu keputusan konversi `pcs` ke `lembar` untuk roti
pita; TC027 perlu keputusan telur `kg` ke `butir`. Empat kasus itu tidak masuk
penyebut skor. Evaluator membandingkan ID, jumlah, satuan, dan outcome untuk
kasus OK; untuk status non-OK saat ini hanya memeriksa `needs_clarification`.
Skor ini hasil parser deterministik pada data sintetis, bukan akurasi Gemini
atau performa lapangan.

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

Model sentimen, local SLM, bot Telegram/WhatsApp, dan optimasi tambahan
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
