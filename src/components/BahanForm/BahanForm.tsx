import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Bahan, Supplier } from '../../types'
import './BahanForm.css'

type Props = {
  suppliers: Supplier[]
  namaAda: string[]
  onSimpan: (b: Bahan) => void
  onBatal: () => void
}

const pilihanSatuan = ['kg', 'liter', 'butir', 'pak', 'pcs']

export default function BahanForm({ suppliers, namaAda, onSimpan, onBatal }: Props) {
  const [nama, setNama] = useState('')
  const [supplier, setSupplier] = useState(suppliers[0]?.nama ?? '')
  const [satuan, setSatuan] = useState(pilihanSatuan[0])
  const [stok, setStok] = useState('')
  const [min, setMin] = useState('')
  const [error, setError] = useState('')

  const simpan = (e: FormEvent) => {
    e.preventDefault()
    const n = nama.trim()
    if (!n) return setError('Nama bahan wajib diisi.')
    if (namaAda.some(x => x.toLowerCase() === n.toLowerCase())) return setError('Bahan itu sudah ada di daftar.')
    if (!supplier) return setError('Pilih supplier terlebih dulu.')

    const s = Number(stok)
    const m = Number(min)
    if (stok === '' || Number.isNaN(s) || s < 0) return setError('Stok harus berupa angka 0 atau lebih.')
    if (min === '' || Number.isNaN(m) || m <= 0) return setError('Batas minimum harus lebih dari 0.')

    onSimpan({ nama: n, supplier, stok: s, min: m, satuan })
  }

  return (
    <form className="bf-form" onSubmit={simpan}>
      <h2>Tambah bahan</h2>

      <label className="bf-field">
        Nama bahan
        <input value={nama} onChange={e => setNama(e.target.value)} placeholder="Contoh: Cabai merah" />
      </label>

      <label className="bf-field">
        Supplier
        <select value={supplier} onChange={e => setSupplier(e.target.value)}>
          {suppliers.map(s => (
            <option key={s.id} value={s.nama}>
              {s.nama}{s.aktif ? '' : ' (nonaktif)'}
            </option>
          ))}
        </select>
      </label>

      <div className="bf-dua">
        <label className="bf-field">
          Stok saat ini
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            value={stok}
            onChange={e => setStok(e.target.value)}
            placeholder="0"
          />
        </label>

        <label className="bf-field">
          Batas minimum
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            value={min}
            onChange={e => setMin(e.target.value)}
            placeholder="0"
          />
        </label>
      </div>

      <label className="bf-field">
        Satuan
        <select value={satuan} onChange={e => setSatuan(e.target.value)}>
          {pilihanSatuan.map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </label>

      {error && <div className="bf-error">{error}</div>}

      <div className="bf-aksi">
        <button type="button" className="ghost" onClick={onBatal}>Batal</button>
        <button type="submit">Simpan</button>
      </div>
    </form>
  )
}