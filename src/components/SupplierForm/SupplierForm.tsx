import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Supplier, SupplierBaru } from '../../types'
import './SupplierForm.css'

type Props = {
  awal?: Supplier
  onSimpan: (s: SupplierBaru) => void
  onBatal: () => void
}

const pilihanKategori = [
  'Sayur & buah',
  'Ikan & seafood',
  'Daging & unggas',
  'Bumbu & rempah',
  'Susu & telur',
  'Lainnya',
]

export default function SupplierForm({ awal, onSimpan, onBatal }: Props) {
  const [nama, setNama] = useState(awal?.nama ?? '')
  const [kategori, setKategori] = useState(awal?.kategori ?? pilihanKategori[0])
  const [telp, setTelp] = useState(awal?.telp ?? '')
  const [aktif, setAktif] = useState(awal?.aktif ?? true)
  const [error, setError] = useState('')

  const simpan = (e: FormEvent) => {
    e.preventDefault()
    if (!nama.trim()) return setError('Nama supplier wajib diisi.')
    if (telp.replace(/\D/g, '').length < 8) return setError('Nomor telepon minimal 8 angka.')
    onSimpan({ nama: nama.trim(), kategori, telp: telp.trim(), aktif })
  }

  const opsi = pilihanKategori.includes(kategori) ? pilihanKategori : [kategori, ...pilihanKategori]

  return (
    <form className="form-supplier" onSubmit={simpan}>
      <h2>{awal ? 'Edit supplier' : 'Tambah supplier'}</h2>

      <label className="form-field">
        Nama supplier
        <input value={nama} onChange={e => setNama(e.target.value)} placeholder="Contoh: CV Sumber Rasa" />
      </label>

      <label className="form-field">
        Kategori
        <select value={kategori} onChange={e => setKategori(e.target.value)}>
          {opsi.map(k => (
            <option key={k} value={k}>{k}</option>
          ))}
        </select>
      </label>

      <label className="form-field">
        Nomor telepon
        <input
          type="tel"
          value={telp}
          onChange={e => setTelp(e.target.value)}
          placeholder="0812-3456-7890"
        />
      </label>

      <label className="form-field form-cek">
        <input type="checkbox" checked={aktif} onChange={e => setAktif(e.target.checked)} />
        Supplier aktif
      </label>

      {error && <div className="form-error">{error}</div>}

      <div className="form-aksi">
        <button type="button" className="ghost" onClick={onBatal}>Batal</button>
        <button type="submit">{awal ? 'Simpan perubahan' : 'Simpan'}</button>
      </div>
    </form>
  )
}