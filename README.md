# Gudang Resto Timur Tengah

Sistem manajemen gudang restoran: Next.js (TypeScript) + PostgreSQL + Prisma, notifikasi lewat Telegram Bot (gratis).

## Status pengujian
- Sudah diperiksa: skema Prisma valid dan di-generate, seluruh kode lolos type-check (`tsc`) dan kompilasi `next build`.
- BELUM diuji: jalannya logika terhadap database PostgreSQL sungguhan, pengiriman Telegram, dan tampilan di HP.
  Coba alur lengkap sekali sebelum dipakai (lihat "Uji cepat" di bawah).

## Menjalankan
1. Siapkan database PostgreSQL (gratis: Neon atau Supabase).
2. `cp .env.example .env`, lalu isi `DATABASE_URL`, `SESSION_SECRET` (acak, min 32 karakter), `CRON_SECRET`, dan Telegram.
3. `npm install`
4. `npm run db:migrate`   (membuat tabel)
5. `npm run db:seed`      (data contoh; PIN demo Budi 1111, Sari 2222, Bos 0000. Ganti lewat menu Ganti PIN atau Pengguna)
6. `npm run dev`, buka http://localhost:3000

Produksi di Vercel: sambungkan repo, isi variabel `.env` di dashboard, jalankan `npm run db:deploy` sekali.
`vercel.json` sudah memuat cron harian 07:00 WIB (00:00 UTC).

## Telegram (gratis)
1. Buka @BotFather di Telegram, kirim /newbot, simpan token ke TELEGRAM_BOT_TOKEN.
2. Buat grup, masukkan bot dan bos. Pembeli cukup membuka bot dan menekan Start.
3. Kirim satu pesan, lalu buka https://api.telegram.org/bot<TOKEN>/getUpdates dan salin "chat":{"id":...}.
4. Isi TELEGRAM_CHAT_ID (grup bos) dan TELEGRAM_CHAT_PEMBELI (chat pembeli).

## Uji cepat (disarankan)
1. Login Bos, buka Kelola Data, tambah barang, lalu Terima Barang untuk stok awal.
2. Login Budi: Ambil Barang, lalu Tutup Shift dengan mengisi sisa.
3. Cek di Beranda: sisa muncul dengan stiker, tombol Rantai menampilkan asalnya.
4. Panggil cron: `curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/harian`
5. Belanja: atur jumlah lalu kirim; cek pesan masuk di Telegram.

## Fitur
- Login PIN (pilih nama, 4 angka), 5 salah = dikunci 5 menit (tersimpan di database), ganti PIN sendiri, bos mengelola pengguna
- Ambil barang: sisa dulu (tertua), lalu batch FEFO. Tutup shift: sisa kembali ke rak dengan ID dan stiker baru, tanggal asal diwariskan
- Barang segar: sisa maks 3 hari (atau sampai expired batch). Lewat batas = TERLAMBAT, hanya bos yang memutuskan waste atau perpanjang (alasan wajib, dicek di server)
- Terima barang (batch + expired), opname (stok disesuaikan, selisih dicatat, barang rawan ditandai bila selisih >5%)
- Beranda bos: ringkasan, grafik pemakaian, sisa dan rantainya, hampir expired, rawan opname, notifikasi
- Riwayat dengan filter tanggal, Belanja per toko lalu kirim ke pembeli via Telegram, Kelola barang dan toko
- Cron harian: sisa terlambat, expired H-7/3/1/0, stok menipis, shift belum ditutup, semuanya lewat Telegram tanpa kirim ganda
- PWA: buka lewat HTTPS di HP/tablet, pilih "Tambahkan ke layar utama"
- Semua waktu memakai WIB. Perubahan stok berjalan dalam satu transaksi Serializable

## Struktur
- `prisma/schema.prisma` skema (15 tabel), `prisma/seed.ts` data contoh
- `src/lib/stok.ts` logika inti, `src/lib/auth.ts` sesi dan role (dicek di server)
- `src/app/api/*` endpoint, `src/components/*` tampilan, `src/app/globals.css` gaya

## Endpoint
| Endpoint | Fungsi | Akses |
|---|---|---|
| GET/POST/DELETE /api/auth/pin | daftar nama / login / keluar | publik |
| GET /api/me, POST /api/me/pin | pengguna aktif / ganti PIN sendiri | login |
| GET /api/bahan | barang, stok, toko, sisa prioritas | login |
| POST, PUT/DELETE /api/bahan(/:id) | tambah, ubah, hapus barang | bos |
| GET/POST/PUT/DELETE /api/toko(/:id) | daftar (login) dan kelola toko (bos) | campur |
| POST /api/pengambilan | ambil barang | login |
| GET/POST /api/pengambilan/tutup | daftar OPEN / tutup shift | login |
| POST /api/restock | terima barang | login |
| GET /api/sisa, GET /api/sisa/:id/rantai | sisa aktif / rantai asal | bos / login |
| POST /api/sisa/:id/keputusan | waste atau perpanjang + alasan | bos |
| GET /api/riwayat?dari=&sampai= | ringkasan dan riwayat | bos |
| GET/POST /api/opname | riwayat / catat opname | bos |
| GET/POST /api/belanja | saran / simpan dan kirim Telegram | bos |
| GET /api/dashboard | data Beranda | bos |
| GET/POST /api/users, PUT /api/users/:id | kelola pengguna | bos |
| GET /api/cron/harian | pengecekan harian (Bearer CRON_SECRET) | penjadwal |

## Catatan
- Tipe angka memakai Decimal. `stokTotal` adalah cache dari batch + sisa; opname menyamakannya dengan hitungan fisik.
- Pengguna tidak dihapus, hanya dinonaktifkan. Barang atau toko yang punya riwayat tidak bisa dihapus.
- Belum ada: QR code, resep dan pengurangan otomatis dari penjualan, ikon PWA maskable, tes otomatis.
