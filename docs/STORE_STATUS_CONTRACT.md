# Kontrak toko dan status aktif

PR ini harus dirilis bersama PR API pemisahan Toko/TokoAI/UlasanToko. `GET /api/toko` tetap berupa array, tetapi item kini memiliki `id`, `nama`, `jenis`, `telp`, `status` (boolean), `created_at`. Field alamat/linkToko dan data model berada pada endpoint server AI, tidak diminta komponen toko frontend.

Form tambah mewajibkan nama dan jenis, telepon boleh kosong, status default aktif. Edit mengirim nilai field yang sama. Daftar/detail/dashboard membaca status, bukan aktif. Daftar toko menampilkan toko nonaktif agar bisa diaktifkan Manajemen. Komponen yang membuat transaksi atau bahan hanya mendapat daftar supplier aktif. Koki tetap tidak bisa memutasi toko.

Perubahan API dan FE harus dipasangkan: FE lama mengirim alamat/linkToko dan belum mengirim jenis, sehingga create akan ditolak oleh API baru. API lama belum mengirim status/jenis; jangan memasang FE baru sendiri pada API lama.

Profil rating, kelebihan/kekurangan dan NLP/LLM hanya di server melalui `/api/ai/toko` dengan static key khusus; key tersebut tidak ditambahkan ke environment Vite atau localStorage.

Validasi lokal: build TypeScript/Vite dengan Node 26 dalam Docker lulus. Playwright pada 390x844 untuk Manajemen dan Koki menguji daftar toko dan form jenis/telepon/status tanpa pageerror; hanya Manajemen melihat tombol tambah. API lokal juga diuji untuk CRUD, status nonaktif, role serta key AI. Pengujian ini tidak mengirim Telegram.

Skema lengkap, migrasi dan backup ada di repo API pada `docs/STORE_AI_SCHEMA.md`, `DATABASE.md`, `prisma/schema.prisma` dan `prisma/migrations/20261219010000_toko_ai_relation/migration.sql`. Snapshot `schema.sql` PostgreSQL hanya referensi; migrasi dijalankan melalui Prisma setelah backup oleh pengelola database.
