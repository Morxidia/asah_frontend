export type Tab = 'dashboard' | 'koki' | 'checklist' | 'supplier'
export type Supplier = { nama: string; kategori: string; telp: string; aktif: boolean }
export type Bahan = { nama: string; supplier: string; stok: number; min: number; satuan: string }
export type Pengiriman = { supplier: string; kategori: string; jam: string }
export type CekItem = { teks: string; selesai: boolean }