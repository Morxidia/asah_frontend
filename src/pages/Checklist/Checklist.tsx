import { useState } from 'react'
import type { FormEvent } from 'react'
import type { CekItem } from '../../types'
import './Checklist.css'

type Props = {
  cek: CekItem[]
  onToggle: (id: number) => void
  onTambah: (teks: string) => Promise<void> | void
}

export default function Checklist({ cek, onToggle, onTambah }: Props) {
  const [teks, setTeks] = useState('')
  const [error, setError] = useState('')

  const selesai = cek.filter(c => c.selesai).length
  const persen = cek.length ? Math.round((selesai / cek.length) * 100) : 0

  const tambah = async (e: FormEvent) => {
    e.preventDefault()
    const t = teks.trim()
    if (!t) return setError('Tulis dulu barang atau hal yang mau dicek.')
    if (cek.some(c => c.teks.toLowerCase() === t.toLowerCase())) {
      return setError('Item itu sudah ada di checklist.')
    }
    try {
      await onTambah(t)
      setTeks('')
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambah item checklist.')
    }
  }

  return (
    <>
      <div className="card">
        <b>{selesai} dari {cek.length} selesai</b>
        <div className="cek-bar">
          <i style={{ width: `${persen}%` }} />
        </div>
      </div>

      <h2>Checklist penerimaan barang</h2>
      <div className="card">
        {cek.length === 0 && <div className="cek-kosong">Belum ada item. Tambahkan di bawah.</div>}
        {cek.map(c => (
          <div className="cek-item" key={c.id}>
            <button
              className={`cek-box ${c.selesai ? 'on' : ''}`}
              onClick={() => onToggle(c.id)}
              aria-label="Tandai selesai"
            >
              {c.selesai ? '✓' : ''}
            </button>
            <div className={c.selesai ? 'cek-done' : ''}>{c.teks}</div>
          </div>
        ))}
      </div>

      <h2>Tambah item checklist</h2>
      <form className="card cek-form" onSubmit={tambah}>
        <div className="cek-baris">
          <input
            className="cek-input"
            value={teks}
            onChange={e => setTeks(e.target.value)}
            placeholder="Contoh: Cek kemasan telur tidak pecah"
          />
          <button type="submit">Tambah</button>
        </div>
        {error && <div className="cek-error">{error}</div>}
      </form>
    </>
  )
}
