import { qty, statusStok } from '../../utils/Format'

import type { Barang } from '../../types'

import './BahanDetail.css'

type Props = {
  bahan: Barang
  onKembali: () => void
}

export default function BahanDetail({ bahan: b, onKembali }: Props) {
  const status = statusStok(b.stock, b.min_stok)
  const menipis = status.tipe !== 'ok'

  return (
    <>
      <button className="ghost bd-kembali" onClick={onKembali}>
        Kembali ke stok harian
      </button>

      <div className="card">
        <div className="bd-judul">
          <div>
            <div className="bd-nama">{b.nama}</div>
            {b.jenis && <div className="bd-sub">{b.jenis}</div>}
          </div>
          <span className={`listrow-tag ${status.tipe}`}>{status.teks}</span>
        </div>

        <dl className="bd-info">
          <div>
            <dt>Tersedia</dt>
            <dd className={`bd-nilai ${status.tipe}`}>{qty(b.stock, b.satuan)}</dd>
          </div>
          <div>
            <dt>Minimum</dt>
            <dd>{qty(b.min_stok, b.satuan)}</dd>
          </div>
          {menipis && (
            <div>
              <dt>Kurang dari minimum</dt>
              <dd>{qty(Math.max(b.min_stok - b.stock, 0), b.satuan)}</dd>
            </div>
          )}
          <div>
            <dt>Satuan</dt>
            <dd>{b.satuan}</dd>
          </div>
        </dl>
      </div>

      <h2>Toko ({b.toko.length})</h2>

      <div className="card">
        {b.toko.length === 0 && (
          <div className="flow-kosong">Belum ada toko yang terhubung dengan bahan ini.</div>
        )}

        {b.toko.map(t => (
          <div className="bd-toko" key={t.id}>
            <b>{t.nama}</b>
          </div>
        ))}
      </div>
    </>
  )
}