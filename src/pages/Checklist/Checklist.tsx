import type { CekItem } from '../../types'
import './Checklist.css'

type Props = { cek: CekItem[]; onToggle: (i: number) => void }

export default function Checklist({ cek, onToggle }: Props) {
  const selesai = cek.filter(c => c.selesai).length
  const persen = Math.round((selesai / cek.length) * 100)

  return (
    <>
      <div className="card">
        <b>{selesai} dari {cek.length} selesai</b>
        <div className="cek-bar">
          <i style={{ width: `${persen}%` }} />
        </div>
      </div>

      <h2>Checklist penerimaan barang</h2>

      <div className="card">
        {cek.map((c, i) => (
          <div className="cek-item" key={c.teks}>
            <button
              className={`cek-box ${c.selesai ? 'on' : ''}`}
              onClick={() => onToggle(i)}
              aria-label="Tandai selesai"
            >
              {c.selesai ? '✓' : ''}
            </button>
            <div className={c.selesai ? 'cek-done' : ''}>{c.teks}</div>
          </div>
        ))}
      </div>
    </>
  )
}