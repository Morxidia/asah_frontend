import { useState } from 'react'
import ListRow from '../../components/ListRow/ListRow'
import BahanForm from '../../components/BahanForm/BahanForm'
import type { Bahan, Supplier } from '../../types'
import './Koki.css'

type Props = {
  bahan: Bahan[]
  suppliers: Supplier[]
  diminta: string[]
  onRestock: (nama: string) => void
  onTambah: (b: Bahan) => void
}

export default function Koki({ bahan, suppliers, diminta, onRestock, onTambah }: Props) {
  const [form, setForm] = useState(false)

  if (form) {
    return (
      <BahanForm
        suppliers={suppliers}
        namaAda={bahan.map(b => b.nama)}
        onBatal={() => setForm(false)}
        onSimpan={b => {
          onTambah(b)
          setForm(false)
        }}
      />
    )
  }

  return (
    <>
      <div className="koki-bar">
        <p className="koki-hint">
          Tampilan koki: cek stok bahan dan kirim permintaan ke supplier.
        </p>
        <button onClick={() => setForm(true)}>+ Tambah</button>
      </div>

      <div className="card">
        {bahan.map(b => {
          const menipis = b.stok < b.min
          const sudah = diminta.includes(b.nama)

          return (
            <ListRow
              key={b.nama}
              judul={b.nama}
              sub={`${b.supplier} · ${b.stok}/${b.min} ${b.satuan}`}
              tag={menipis ? 'Menipis' : 'Aman'}
              tipe={menipis ? 'bad' : 'ok'}
            >
              {menipis && (
                <button
                  className={sudah ? 'ghost' : ''}
                  disabled={sudah}
                  onClick={() => onRestock(b.nama)}
                >
                  {sudah ? 'Terkirim ✓' : 'Minta restock'}
                </button>
              )}
            </ListRow>
          )
        })}
      </div>
    </>
  )
}