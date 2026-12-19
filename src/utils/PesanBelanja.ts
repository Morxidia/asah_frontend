import type { Pesanan } from '../types'
import { angka, qty, tgl } from './Format'

export type KelompokToko = {
  nama: string
  items: Pesanan['items']
  estimasi: number
}

/** Nama toko untuk judul pesanan: lebih dari satu barang -> "Multi-toko", selain itu nama tokonya. */
export function namaTokoPesanan(p: Pesanan): string {
  if (p.items.length > 1) return 'Multi-toko'
  return p.items[0]?.nama_toko || p.nama_toko
}

/** Kelompokkan barang pesanan per toko (barang tanpa toko memakai toko pesanan). */
export function kelompokPerToko(p: Pesanan): KelompokToko[] {
  const peta = new Map<string, KelompokToko>()

  for (const it of p.items) {
    const nama = it.nama_toko || p.nama_toko || 'Tanpa toko'
    const k = peta.get(nama) ?? { nama, items: [], estimasi: 0 }

    k.items.push(it)
    k.estimasi += it.jumlah * (it.estimasi_harga_satuan ?? 0)
    peta.set(nama, k)
  }

  return [...peta.values()]
}

/** Pesan belanja untuk Logistik, siap dikirim lewat WhatsApp / Telegram. */
export function pesanBelanja(p: Pesanan): string {
  const kelompok = kelompokPerToko(p)
  const total = kelompok.reduce((sum, k) => sum + k.estimasi, 0)

  return [
    `Pesanan belanja #${p.id}`,
    `Tanggal: ${tgl(p.tanggal)}`,
    '',
    ...kelompok.flatMap(k => [
      `*${k.nama}*`,
      ...k.items.map(i => `- ${i.nama_barang}: ${qty(i.jumlah, i.satuan)}`),
      '',
    ]),
    ...(total > 0 ? [`Estimasi total: Rp ${angka(total)}`] : []),
    ...(p.catatan ? [`Catatan: ${p.catatan}`] : []),
    '',
    'Setelah barang terbeli, buka menu Pesanan lalu tekan "Penerimaan pesanan" untuk mengisi jumlah dan harga sebenarnya.',
  ]
    .join('\n')
    .trim()
}