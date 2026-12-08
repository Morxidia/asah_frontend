# AGENTS.md — Sistem Distribusi & Stok Dapur Restoran

## 1. Project Overview
Aplikasi manajemen stok gudang dan dapur restoran menggunakan SQLite untuk mempermudah belanja owner, pencatatan harga per toko, pemesanan bahan baku, serta rekonsiliasi pemakaian bahan harian di dapur.
- **Core Goal:** Auto-generate pesanan dari stok menipis (`stock <= min_stok`), perbarui harga toko otomatis saat barang masuk, dan hitung pemakaian aktual dapur harian (`jumlah`) dari stok bawaan kemarin, pengambilan gudang, dan sisa akhir hari.
- **Out of Scope (v1):** Pelacakan tanggal kedaluwarsa (expired), batch/lot tracking, pencatatan waste/spoilage terpisah, multi-cabang.

## 2. Architecture & Modularity Rules (Antigravity + Ponytail Hygiene)
- **Keep files small (< 250 lines):** Pisahkan layer query database, transaksi bisnis, dan komponen UI ke dalam modul yang fokus.
- **Database Transactions Required:** Setiap mutasi multi-tabel (menyelesaikan `pesanan` menjadi `barang_masuk`, mencatat `diambil_gudang`, atau menutup laporan `barang_digunakan`) WAJIB dijalankan dalam satu transaksi database atomik (`BEGIN IMMEDIATE ... COMMIT`).
- **Strict Table Naming:** Gunakan nama tabel persis seperti di Section 3 (`toko`, `barang`, `barang_dan_toko`, `pesanan`, `list_barang_pesanan`, `barang_masuk`, `list_barang_masuk`, `barang_digunakan`, `list_barang_digunakan`, `checklist_items`). Jangan mengubah atau menambah tabel tanpa memperbarui `PLAN.md`.
- **SQLite Pragmas:** Pastikan `PRAGMA foreign_keys = ON;` aktif di setiap koneksi database.
- **Workflow Protocol:** Baca `PLAN.md` sebelum mulai bekerja, centang task yang selesai, dan jaga perubahan tetap minimal.

## 3. Database Schema (SQLite)
1. `toko`:
   - `id` (PK), `nama` (TEXT UNIQUE), `jenis` (TEXT), `telp` (TEXT), `aktif` (INTEGER: 0/1), `created_at` (TEXT)
2. `barang`:
   - `id` (PK), `nama` (TEXT UNIQUE), `jenis` (TEXT), `stock` (REAL >= 0), `min_stok` (REAL >= 0), `satuan` (TEXT, default `'kg'`), `updated_at` (TEXT)
3. `barang_dan_toko` (PK: `id_barang, id_toko`):
   - `id_barang` (FK -> `barang.id`), `id_toko` (FK -> `toko.id`), `harga_satuan` (REAL), `is_preferred` (INTEGER: 0/1), `updated_at` (TEXT)
4. `pesanan`:
   - `id` (PK), `id_toko` (FK -> `toko.id`, NULLABLE), `tanggal` (TEXT), `status` (TEXT: `'draft'`, `'ordered'`, `'completed'`, `'cancelled'`), `estimasi_total` (REAL), `catatan` (TEXT), `created_at` (TEXT)
5. `list_barang_pesanan` (PK: `id_pesanan, id_barang`):
   - `id_pesanan` (FK -> `pesanan.id`), `id_barang` (FK -> `barang.id`), `id_toko` (FK -> `toko.id`, NULLABLE), `jumlah` (REAL > 0), `estimasi_harga_satuan` (REAL), `is_checked` (INTEGER: 0/1)
6. `barang_masuk`:
   - `id` (PK), `id_pesanan` (FK -> `pesanan.id`, NULLABLE), `id_toko` (FK -> `toko.id`, NULLABLE), `tanggal` (TEXT), `total_biaya` (REAL), `catatan` (TEXT), `created_at` (TEXT)
7. `list_barang_masuk` (PK: `id_barang_masuk, id_barang`):
   - `id_barang_masuk` (FK -> `barang_masuk.id`), `id_barang` (FK -> `barang.id`), `id_toko` (FK -> `toko.id`, NULLABLE), `jumlah` (REAL > 0), `harga_dibayar` (REAL)
8. `barang_digunakan`:
   - `id` (PK), `tanggal` (TEXT UNIQUE), `status` (TEXT: `'open'`, `'closed'`), `catatan` (TEXT), `created_at` (TEXT)
9. `list_barang_digunakan` (PK: `id_barang_digunakan, id_barang`):
   - `id_barang_digunakan` (FK -> `barang_digunakan.id`), `id_barang` (FK -> `barang.id`), `carryover_kemarin` (REAL), `diambil_gudang` (REAL), `sisa_akhir_hari` (REAL), `jumlah` (REAL — pemakaian aktual)
10. `checklist_items`:
   - `id` (PK), `teks` (TEXT UNIQUE), `selesai` (INTEGER: 0/1), `created_at` (TEXT)

## 4. Core Business Logic Invariants
1. **Low-Stock Auto-Order:** Ambil semua `barang` dengan `stock <= min_stok`. Isi `list_barang_pesanan` menggunakan baris `barang_dan_toko` di mana `is_preferred = 1` (ambil `id_toko` dan `harga_satuan` sebagai `estimasi_harga_satuan`).
2. **Penyelesaian Pesanan -> Barang Masuk (Atomic Transaction):**
   - Ubah `pesanan.status = 'completed'`.
   - Buat header `barang_masuk` (tautkan `id_pesanan`, hitung `total_biaya`) dan item di `list_barang_masuk` berdasarkan kuantitas dan `harga_dibayar` aktual.
   - Tambah stok gudang: `barang.stock += jumlah` dan perbarui `barang.updated_at`.
   - Upsert harga terbaru ke `barang_dan_toko`: set `harga_satuan = harga_dibayar` dan `updated_at = datetime('now')` untuk pasangan `(id_barang, id_toko)`.
3. **Pengambilan Bahan Dapur Harian (`status = 'open'`):**
   - Saat membuka sesi `barang_digunakan` hari ini, isi `carryover_kemarin` dari `sisa_akhir_hari` log hari sebelumnya (`0` jika belum ada).
   - Saat mencatat `diambil_gudang`, langsung kurangi `barang.stock -= diambil_gudang` (tolak transaksi jika `barang.stock < diambil_gudang`).
4. **Penutupan Dapur Harian (`status = 'closed'`):**
   - Saat mengisi `sisa_akhir_hari`, hitung pemakaian aktual: `jumlah = (carryover_kemarin + diambil_gudang) - sisa_akhir_hari` (validasi `jumlah >= 0`), lalu kunci status `barang_digunakan.status = 'closed'`.

## 5. Website Routes & Views
- `/` — Dashboard (alert stok menipis `stock <= min_stok`, status dapur hari ini, pesanan aktif, checklist penerimaan)
- `/barang` — Master katalog bahan + perbandingan harga per toko & toggle `is_preferred`
- `/toko` — Direktori toko/supplier
- `/pesanan` & `/pesanan/baru` — Daftar pesanan + tombol "Buat Pesanan dari Stok Menipis"
- `/pesanan/[id]/belanja` — Checklist belanja mobile-first (dikelompokkan per toko, input harga/jumlah aktual, tombol "Selesai & Masuk Stok")
- `/barang-masuk` — Riwayat restock & audit perubahan harga
- `/dapur/hari-ini` & `/dapur/riwayat` — Input `diambil_gudang`, `sisa_akhir_hari`, kalkulasi `jumlah` aktual, serta riwayat harian