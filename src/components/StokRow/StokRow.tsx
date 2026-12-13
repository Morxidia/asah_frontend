import type { ReactNode } from 'react'
import type { StatusStok } from '../../utils/Format'
import './StokRow.css'

type Props = {
  nama: string
  toko: string
  tersedia: string
  minimum: string
  status: StatusStok
  children?: ReactNode
}

export default function StokRow({ nama, toko, tersedia, minimum, status, children }: Props) {
  return (
    <div className="stokrow">
      <div className="sr-nama">
        <b>{nama}</b>
        <small>{toko}</small>
      </div>
      <span className={`listrow-tag sr-status ${status.tipe}`}>{status.teks}</span>
      <div className="sr-tersedia">
        <span className="sr-label">Tersedia </span>
        <b className={`stokrow-nilai ${status.tipe}`}>{tersedia}</b>
      </div>
      <div className="sr-min">
        <span className="sr-label">Minimum </span>
        {minimum}
      </div>
      <div className="sr-aksi">{children}</div>
    </div>
  )
}