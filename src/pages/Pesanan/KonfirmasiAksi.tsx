import type { ReactNode } from 'react'

import '../Koki/Koki.css'
import './KonfirmasiAksi.css'

type Props = {
  judul: string
  children: ReactNode
  labelKonfirmasi: string
  /** Tombol konfirmasi berwarna merah untuk aksi yang tidak bisa dibatalkan. */
  bahaya?: boolean
  busy: boolean
  /** Menonaktifkan hanya tombol konfirmasi (Batal tetap aktif). */
  konfirmasiNonaktif?: boolean
  error?: string
  onKonfirmasi: () => void
  onBatal: () => void
}

/**
 * Halaman konfirmasi di dalam aplikasi (bukan popup/dialog browser).
 * Tampil menggantikan daftar pesanan, sama seperti PesananDetail.
 */
export default function KonfirmasiAksi({
  judul,
  children,
  labelKonfirmasi,
  bahaya = false,
  busy,
  konfirmasiNonaktif = false,
  error,
  onKonfirmasi,
  onBatal,
}: Props) {
  return (
    <>
      <button type="button" className="ghost" style={{ marginBottom: 10 }} onClick={onBatal} disabled={busy}>
        Kembali ke daftar pesanan
      </button>

      <div className="card ka-window">
        <h3>{judul}</h3>
        {children}

        {error && <div className="flow-error">{error}</div>}

        <div className="ka-aksi">
          <button type="button" className="ghost" onClick={onBatal} disabled={busy}>
            Batal
          </button>
          <button type="button" className={bahaya ? 'ka-bahaya' : undefined} onClick={onKonfirmasi} disabled={busy || konfirmasiNonaktif}>
            {busy ? 'Memproses…' : labelKonfirmasi}
          </button>
        </div>
      </div>
    </>
  )
}