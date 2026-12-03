export type Tab = 'dashboard' | 'koki' | 'checklist' | 'supplier'
export type Tema = 'terang' | 'gelap'

export type Toko = {
  id: number
  nama: string
  jenis: string
  kategori: string
  telp: string
  aktif: boolean
}

export type Supplier = Toko
export type SupplierBaru = Omit<Toko, 'id' | 'jenis'>

export type TokoRef = {
  id: number
  nama: string
}

export type Barang = {
  id: number
  nama: string
  jenis: string
  stock: number
  min_stok: number
  satuan: string
  toko: TokoRef[]
}

export type BarangBaru = {
  nama: string
  jenis: string
  stock: number
  min_stok: number
  satuan: string
  toko_ids: number[]
}

export type FlowItemInput = {
  id_barang: number
  jumlah: number
}

export type FlowLineItem = {
  id_barang: number
  nama_barang: string
  satuan: string
  jumlah: number
}

export type Pesanan = {
  id: number
  id_toko: number
  nama_toko: string
  tanggal: string
  status: 'Menunggu' | 'Selesai'
  catatan: string
  items: FlowLineItem[]
}

export type PesananBaru = {
  id_toko: number
  tanggal?: string
  catatan?: string
  items: FlowItemInput[]
}

export type BarangMasuk = {
  id: number
  id_pesanan: number | null
  id_toko: number
  nama_toko: string
  tanggal: string
  catatan: string
  items: FlowLineItem[]
}

export type BarangMasukBaru = {
  id_pesanan?: number | null
  id_toko: number
  tanggal?: string
  catatan?: string
  items: FlowItemInput[]
}

export type BarangDigunakan = {
  id: number
  id_pesanan: number | null
  tanggal: string
  catatan: string
  items: FlowLineItem[]
}

export type BarangDigunakanBaru = {
  id_pesanan?: number | null
  tanggal?: string
  catatan?: string
  items: FlowItemInput[]
}

export type CekItem = {
  id: number
  teks: string
  selesai: boolean
}

export type Pesan = {
  id: number
  dari: 'user' | 'bot'
  teks: string
}
