import StatCard from '../../components/StatCard/StatCard'
import ListRow from '../../components/ListRow/ListRow'
import ChartStok from '../../components/ChartStok/ChartStok'
import { daftarKirim } from '../../data/dummy'
import type { Bahan, CekItem, Supplier } from '../../types'
import './Dashboard.css'

type Props = { supplier: Supplier[]; bahan: Bahan[]; diminta: string[]; cek: CekItem[] }

export default function Dashboard({ supplier, bahan, diminta, cek }: Props) {
  const menipis = bahan.filter(b => b.stok < b.min)
  const persen = cek.length ? Math.round((cek.filter(c => c.selesai).length / cek.length) * 100) : 0

  return (
    <>
      <div className="dash-grid">
        <StatCard nilai={supplier.filter(s => s.aktif).length} label="Supplier aktif" />
        <StatCard nilai={daftarKirim.length} label="Pengiriman hari ini" />
        <StatCard nilai={`${persen}%`} label="Checklist selesai" />
        <StatCard nilai={menipis.length} label="Stok menipis" />
      </div>

      <h2>Stok bahan</h2>
      <div className="card">
        <ChartStok data={bahan} />
      </div>

      <div className="dash-dua">
        <div>
          <h2>Pengiriman hari ini</h2>
          <div className="card">
            {daftarKirim.map(k => (
              <ListRow key={k.supplier} judul={k.supplier} sub={k.kategori} tag={k.jam} />
            ))}
          </div>
        </div>

        <div>
          <h2>Perlu restock</h2>
          <div className="card">
            {menipis.map(b => (
              <ListRow
                key={b.nama}
                judul={b.nama}
                sub={`Sisa ${b.stok} ${b.satuan} · min ${b.min}`}
                tag={diminta.includes(b.nama) ? 'Diminta' : 'Menipis'}
                tipe={diminta.includes(b.nama) ? 'ok' : 'bad'}
              />
            ))}
          </div>
        </div>
      </div>
    </>
  )
}