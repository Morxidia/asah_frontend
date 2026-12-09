import { useState } from 'react'
import type { FormEvent } from 'react'

import type { Role } from '../../auth/role'
import type { CekItem } from '../../types'

import './Checklist.css'

type Props = {
  role: Role
  cek: CekItem[]
  onToggle: (id: number) => Promise<void> | void
  onTambah: (teks: string) => Promise<void> | void
}

export default function Checklist({
  role,
  cek,
  onToggle,
  onTambah,
}: Props) {
  const bolehKelola = role === 'LOGISTIK'

  const [teks, setTeks] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const selesai = cek.filter(c => c.selesai).length
  const persen = cek.length
    ? Math.round((selesai / cek.length) * 100)
    : 0

  const tambah = async (e: FormEvent) => {
    e.preventDefault()

    if (!bolehKelola) return

    const t = teks.trim()

    if (!t) {
      setError('Tulis dulu barang atau hal yang mau dicek.')
      return
    }

    if (cek.some(c => c.teks.toLowerCase() === t.toLowerCase())) {
      setError('Item itu sudah ada di checklist.')
      return
    }

    setError('')
    setBusy(true)

    try {
      await onTambah(t)
      setTeks('')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal menambah item checklist.'
      )
    } finally {
      setBusy(false)
    }
  }

  const toggle = async (id: number) => {
    if (!bolehKelola || busy) return

    setError('')
    setBusy(true)

    try {
      await onToggle(id)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal mengubah checklist.'
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="card">
        <b>{selesai} dari {cek.length} selesai</b>

        <div className="cek-bar">
          <i style={{ width: `${persen}%` }} />
        </div>

        <div style={{ marginTop: 8, color: 'var(--mut)', fontSize: 13 }}>
          Progres checklist penerimaan barang: {persen}%
        </div>
      </div>

      <h2>Checklist Penerimaan Barang</h2>

      <div className="card">
        {cek.length === 0 && (
          <div className="cek-kosong">
            Belum ada item checklist.
          </div>
        )}

        {cek.map(c => (
          <div className="cek-item" key={c.id}>
            {bolehKelola ? (
              <button
                type="button"
                className={`cek-box ${c.selesai ? 'on' : ''}`}
                disabled={busy}
                onClick={() => void toggle(c.id)}
                aria-label={c.selesai ? 'Tandai belum selesai' : 'Tandai selesai'}
              >
                {c.selesai ? '✓' : ''}
              </button>
            ) : (
              <span
                className={`cek-box ${c.selesai ? 'on' : ''}`}
                aria-label={c.selesai ? 'Selesai' : 'Belum selesai'}
              >
                {c.selesai ? '✓' : ''}
              </span>
            )}

            <div className={c.selesai ? 'cek-done' : ''}>
              {c.teks}
            </div>
          </div>
        ))}
      </div>

      {bolehKelola && (
        <>
          <h2>Tambah Item Checklist</h2>

          <form className="card cek-form" onSubmit={tambah}>
            <div className="cek-baris">
              <input
                className="cek-input"
                value={teks}
                onChange={e => setTeks(e.target.value)}
                placeholder="Contoh: Cek kemasan telur tidak pecah"
                disabled={busy}
              />

              <button type="submit" disabled={busy}>
                {busy ? 'Menyimpan…' : 'Tambah'}
              </button>
            </div>

            {error && (
              <div className="cek-error">{error}</div>
            )}
          </form>
        </>
      )}

      {error && !bolehKelola && (
        <div className="flow-error">{error}</div>
      )}

      {!bolehKelola && (
        <p className="koki-hint">
          Mode lihat saja. Pengubahan checklist hanya dapat dilakukan oleh LOGISTIK.
        </p>
      )}
    </>
  )
}
