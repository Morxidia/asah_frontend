export type Tab =
  | 'dashboard'
  | 'koki'
  | 'pesanan'
  | 'penerimaan'
  | 'supplier'
  | 'rekomendasi'
  | 'analitik'
  | 'prakiraan'
export type Tema = 'terang' | 'gelap'

export type Toko = {
  id: number
  nama: string
  alamat?: string | null
  linkToko?: string | null
  jenis?: string
  kategori?: string
  telp?: string
  aktif?: boolean
}

export type Supplier = Toko
export type SupplierBaru = {
  nama: string
  alamat?: string | null
  linkToko?: string | null
}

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

export type BarangApi = Omit<Barang, 'toko'> & { toko?: TokoRef[] }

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
  id_toko?: number | null
  jumlah: number
  estimasi_harga_satuan?: number
  harga_dibayar?: number
}

export type FlowLineItem = {
  id_barang: number
  id_toko?: number | null
  nama_toko?: string | null
  nama_barang: string
  satuan: string
  jumlah: number
  estimasi_harga_satuan?: number
  harga_dibayar?: number
}

export type StatusPesanan = 'draft' | 'ordered' | 'completed' | 'cancelled'

export type Pesanan = {
  id: number
  id_toko: number | null
  nama_toko: string
  tanggal: string
  status: StatusPesanan
  estimasi_total?: number
  catatan: string
  items: FlowLineItem[]
}

export type PesananBaru = {
  id_toko?: number | null
  tanggal?: string
  catatan?: string
  status?: Extract<StatusPesanan, 'draft' | 'ordered'>
  items: FlowItemInput[]
}

export type BarangMasuk = {
  id: number
  id_pesanan: number | null
  id_toko?: number | null
  nama_toko?: string
  tanggal: string
  total_biaya?: number
  catatan?: string
  items: FlowLineItem[]
}

export type BarangMasukBaru = {
  id_pesanan?: number | null
  id_toko: number | null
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

export type Pesan = {
  id: number
  dari: 'user' | 'bot'
  teks: string
}