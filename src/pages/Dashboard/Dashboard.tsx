import StatCard from '../../components/StatCard/StatCard'
import ListRow from '../../components/ListRow/ListRow'
import { daftarSupplier, daftarBahan, daftarKirim } from '../../data/dummy'
import type { CekItem } from '../../types'
import './Dashboard.css'

type Props = { diminta: string[]; cek: CekItem[] }

export default function Dashboard({ diminta, cek }: Props) {
  const menipis = daftarBahan.filter(b => b.stok < b.min)
  const persen = Math.round((cek.filter(c => c.selesai).length / cek.length) * 100)
  return (
    <>
      <div className="grid">
        <StatCard nilai={daftarSupplier.filter(s => s.aktif).length} label="Supplier aktif" />
        <StatCard nilai={daftarKirim.length} label="Pengiriman hari ini" />
        <StatCard nilai={`${persen}%`} label="Checklist selesai" />
        <StatCard nilai={menipis.length} label="Stok menipis" />
      </div>
      <div className="two">
        <div>
          <h2>Pengiriman hari ini</h2>
          <div className="card">
            {daftarKirim.map(k => <ListRow key={k.supplier} judul={k.supplier} sub={k.kategori} tag={k.jam} />)}
          </div>
        </div>
        <div>
          <h2>Perlu restock</h2>
          <div className="card">
            {menipis.map(b => (
              <ListRow key={b.nama} judul={b.nama} sub={`Sisa ${b.stok} ${b.satuan} · min ${b.min}`}
                tag={diminta.includes(b.nama) ? 'Diminta' : 'Menipis'}
                tipe={diminta.includes(b.nama) ? 'ok' : 'bad'} />
            ))}
          </div>
        </div>
      </div>
    </>
  )
}