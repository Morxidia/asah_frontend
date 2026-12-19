import type { BarangMasuk, FlowLineItem } from '../types'
import { angka, qty, tgl } from './Format'

export type KelompokPenerimaan = {
  nama: string
  items: FlowLineItem[]
  subtotal: number
}

const subtotalItem = (i: FlowLineItem) => i.jumlah * (i.harga_dibayar ?? 0)

/** Barang dikelompokkan per toko. Toko tiap barang diutamakan, lalu toko header. */
export function kelompokPenerimaan(m: BarangMasuk): KelompokPenerimaan[] {
  const peta = new Map<string, KelompokPenerimaan>()

  for (const it of m.items) {
    const nama = it.nama_toko || m.nama_toko || 'Tanpa toko'
    const k = peta.get(nama) ?? { nama, items: [], subtotal: 0 }

    k.items.push(it)
    k.subtotal += subtotalItem(it)
    peta.set(nama, k)
  }

  return [...peta.values()]
}

/** Nama toko untuk judul: lebih dari satu barang -> "Multi-toko", selain itu nama tokonya. */
export function namaTokoPenerimaan(m: BarangMasuk): string {
  if (m.items.length > 1) return 'Multi-toko'
  const kelompok = kelompokPenerimaan(m)
  return kelompok[0]?.nama ?? m.nama_toko ?? 'Tanpa toko'
}

/** Total biaya: pakai total_biaya dari server, jika kosong dihitung dari barang. */
export function totalPenerimaan(m: BarangMasuk): number {
  return m.total_biaya ?? m.items.reduce((sum, i) => sum + subtotalItem(i), 0)
}

/** Apakah penerimaan ini mengandung barang dari toko tertentu. */
export function dariToko(m: BarangMasuk, idToko: number): boolean {
  return m.id_toko === idToko || m.items.some(i => i.id_toko === idToko)
}

/** Ringkasan barang satu baris untuk daftar. */
export const ringkasBarang = (m: BarangMasuk): string =>
  m.items.map(i => `${i.nama_barang} ${qty(i.jumlah, i.satuan)}`).join(', ')

/** Baris keterangan di daftar riwayat: tanggal, asal pesanan, dan barang. */
export const subPenerimaan = (m: BarangMasuk): string =>
  [
    tgl(m.tanggal),
    ...(m.id_pesanan != null ? [`Dari pesanan #${m.id_pesanan}`] : []),
    ringkasBarang(m),
  ].join(' · ')

/** Pesan ringkasan penerimaan untuk WhatsApp / Telegram. */
export function pesanPenerimaan(m: BarangMasuk): string {
  const total = totalPenerimaan(m)

  return [
    `Penerimaan barang #${m.id}${m.id_pesanan != null ? ` (dari pesanan #${m.id_pesanan})` : ''}`,
    `Tanggal: ${tgl(m.tanggal)}`,
    '',
    ...kelompokPenerimaan(m).flatMap(k => [
      `*${k.nama}*`,
      ...k.items.map(i => {
        const harga = i.harga_dibayar
          ? ` @ Rp ${angka(i.harga_dibayar)}/${i.satuan}`
          : ''
        return `- ${i.nama_barang}: ${qty(i.jumlah, i.satuan)}${harga}`
      }),
      ...(k.subtotal > 0 ? [`Subtotal: Rp ${angka(k.subtotal)}`] : []),
      '',
    ]),
    ...(total > 0 ? [`Total: Rp ${angka(total)}`] : []),
    ...(m.catatan ? [`Catatan: ${m.catatan}`] : []),
  ]
    .join('\n')
    .trim()
}