import type { Supplier, Bahan, Pengiriman, CekItem } from '../types'

export const daftarSupplier: Supplier[] = [
  { nama: 'CV Tani Makmur', kategori: 'Sayur & buah', telp: '0812-3456-7801', aktif: true },
  { nama: 'UD Segar Laut', kategori: 'Ikan & seafood', telp: '0813-2233-4410', aktif: true },
  { nama: 'PT Daging Prima', kategori: 'Daging & unggas', telp: '0821-9876-5522', aktif: true },
  { nama: 'Toko Bumbu Nusantara', kategori: 'Bumbu & rempah', telp: '0857-1122-3344', aktif: true },
  { nama: 'Dairy Fresh', kategori: 'Susu & telur', telp: '0877-4455-6677', aktif: false },
]

export const daftarBahan: Bahan[] = [
  { nama: 'Ayam fillet', supplier: 'PT Daging Prima', stok: 4, min: 10, satuan: 'kg' },
  { nama: 'Udang segar', supplier: 'UD Segar Laut', stok: 12, min: 8, satuan: 'kg' },
  { nama: 'Tomat', supplier: 'CV Tani Makmur', stok: 3, min: 6, satuan: 'kg' },
  { nama: 'Kunyit', supplier: 'Toko Bumbu Nusantara', stok: 9, min: 4, satuan: 'kg' },
  { nama: 'Telur', supplier: 'Dairy Fresh', stok: 20, min: 30, satuan: 'butir' },
]

export const daftarKirim: Pengiriman[] = [
  { supplier: 'CV Tani Makmur', kategori: 'Sayur & buah', jam: '07:00' },
  { supplier: 'UD Segar Laut', kategori: 'Ikan & seafood', jam: '08:30' },
  { supplier: 'PT Daging Prima', kategori: 'Daging & unggas', jam: '10:00' },
]

export const cekAwal: CekItem[] = [
  { teks: 'Cek suhu daging & seafood saat datang', selesai: false },
  { teks: 'Cocokkan jumlah barang dengan surat jalan', selesai: true },
  { teks: 'Periksa kesegaran sayur & buah', selesai: false },
  { teks: 'Cek tanggal kedaluwarsa', selesai: false },
  { teks: 'Simpan di chiller / freezer sesuai jenis', selesai: false },
]