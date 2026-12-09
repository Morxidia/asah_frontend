import StatCard from '../../components/StatCard/StatCard'
import ListRow from '../../components/ListRow/ListRow'
import ChartStok from '../../components/ChartStok/ChartStok'
import type {
  Barang,
  BarangDigunakan,
  BarangMasuk,
  CekItem,
  Pesanan,
  Supplier,
} from '../../types'
import './Dashboard.css'

type Props = {
  supplier: Supplier[]
  bahan: Barang[]
  pesanan: Pesanan[]
  barangMasuk: BarangMasuk[]
  barangDigunakan: BarangDigunakan[]
  cek: CekItem[]
}

export default function Dashboard({
  supplier,
  bahan,
  pesanan,
  barangMasuk,
  barangDigunakan,
  cek,
}: Props) {
  const menipis = bahan.filter(b => b.stock <= b.min_stok)
  const pesananMenunggu = pesanan.filter(p => p.status === 'ordered' || p.status === 'draft')
  const pendingIds = new Set(pesananMenunggu.flatMap(p => p.items.map(i => i.id_barang)))
  const persen = cek.length ? Math.round((cek.filter(c => c.selesai).length / cek.length) * 100) : 0

  return (
    <>
      <div className="dash-grid">
        <StatCard nilai={supplier.filter(s => s.aktif !== false).length} label="Toko aktif" />
        <StatCard nilai={pesananMenunggu.length} label="Pesanan menunggu" />
        <StatCard nilai={`${persen}%`} label="Checklist selesai" />
        <StatCard nilai={menipis.length} label="Stok menipis" />
      </div>

      <h2>Stok barang</h2>
      <div className="card">
        <ChartStok data={bahan} />
      </div>

      <div className="dash-dua">
        <div>
          <h2>Alur barang terbaru</h2>
          <div className="card">
            {pesananMenunggu.slice(0, 2).map(p => (
              <ListRow
                key={`p-${p.id}`}
                judul={`Pesanan #${p.id} · ${p.nama_toko}`}
                sub={p.items.map(i => `${i.nama_barang} (${i.jumlah} ${i.satuan})`).join(', ')}
                tag="Menunggu"
                tipe="warn"
              />
            ))}
            {barangMasuk.slice(0, 2).map(m => (
              <ListRow
                key={`m-${m.id}`}
                judul={`Masuk #${m.id} · ${m.nama_toko}`}
                sub={m.items.map(i => `${i.nama_barang} (+${i.jumlah} ${i.satuan})`).join(', ')}
                tag="Masuk"
                tipe="ok"
              />
            ))}
            {barangDigunakan.slice(0, 2).map(d => (
              <ListRow
                key={`d-${d.id}`}
                judul={`Dipakai #${d.id} · ${d.tanggal}`}
                sub={d.items.map(i => `${i.nama_barang} (-${i.jumlah} ${i.satuan})`).join(', ')}
                tag="Keluar"
                tipe="bad"
              />
            ))}
          </div>
        </div>

        <div>
          <h2>Perlu restock</h2>
          <div className="card">
            {menipis.length === 0 && (
              <div style={{ color: 'var(--mut)', fontSize: 14 }}>Semua stok aman.</div>
            )}
            {menipis.map(b => (
              <ListRow
                key={b.id}
                judul={b.nama}
                sub={`Sisa ${b.stock} ${b.satuan} · min ${b.min_stok}`}
                tag={pendingIds.has(b.id) ? 'Dipesan' : 'Menipis'}
                tipe={pendingIds.has(b.id) ? 'ok' : 'bad'}
              />
            ))}
          </div>
        </div>
      </div>
    </>
  )
}
