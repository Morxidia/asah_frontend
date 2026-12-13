// Keluaran tim Data Science (repo keymalz/asah_ds, outputs/integration/estimasi_permintaan_mingguan.json), disalin apa adanya.
// Isinya estimasi KEBUTUHAN BELANJA mingguan, bukan prediksi stok habis dan bukan keluaran model machine learning.
export type BarisPrakiraan = {
  id_bahan: string
  nama_bahan: string
  minggu_target: string
  estimasi_kuantitas: number | null
  satuan: string
  metode: string
  riwayat_dari: string | null
  riwayat_sampai_minggu: string | null
  status: string
}

export type Paket = {
  label_data: string
  sumber_data: string
  metode: string
  is_simulasi: boolean
  data: BarisPrakiraan[]
}

export const NAMA_METODE: Record<string, string> = {
  rata_rata_4_minggu: 'Rata-rata 4 minggu terakhir',
}

export const NAMA_STATUS: Record<string, string> = {
  OK: 'Ada estimasi',
  DATA_TIDAK_CUKUP: 'Data belum cukup',
  TIDAK_ADA_RIWAYAT: 'Belum ada riwayat',
}

export function sahPaket(x: unknown): x is Paket {
  if (!x || typeof x !== 'object') return false
  const p = x as Record<string, unknown>
  return (
    typeof p.label_data === 'string' &&
    typeof p.sumber_data === 'string' &&
    Array.isArray(p.data) &&
    p.data.every(
      r =>
        r &&
        typeof r.nama_bahan === 'string' &&
        typeof r.satuan === 'string' &&
        typeof r.status === 'string' &&
        typeof r.minggu_target === 'string' &&
        (r.estimasi_kuantitas === null || typeof r.estimasi_kuantitas === 'number')
    )
  )
}

export function teksEstimasi(r: BarisPrakiraan): string {
  if (r.status !== 'OK' || r.estimasi_kuantitas === null) {
    return `Tidak ada estimasi untuk minggu ${r.minggu_target}: ${(NAMA_STATUS[r.status] ?? r.status).toLowerCase()}.`
  }
  const angka = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(r.estimasi_kuantitas)
  const riwayat = r.riwayat_dari && r.riwayat_sampai_minggu ? ` · riwayat minggu ${r.riwayat_dari} s.d. ${r.riwayat_sampai_minggu}` : ''
  return `${angka} ${r.satuan} untuk minggu mulai ${r.minggu_target}${riwayat}`
}
