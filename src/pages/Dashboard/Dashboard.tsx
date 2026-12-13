import ListRow from '../../components/ListRow/ListRow'
import type {
  Barang,
  BarangDigunakan,
  BarangMasuk,
  CekItem,
  Pesanan,
  Supplier,
  Tab,
} from '../../types'
import { qty, statusStok, tgl } from '../../utils/Format'
import './Dashboard.css'

type Props = {
  supplier: Supplier[]
  bahan: Barang[]
  pesanan: Pesanan[]
  barangMasuk: BarangMasuk[]
  barangDigunakan: BarangDigunakan[]
  cek: CekItem[]
  onBuka: (tab: Tab) => void
}

const Panah = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m9 6 6 6-6 6" />
  </svg>
)

type Aktivitas = { kunci: string; judul: string; sub: string; tanggal: string }

export default function Dashboard({
  supplier,
  bahan,
  pesanan,
  barangMasuk,
  barangDigunakan,
  cek,
  onBuka,
}: Props) {
  const menipis = bahan
    .filter(b => b.stock <= b.min_stok)
    .sort((a, b) => Number(b.stock <= 0) - Number(a.stock <= 0))
  const habis = menipis.filter(b => b.stock <= 0).length

  const pesananMenunggu = pesanan.filter(p => p.status === 'ordered' || p.status === 'draft')
  const pendingIds = new Set(pesananMenunggu.flatMap(p => p.items.map(i => i.id_barang)))
  const sudahDipesan = menipis.filter(b => pendingIds.has(b.id)).length
  const tertua = pesananMenunggu.map(p => p.tanggal).sort()[0]

  const cekSelesai = cek.filter(c => c.selesai).length
  const tokoAktif = supplier.filter(s => s.aktif !== false).length
  const stokAman = bahan.length - menipis.length

  const aktivitas: Aktivitas[] = [
    ...barangMasuk.map(m => ({
      kunci: `m-${m.id}`,
      judul: `Diterima dari ${m.nama_toko}`,
      sub: m.items.map(i => `${i.nama_barang} ${qty(i.jumlah, i.satuan)}`).join(', '),
      tanggal: m.tanggal,
    })),
    ...barangDigunakan.map(d => ({
      kunci: `d-${d.id}`,
      judul: 'Dipakai di dapur',
      sub: d.items.map(i => `${i.nama_barang} ${qty(i.jumlah, i.satuan)}`).join(', '),
      tanggal: d.tanggal,
    })),
  ]
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
    .slice(0, 5)

  return (
    <>
      <div className="dash-atas">
      {menipis.length > 0 ? (
        <button className="dash-kartu dash-waspada" onClick={() => onBuka('koki')}>
          <div>
            <b>{menipis.length} bahan perlu restok</b>
            <div className="dash-chip-baris">
              {habis > 0 && <span className="listrow-tag bad">{habis} habis</span>}
              {sudahDipesan > 0 && <span>{sudahDipesan} sudah dipesan</span>}
            </div>
          </div>
          <Panah />
        </button>
      ) : (
        <div className="dash-kartu dash-aman">
          <b>Semua stok aman</b>
        </div>
      )}

      <button className="dash-kartu" onClick={() => onBuka('pesanan')}>
        <div>
          <b>
            {pesananMenunggu.length > 0
              ? `${pesananMenunggu.length} pesanan menunggu`
              : 'Tidak ada pesanan menunggu'}
          </b>
          {tertua && <small>Paling lama sejak {tgl(tertua)}</small>}
        </div>
        <Panah />
      </button>
      </div>

      <div className="dash-grid">
      <div>
      <h2>Perlu restok</h2>
      <div className="card">
        {menipis.length === 0 && <div className="dash-kosong">Semua stok aman.</div>}
        {menipis.map(b => {
          const st = statusStok(b.stock, b.min_stok)
          return (
            <ListRow
              key={b.id}
              judul={b.nama}
              sub={`Tersedia ${qty(b.stock, b.satuan)} · Minimum ${qty(b.min_stok, b.satuan)}${pendingIds.has(b.id) ? ' · sudah dipesan' : ''}`}
              tag={st.teks}
              tipe={st.tipe}
            />
          )
        })}
      </div>

      </div>

      <div>
      <h2>Aktivitas terbaru</h2>
      <div className="card">
        {aktivitas.length === 0 && <div className="dash-kosong">Belum ada aktivitas.</div>}
        {aktivitas.map(a => (
          <ListRow key={a.kunci} judul={a.judul} sub={`${tgl(a.tanggal)} · ${a.sub}`} />
        ))}
      </div>

      <h2>Ringkasan</h2>
      <div className="card dash-ringkasan">
        <div><span>Checklist terima</span><b>{cekSelesai} dari {cek.length} selesai</b></div>
        <div><span>Toko aktif</span><b>{tokoAktif} dari {supplier.length}</b></div>
        <div><span>Stok aman</span><b>{stokAman} bahan</b></div>
      </div>
      </div>
      </div>
    </>
  )
}