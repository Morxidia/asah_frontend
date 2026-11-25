import type { Bahan } from '../../types'
import './ChartStok.css'

type Props = { data: Bahan[] }

export default function ChartStok({ data }: Props) {
  return (
    <div>
      <p className="cs-ket">Stok dibanding batas minimum. Batang penuh berarti aman.</p>
      {data.map(b => {
        const persen = Math.min(Math.round((b.stok / b.min) * 100), 100)
        const menipis = b.stok < b.min
        return (
          <div className="cs-baris" key={b.nama}>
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
            <span className="cs-nilai">{b.stok}/{b.min} {b.satuan}</span>
          </div>
        )
      })}
    </div>
  )
}