const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

/** 4.5 -> "4,5" (gaya Indonesia) */
export const angka = (n: number): string =>
  Number.isFinite(n) ? n.toLocaleString('id-ID', { maximumFractionDigits: 2 }) : '0'

export const qty = (n: number, satuan: string): string => `${angka(n)} ${satuan}`

/** "2026-12-10" -> "10 Des 2026" */
export const tgl = (iso: string): string => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '')
  if (!m) return iso ?? ''
  return `${Number(m[3])} ${BULAN[Number(m[2]) - 1] ?? m[2]} ${m[1]}`
}

export type StatusStok = { teks: 'Aman' | 'Menipis' | 'Habis'; tipe: 'ok' | 'warn' | 'bad' }

export const statusStok = (stock: number, min: number): StatusStok =>
  stock <= 0
    ? { teks: 'Habis', tipe: 'bad' }
    : stock <= min
      ? { teks: 'Menipis', tipe: 'warn' }
      : { teks: 'Aman', tipe: 'ok' }