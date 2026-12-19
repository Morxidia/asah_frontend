// Keluaran tim AI Engineer: rekomendasi toko terbaik untuk tiap bahan.
export type TokoRekomendasi = {
  nama_toko: string
  /** Skor kecocokan 0 sampai 1 (makin tinggi makin direkomendasikan). */
  skor: number
  /** Harga per satuan bahan dalam rupiah, null bila belum diketahui. */
  harga_satuan: number | null
  /** Alasan singkat rekomendasi dalam bahasa manusia. */
  alasan: string
}

export type RekomendasiBahan = {
  nama_bahan: string
  satuan: string
  /** Urutan bebas; komponen mengurutkan menurut skor tertinggi. */
  rekomendasi: TokoRekomendasi[]
}

export const REKOMENDASI_AE: RekomendasiBahan[] = [
  {
    nama_bahan: 'Ayam',
    satuan: 'kg',
    rekomendasi: [
      { nama_toko: 'Nama Toko', skor: 0.86, harga_satuan: 38000, alasan: 'Alasan singkat.' },
    ],
  },
]

/** Toko diurutkan dari skor tertinggi; toko pertama adalah rekomendasi utama. */
export const urutkanToko = (r: RekomendasiBahan): TokoRekomendasi[] =>
  [...r.rekomendasi].sort((a, b) => b.skor - a.skor)

export const persen = (skor: number): string =>
  `${Math.round(Math.min(Math.max(skor, 0), 1) * 100)}%`