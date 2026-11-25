import ListRow from '../ListRow/ListRow'
import { daftarKirim, riwayatKirim } from '../../data/dummy'
import type { Bahan, Supplier } from '../../types'
import './SupplierDetail.css'

type Props = { supplier: Supplier; bahan: Bahan[]; onKembali: () => void; onEdit: () => void }

const nomorWa = (telp: string) => {
  const angka = telp.replace(/\D/g, '')
  return angka.startsWith('0') ? '62' + angka.slice(1) : angka
}

export default function SupplierDetail({ supplier, bahan: semuaBahan, onKembali, onEdit }: Props) {
  const bahan = semuaBahan.filter(b => b.supplier === supplier.nama)
  const kirim = daftarKirim.filter(k => k.supplier === supplier.nama)
  const riwayat = riwayatKirim.filter(r => r.supplier === supplier.nama)

  return (
    <>
      <button className="ghost detail-kembali" onClick={onKembali}>← Kembali</button>

      <div className="card">
        <div className="detail-atas">
          <div>
            <div className="detail-nama">{supplier.nama}</div>
            <div className="detail-sub">{supplier.kategori} · {supplier.telp}</div>
          </div>
          <span className={`detail-tag ${supplier.aktif ? 'ok' : 'warn'}`}>
            {supplier.aktif ? 'Aktif' : 'Nonaktif'}
          </span>
        </div>

        <div className="detail-aksi">
          <a className="detail-btn" href={`tel:${supplier.telp}`}>Telepon</a>
          <a
            className="detail-btn wa"
            href={`https://wa.me/${nomorWa(supplier.telp)}`}
            target="_blank"
            rel="noreferrer"
          >
            WhatsApp
          </a>
          <button className="detail-btn detail-edit" onClick={onEdit}>Edit</button>
        </div>
      </div>

      <h2>Bahan yang dipasok</h2>
      <div className="card">
        {bahan.length === 0 && <div className="detail-kosong">Belum ada bahan tercatat.</div>}
        {bahan.map(b => (
          <ListRow
            key={b.nama}
            judul={b.nama}
            sub={`Stok ${b.stok}/${b.min} ${b.satuan}`}
            tag={b.stok < b.min ? 'Menipis' : 'Aman'}
            tipe={b.stok < b.min ? 'bad' : 'ok'}
          />
        ))}
      </div>

      <h2>Jadwal pengiriman hari ini</h2>
      <div className="card">
        {kirim.length === 0 && <div className="detail-kosong">Tidak ada pengiriman hari ini.</div>}
        {kirim.map(k => (
          <ListRow key={k.jam} judul={k.kategori} sub="Pengiriman terjadwal" tag={k.jam} />
        ))}
      </div>

      <h2>Riwayat pengiriman</h2>
      <div className="card">
        {riwayat.length === 0 && <div className="detail-kosong">Belum ada riwayat.</div>}
        {riwayat.map(r => (
          <ListRow
            key={r.tanggal}
            judul={r.tanggal}
            sub="Pengiriman"
            tag={r.status}
            tipe={r.status === 'Diterima' ? 'ok' : 'warn'}
          />
        ))}
      </div>
    </>
  )
}