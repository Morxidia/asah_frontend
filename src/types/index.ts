export type Tab = 'dashboard' | 'koki' | 'checklist' | 'supplier'
export type Tema = 'sistem' | 'terang' | 'gelap'
export type Supplier = { id: number; nama: string; kategori: string; telp: string; aktif: boolean }
export type SupplierBaru = Omit<Supplier, 'id'>
export type Bahan = { nama: string; supplier: string; stok: number; min: number; satuan: string }
export type Pengiriman = { supplier: string; kategori: string; jam: string }
export type Riwayat = { supplier: string; tanggal: string; status: 'Diterima' | 'Terlambat' }
export type CekItem = { teks: string; selesai: boolean }