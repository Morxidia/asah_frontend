import { useState } from 'react'
import type { FormEvent } from 'react'
import type { BarangBaru, Supplier } from '../../types'
import './BahanForm.css'

type Props = {
  suppliers: Supplier[]
  namaAda: string[]
  onSimpan: (b: BarangBaru) => Promise<void> | void
  onBatal: () => void
}

const pilihanJenis = [
  'Sayur & buah',
  'Ikan & seafood',
  'Daging & unggas',
  'Bumbu & rempah',
  'Susu & telur',
  'Lainnya',
]
const pilihanSatuan = ['kg', 'liter', 'butir', 'pak', 'pcs']

export default function BahanForm({ suppliers, namaAda, onSimpan, onBatal }: Props) {
  const [nama, setNama] = useState('')
  const [jenis, setJenis] = useState(pilihanJenis[0])
  const [tokoIds, setTokoIds] = useState<number[]>(suppliers[0] ? [suppliers[0].id] : [])
  const [satuan, setSatuan] = useState(pilihanSatuan[0])
  const [stok, setStok] = useState('')
  const [min, setMin] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const toggleToko = (id: number) => {
    setTokoIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]))
  }

  const simpan = async (e: FormEvent) => {
    e.preventDefault()
    const n = nama.trim()
    if (!n) return setError('Nama barang wajib diisi.')
    if (namaAda.some(x => x.toLowerCase() === n.toLowerCase())) {
      return setError('Barang itu sudah ada di daftar.')
    }
    if (tokoIds.length === 0) return setError('Pilih minimal satu toko/supplier.')

    const s = Number(stok)
    const m = Number(min)
    if (stok === '' || Number.isNaN(s) || s < 0) return setError('Stok harus berupa angka 0 atau lebih.')
    if (min === '' || Number.isNaN(m) || m <= 0) return setError('Batas minimum harus lebih dari 0.')

    setError('')
    setSaving(true)
    try {
      await onSimpan({
        nama: n,
        jenis,
        stock: s,
        min_stok: m,
        satuan,
        toko_ids: tokoIds,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan barang.')
      setSaving(false)
    }
  }

  return (
    <form className="bf-form" onSubmit={simpan}>
      <h2>Tambah barang</h2>

      <label className="bf-field">
        Nama barang
        <input value={nama} onChange={e => setNama(e.target.value)} placeholder="Contoh: Cabai merah" />
      </label>

      <label className="bf-field">
        Jenis
        <select value={jenis} onChange={e => setJenis(e.target.value)}>
          {pilihanJenis.map(j => (
            <option key={j} value={j}>{j}</option>
          ))}
        </select>
      </label>

      <div className="bf-field">
        <span>Toko / Supplier (Barang dan Toko)</span>
        <div className="bf-toko-list">
          {suppliers.map(s => (
            <label key={s.id} className="bf-toko-item">
              <input
                type="checkbox"
                checked={tokoIds.includes(s.id)}
                onChange={() => toggleToko(s.id)}
              />
              <span>{s.nama}{s.status ? '' : ' (nonaktif)'}</span>
            </label>
          ))}
        </div>
      </div>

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
        <button type="button" className="ghost" onClick={onBatal} disabled={saving}>Batal</button>
        <button type="submit" disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan'}</button>
      </div>
    </form>
  )
}
