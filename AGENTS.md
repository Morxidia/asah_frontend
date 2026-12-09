# Petunjuk agent untuk repo Sultaf

Instruksi ini berlaku di seluruh `asah_kece/` dan melengkapi `../AGENTS.md`. Ikuti mode GPT/AUTO/MANUAL dari instruksi induk dan pilihan pengguna. Jangan melakukan commit atau push tanpa permintaan baru yang jelas; pengguna sebelumnya meminta seluruh pekerjaan tetap lokal.

## Sebelum mengubah kode

1. Jalankan `python "C:\Users\oktav\BOT_clean\agent-context\context.py" asah --task "<tugas singkat>" --max-tokens 1200`.
2. Baca [status proyek](docs/PROJECT_STATUS.md), [checklist](docs/TASK_CHECKLIST.md), dan file yang terkait. Periksa `git status`; jangan menimpa pekerjaan yang sudah ada.
3. Bedakan fakta dari kode, rencana di spreadsheet, dan keputusan yang masih memerlukan tim. Jangan menandai kerja FS/DS selesai hanya karena ada di Project Plan.

## Batas arsitektur

- FE → Express → FastAPI. `GENAI_SERVICE_TOKEN` dan `GEMINI_API_KEY` hanya di server/environment; jangan kirim ke browser, log, atau repo.
- AI membuat draft atau jawaban, tidak memesan barang, mengubah stok, menyetujui biaya, atau menugaskan staf. Express memegang autentikasi, penyimpanan, dan aksi bisnis.
- Data handoff DS serta panduan `knowledge_base/` masih sintetis/draft. Tampilkan label dan sitasi; jangan menyebutnya aturan atau harga aktual Sultaf.
- Nilai kuantitas/biaya dihitung dari data terstruktur, bukan teks bebas LLM. Jika satuan/varian ambigu, minta klarifikasi.
- `docs/api-contract.json` dan [API_CONTRACT.md](docs/API_CONTRACT.md) adalah usulan sampai tim FS menyepakati. Saat mengubah skema, sinkronkan kode, contoh, dan dokumentasi.

## Verifikasi minimal sesuai perubahan

- Kode AE: tes terfokus lalu `python -m unittest discover -q` jika menyentuh alur API/chat; cek `git diff --check`.
- Retrieval: `PYTHONPATH` arahkan ke akar repo dan jalankan `python tools/evaluate_rag.py`; catat bahwa set 10 pertanyaan ini bukan holdout independen.
- Procurement: `python tools/evaluate_procurement.py`; empat kasus konversi yang belum disepakati tetap dikecualikan dari klaim skor.
- Dokumen: cek link, endpoint, tanggal, dan status terhadap kode serta sumber. Jangan menaruh token atau data sensitif di contoh.

Laporkan file yang berubah, hasil verifikasi, dan pekerjaan yang masih bergantung pada tim/mitra. Hindari klaim “100% selesai” sebelum integrasi, UAT, dan data divalidasi.
