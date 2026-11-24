import { useState } from 'react'
import ListRow from '../../components/ListRow/ListRow'
import { daftarSupplier } from '../../data/dummy'
import './Supplier.css'

export default function Supplier() {
  const [q, setQ] = useState('')

  const hasil = daftarSupplier.filter(s =>
    (s.nama + s.kategori).toLowerCase().includes(q.toLowerCase())
  )

  return (
    <>
      <input
        className="sup-cari"
        type="search"
        placeholder="Cari supplier atau kategori…"
        value={q}
        onChange={e => setQ(e.target.value)}
      />

      <div className="card">
        {hasil.length === 0 && <div className="sup-kosong">Tidak ditemukan</div>}

        {hasil.map(s => (
          <ListRow
            key={s.nama}
            judul={s.nama}
            sub={`${s.kategori} · ${s.telp}`}
            tag={s.aktif ? 'Aktif' : 'Nonaktif'}
            tipe={s.aktif ? 'ok' : 'warn'}
          />
        ))}
      </div>
    </>
  )
}