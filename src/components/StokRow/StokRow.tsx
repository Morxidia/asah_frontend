import type { ReactNode } from 'react'
import type { StatusStok } from '../../utils/Format'
import './StokRow.css'

type Props = {
  nama: string
  toko?: string
  tersedia: string
  minimum: string
  status: StatusStok
  /** Bila diisi, baris bisa diklik untuk membuka detail bahan. */
  onBuka?: () => void
  children?: ReactNode
}

export default function StokRow({ nama, toko, tersedia, minimum, status, onBuka, children }: Props) {
  const isi = (
    <>
      <b>{nama}</b>
      {toko && <small>{toko}</small>}
    </>
  )

  return (
    <div className={`stokrow${onBuka ? ' klik' : ''}`} onClick={onBuka}>
      {onBuka ? (
        <button type="button" className="sr-nama sr-buka" aria-label={`Lihat detail ${nama}`}>
          {isi}
        </button>
      ) : (
        <div className="sr-nama">{isi}</div>
      )}
      <span className={`listrow-tag sr-status ${status.tipe}`}>{status.teks}</span>
      <div className="sr-tersedia">
        <span className="sr-label">Tersedia </span>
        <b className={`stokrow-nilai ${status.tipe}`}>{tersedia}</b>
      </div>
      <div className="sr-min">
        <span className="sr-label">Minimum </span>
        {minimum}
      </div>
      <div className="sr-aksi" onClick={e => e.stopPropagation()}>{children}</div>
    </div>
  )
}