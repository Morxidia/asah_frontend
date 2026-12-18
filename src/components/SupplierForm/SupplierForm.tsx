import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Supplier, SupplierBaru } from '../../types'
import './SupplierForm.css'

type Props = {
  awal?: Supplier
  onSimpan: (s: SupplierBaru) => Promise<void> | void
  onBatal: () => void
}

export default function SupplierForm({ awal, onSimpan, onBatal }: Props) {
  const [nama, setNama] = useState(awal?.nama ?? '')
  const [jenis, setJenis] = useState(awal?.jenis ?? 'SUPPLIER')
  const [status, setStatus] = useState(awal?.status ?? true)
  const [telp, setTelp] = useState(awal?.telp ?? '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const simpan = async (e: FormEvent) => {
    e.preventDefault()
    if (!nama.trim()) return setError('Nama toko wajib diisi.')
    setError('')
    setSaving(true)
    try {
      await onSimpan({
        nama: nama.trim(),
        jenis: jenis.trim(),
        status,
        telp: telp.trim(),
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan toko.')
      setSaving(false)
    }
  }

  return (
    <form className="form-supplier" onSubmit={simpan}>
      <h2>{awal ? 'Edit toko' : 'Tambah toko'}</h2>

      <label className="form-field">
        Nama toko
        <input value={nama} onChange={e => setNama(e.target.value)} placeholder="Contoh: CV Sumber Rasa" />
      </label>

      <label className="form-field">
        Jenis toko
        <input required value={jenis} onChange={e => setJenis(e.target.value)} placeholder="Contoh: Supplier daging" />
      </label>

      <label className="form-field">
        Telepon / WhatsApp (opsional)
        <input value={telp} onChange={e => setTelp(e.target.value)} placeholder="Contoh: 081234567890" />
      </label>

      <label className="form-field">
        Status toko
        <select value={String(status)} onChange={e => setStatus(e.target.value === "true")}>
          <option value="true">Aktif</option>
          <option value="false">Nonaktif</option>
        </select>
      </label>

      {error && <div className="form-error">{error}</div>}

      <div className="form-aksi">
        <button type="button" className="ghost" onClick={onBatal} disabled={saving}>Batal</button>
        <button type="submit" disabled={saving}>{saving ? 'Menyimpan…' : awal ? 'Simpan perubahan' : 'Simpan'}</button>
      </div>
    </form>
  )
}
