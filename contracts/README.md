# Kontrak API Gen AI Sultaf

Spesifikasi yang menjadi acuan implementasi: [genai-openapi.yaml](genai-openapi.yaml).
Pemilik layanan adalah Okta (Gen AI); konsumennya backend Express. Base URL
layanan disimpan di `GENAI_SERVICE_URL`. Express mengirim `X-Service-Token` dari
environment; token tidak dikirim oleh browser dan tidak ditulis di repo.

## Alur integrasi

1. Koki mengetik kebutuhan di web. Frontend mengirim pesan ke backend Express
   melalui endpoint publik yang disepakati tim Full-Stack.
2. Express memverifikasi login dan peran, mengambil katalog aktif dari database,
   lalu memanggil `POST /chat` pada layanan Gen AI.
3. Gen AI mengembalikan `draft_items` dengan ID bahan katalog. Bahan yang tidak
   cocok dikembalikan di `unmatched_mentions`, bukan dibuat sebagai ID baru.
4. Frontend menampilkan draft yang bisa diedit. Koki memeriksa bahan, jumlah,
   satuan, dan urgensi sebelum menekan tombol kirim. Hanya endpoint permintaan
   belanja milik Express yang menyimpan data.
5. Jika Gen AI gagal, timeout, atau hasilnya ambigu, frontend tetap menawarkan
   form manual dari katalog. Express menerapkan timeout paling lama 15 detik.

`POST /predict` khusus klasifikasi empat intent Gen AI (FR-14), bukan prediksi
stok dari model Data Science. Endpoint ini berprioritas *Should* dan tidak
menghalangi alur utama FR-08.

## Keputusan yang perlu disepakati saat integrasi

- Nama endpoint publik Express belum ditentukan dalam repo. Tim Full-Stack perlu
  menetapkannya tanpa mengekspos `X-Service-Token` ke frontend.
- ID dan satuan katalog harus menggunakan nilai yang sama dengan database.
  `catalog_item_id` dan `unit` di respons wajib divalidasi lagi oleh Express.
- `quantity: null`, `unmatched_mentions` yang tidak kosong, atau `outcome:
  needs_clarification` tidak boleh langsung dijadikan permintaan belanja.
- `outcome: out_of_scope` harus menghasilkan `draft_items: []`. Jawaban RAG
  atau pertanyaan katalog memakai `source_catalog_item_ids` sebagai jejak
  sumber; implementasi RAG adalah prioritas *Should*.

Contoh request dan respons tersedia di spesifikasi OpenAPI. Saat layanan
FastAPI dibuat, `/docs` dapat menampilkan kontrak operasionalnya; hasilnya
perlu dicocokkan dengan berkas ini.
