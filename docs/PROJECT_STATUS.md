# Status proyek A26-CS130

Per 7 Desember 2026. Dokumen ini mencatat **yang terlihat di checkout lokal AE_deployment**, bukan klaim bahwa pekerjaan anggota lain belum ada. Semua hasil berbasis paket data sintetis Kemal v0.1.0 sampai data mitra divalidasi. Tidak ada commit atau push dari penyusunan dokumen ini.

## Tujuan produk

Sultaf Restaurant membutuhkan alur pengadaan yang menghubungkan permintaan koki, daftar belanja staf, direktori supplier, status pengadaan, dan dashboard. AI membantu membuat **draft** belanja dan menjawab pertanyaan berbasis sumber. Manusia tetap memeriksa draft dan memutuskan pembelian.

Target produk mencakup **Koki, Staf Logistik, dan Manajer**. Prototipe AE lokal saat ini terutama melayani permintaan koki dan tanya jawab umum; API belum mengenal identitas/peran. Alur tugas staf, persetujuan, dan dashboard manajer memerlukan FE, Express, dan database. Rinciannya ada di [USER_ROLES.md](USER_ROLES.md).

## Status yang terverifikasi

| Area | Kondisi lokal | Batasnya |
| --- | --- | --- |
| AE FastAPI | Endpoint procurement, intent, knowledge, chat, log/miss, supplier assess/recommend, actions; rate limit 429 dan timeout 504 opsional | Belum terintegrasi ke Express/FE di checkout ini |
| Gemini | Dipakai untuk interpretasi draft dan jawaban RAG bila key tersedia | Ada fallback; kualitas jawaban nyata belum diuji independen |
| Intent | TF-IDF + Linear SVM, empat intent, guardrail domain sebelum model | Macro F1 0,880 di holdout sintetis; recall urgent model murni 0,50; 20/20 luar konteks ditolak pada set regresi (model saja bocor 15/20) |
| RAG | CSV DS + tiga panduan draft; chunking, ChromaDB/TF-IDF + BM25, filter metadata | 10/10 Recall@5 pada set sintetis yang sudah dipakai saat pengembangan; bukan uji independen |
| Penilaian supplier | Lima aspek berbobot dari 160 ulasan sintetis; rekomendasi cepat harga + aspek; narasi Gemini divalidasi angka | 25/25 pada 25 kalimat tulis tangan (lexicon disesuaikan, bukan benchmark); data sintetis |
| Procurement | 41/41 kasus sintetis yang dapat dinilai; edit draft multi-turn berbasis session_id | Empat kasus konversi satuan dikecualikan; belum memakai stok/harga asli; sesi hanya di memori |
| Sentimen | Endpoint disediakan | Masih 503; model belum dilatih. Penilaian aspek supplier adalah prototipe terpisah, bukan model sentimen umum |
| Prediksi stok DS | Direncanakan pada Project Plan/SRS | Histori bertanggal yang memadai belum ada di paket handoff AE; status kerja DS di branch lain perlu dikonfirmasi |
| FS/produk | Arsitektur React → Express → FastAPI direncanakan | Status implementasi FE, DB, checklist, dashboard, dan deploy perlu dicek pada branch tim |

## Dokumen acuan dan aturan prioritas

1. Untuk ruang lingkup: `../../[Asah 2026] Project Plan - A26-CS130.docx` dan `../../SRS Asah Sultaf.docx`.
2. Untuk target rubrik dan pilihan teknologi: `../../Asah_2026_Tech_Stack_Master_Plan_A26-CS130.xlsx`. Ini **rencana**, bukan bukti fitur selesai.
3. Untuk tanggal kerja: `../../Timeline Capstone A26-CS130 (Sultaf) (1).xlsx`; target pengumpulan tercatat 20 Desember 2026. Tanggal pada SRS/Project Plan tidak sepenuhnya sama; gunakan tanggal timeline sebagai target kerja sampai tim menetapkan revisi.
4. Untuk perilaku API nyata: kode `ai_service/`, tes `tests/`, dan OpenAPI yang dihasilkan FastAPI. `docs/api-contract.json` adalah kontrak usulan; [API_CONTRACT.md](API_CONTRACT.md) menjelaskan titik integrasi.
5. Untuk data: `data_science/handoff/paket_ai_engineer/README.md` dan [DATA_REQUIREMENTS.md](DATA_REQUIREMENTS.md).

## Keputusan yang masih perlu tim

- Bekukan endpoint publik Express, identitas pengguna/peran, bentuk penyimpanan riwayat chat, dan aturan persetujuan tugas belanja.
- Tentukan sumber data asli, izin pakai, frekuensi pembaruan harga/stok, serta penanggung jawab validasi SOP di `knowledge_base/`.
- Sepakati aturan konversi `pcs`↔`lembar` roti pita dan `kg`↔`butir` telur; sistem saat ini meminta klarifikasi.
- Putuskan apakah prediksi stok memakai histori nyata yang cukup atau hanya simulasi berlabel, lalu tentukan gate kelayakannya.
