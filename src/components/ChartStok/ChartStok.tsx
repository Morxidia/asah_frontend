import type { Barang } from '../../types'
import './ChartStok.css'

type Props = { data: Barang[] }

export default function ChartStok({ data }: Props) {
  return (
    <div>
      <p className="cs-ket">Stok dibanding batas minimum. Batang penuh berarti aman.</p>
      {data.map(b => {
        const persen = Math.min(Math.round((b.stock / b.min_stok) * 100), 100)
        const menipis = b.stock < b.min_stok
        return (
          <div className="cs-baris" key={b.id}>
            <span className="cs-nama">{b.nama}</span>
            <div
              className="cs-track"
              role="progressbar"
              aria-valuenow={persen}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Stok ${b.nama}`}
            >
              <div className={`cs-isi${menipis ? ' bad' : ''}`} style={{ width: `${persen}%` }} />
            </div>
            <span className="cs-nilai">{b.stock}/{b.min_stok} {b.satuan}</span>
          </div>
        )
      })}
    </div>
  )
}
