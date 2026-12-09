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
  const [alamat, setAlamat] = useState(awal?.alamat ?? '')
  const [linkToko, setLinkToko] = useState(awal?.linkToko ?? '')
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
        alamat: alamat.trim() || null,
        linkToko: linkToko.trim() || null,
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
        Alamat / Lokasi (opsional)
        <input value={alamat} onChange={e => setAlamat(e.target.value)} placeholder="Contoh: Pasar Induk Kramat Jati" />
      </label>

      <label className="form-field">
        Link / Kontak WhatsApp (opsional)
        <input value={linkToko} onChange={e => setLinkToko(e.target.value)} placeholder="https://wa.me/62812... atau no. telp" />
      </label>

      {error && <div className="form-error">{error}</div>}

      <div className="form-aksi">
        <button type="button" className="ghost" onClick={onBatal} disabled={saving}>Batal</button>
        <button type="submit" disabled={saving}>{saving ? 'Menyimpan…' : awal ? 'Simpan perubahan' : 'Simpan'}</button>
      </div>
    </form>
  )
}
