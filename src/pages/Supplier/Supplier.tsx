import { useState } from 'react'
import ListRow from '../../components/ListRow/ListRow'
import SupplierForm from '../../components/SupplierForm/SupplierForm'
import SupplierDetail from '../../components/SupplierDetail/SupplierDetail'
import type { Bahan, Supplier as SupplierTipe, SupplierBaru } from '../../types'
import './Supplier.css'

type Props = {
  suppliers: SupplierTipe[]
  bahan: Bahan[]
  onTambah: (s: SupplierBaru) => void
  onUbah: (id: number, s: SupplierBaru) => void
}

export default function Supplier({ suppliers, bahan, onTambah, onUbah }: Props) {
  const [q, setQ] = useState('')
  const [form, setForm] = useState<'tambah' | SupplierTipe | null>(null)
  const [terpilihId, setTerpilihId] = useState<number | null>(null)

  const terpilih = suppliers.find(s => s.id === terpilihId)

  if (form) {
    const sedangEdit = form !== 'tambah'
    return (
      <SupplierForm
        awal={sedangEdit ? form : undefined}
        onBatal={() => setForm(null)}
        onSimpan={s => {
          if (sedangEdit) onUbah(form.id, s)
          else onTambah(s)
          setForm(null)
        }}
      />
    )
  }

  if (terpilih) {
    return (
      <SupplierDetail
        supplier={terpilih}
        bahan={bahan}
        onKembali={() => setTerpilihId(null)}
        onEdit={() => setForm(terpilih)}
      />
    )
  }

  const hasil = suppliers.filter(s =>
    (s.nama + s.kategori).toLowerCase().includes(q.toLowerCase())
  )

  return (
    <>
      <div className="sup-bar">
        <input
          className="sup-cari"
          type="search"
          placeholder="Cari supplier atau kategori…"
          value={q}
          onChange={e => setQ(e.target.value)}
        />
        <button onClick={() => setForm('tambah')}>+ Tambah</button>
      </div>

      <div className="card">
        {hasil.length === 0 && <div className="sup-kosong">Tidak ditemukan</div>}

        {hasil.map(s => (
          <ListRow
            key={s.id}
            judul={s.nama}
            sub={`${s.kategori} · ${s.telp}`}
            tag={s.aktif ? 'Aktif' : 'Nonaktif'}
            tipe={s.aktif ? 'ok' : 'warn'}
            onClick={() => setTerpilihId(s.id)}
          />
        ))}
      </div>
    </>
  )
}