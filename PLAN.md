# PLAN.md — Implementation Roadmap

## Sinkronisasi lokal Toko / AI — 18 Desember 2026

- [x] Basis FE `origin/main` d5b7b79; pertahankan perubahan analitik mobile dan penerimaan tim.
- [x] Kontrak toko menjadi `id, nama, jenis, telp, status, created_at`; status boolean menggantikan aktif.
- [x] Form tambah/edit memakai jenis, telepon, dan status. Daftar/detail/dashboard membaca status baru.
- [x] Supplier nonaktif dapat dilihat Manajemen, tetapi pemilih transaksi/bahan hanya menerima toko aktif.
- [x] Database PostgreSQL API memakai relasi Toko 1—0..1 TokoAI 1—N UlasanToko. Endpoint FE tidak menyertakan profil AI; static key AI hanya untuk server.
- [x] Build dengan Node 26 di Docker dan browser mobile 390x844 untuk Manajemen/Koki lulus tanpa exception.
- [ ] Review PR API dan FE bersama sebelum merilis kontrak baru. Belum push/deploy.

## Phase 1: Project Setup & Database Schema
- [x] Initialize web app project structure and database connection
- [x] Create schema migration fixing PK/FKs, data types, and `end_of_day_leftover` from `AGENTS.md`
- [x] Create seed script with sample stores, ingredients, and initial store prices

## Phase 2: Master Data (`/ingredients` & `/stores`)
- [ ] Build Store CRUD (`/stores`)
- [ ] Build Ingredient CRUD (`/ingredients`) with `stock` and `alert_threshold`
- [ ] Build per-ingredient Store Price manager (`ingredients_prices` + `is_preferred` toggle)

## Phase 3: Owner Ordering & Stock-In Flow (`/orders` & `/stock-in`)
- [ ] Build Order list (`/orders`) and Order creator (`/orders/new`) with "Auto-fill Low Stock" action
- [ ] Build Mobile Shopping Checklist (`/orders/[id]/shop`) grouped by store
- [ ] Implement atomic `completeOrderAndStockIn()` transaction (updates `order`, creates `stock_in`, increments `ingredients.stock`, updates `ingredients_prices.unit_price`)
- [ ] Build Stock-In history view (`/stock-in`)

## Phase 4: Daily Kitchen Reconciliation (`/kitchen/today` & `/kitchen/history`)
- [ ] Implement `openDailyKitchen()` pre-filling `carryover_from_yesterday` from prior day's leftover
- [ ] Build intake form deducting `warehouse_taken` from `ingredients.stock`
- [ ] Implement `closeDailyKitchen()` computing `actual_used` from `end_of_day_leftover`
- [ ] Build `/kitchen/history` filterable log view

## Phase 5: Dashboard (`/`) & Polish
- [ ] Wire Dashboard low-stock alert list, active order card, and today's kitchen status
- [ ] Verify all atomic transactions, negative-stock guards, and mobile responsiveness

## Widget Chat Pengadaan

- [x] Buat kolom pesan yang bertambah tinggi saat teks membungkus. Enter mengirim, Shift+Enter pindah baris.
- [x] Hubungkan keranjang per percakapan, hapus item, serta pratinjau dan konfirmasi Telegram untuk Koki dan Manajemen.
- [x] Uji build, lint, dan 11 skenario browser lokal dengan API tiruan, termasuk API lama tanpa endpoint keranjang.
- [ ] Uji di staging bersama API yang sudah menerapkan migrasi `20261213160000_chat_cart`, AE yang mendukung `cart_enabled`, dan grup Telegram khusus pengujian.

## Hasil model untuk Manajemen

- [x] Tampilkan prediksi stok 7 hari dari gateway backend, dengan stok aktual dan proyeksi simulasi disajikan terpisah.
- [x] Pertahankan estimasi belanja mingguan DS di tab tersendiri.
- [x] Port endpoint ke router Express/Joi tim dan uji akses Manajemen, penolakan Koki, serta tampilan di Docker lokal.
- [x] Pisahkan stok aktual dan demo prediksi yang dapat dipilih di halaman.
- [ ] Ulangi pengujian di staging setelah PR integrasi direview.

## Integrasi lokal setelah audit VPS — 15 Desember 2026

- [x] Siapkan checkout terpisah dari main `fee232a` dan pindahkan perubahan keranjang, prediksi, serta penanganan layar kosong lokal.
- [x] Bedakan tombol Koki “Ajukan ke Manajemen” dari pratinjau Telegram Manajemen.
- [x] Uji browser nyata ke Docker Express/Joi: draft 17 bahan → keranjang → pengajuan Koki → ACC Manajemen → pratinjau Telegram; tanpa pengiriman.
- [x] Uji textarea pada layar 390 px dan pastikan tidak ada exception browser.
- [x] UAT lanjutan memakai login password Koki/Manajemen: satu pengajuan dikonfirmasi terkirim ke SultafGrup, replay kode ditolak, pengajuan kedua ditolak, snapshot tidak berubah ketika keranjang diedit, dan stok tetap sama (13 pemeriksaan lulus).
- [ ] Review draft PR dan rilis bersama tim FS. Pengguna menyetujui commit/push branch untuk draft PR; belum ada merge atau deploy.
