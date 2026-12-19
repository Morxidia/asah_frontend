import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type { Supplier } from '../../types'
import './TokoMultiSelect.css'

type Props = {
  /** Semua toko yang bisa dicari dan dipilih. */
  toko: Supplier[]
  /** Id toko yang sedang dicentang. */
  value: number[]
  onChange: (ids: number[]) => void
  placeholder?: string
}

/**
 * Dropdown pilih banyak toko dengan kolom cari.
 * - Saat tertutup, hanya toko yang dicentang yang tampil (sebagai chip).
 * - Saat dibuka, semua toko bisa dicari lalu dicentang / dilepas centangnya.
 */
export default function TokoMultiSelect({
  toko,
  value,
  onChange,
  placeholder = 'Belum ada toko dipilih',
}: Props) {
  const [buka, setBuka] = useState(false)
  const [cari, setCari] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const cariRef = useRef<HTMLInputElement>(null)
  const panelId = useId()

  const tutup = (fokusKePemicu = false) => {
    setBuka(false)
    setCari('')
    if (fokusKePemicu) triggerRef.current?.focus()
  }

  // Tutup bila pengguna menyentuh di luar komponen.
  useEffect(() => {
    if (!buka) return
    const klikLuar = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setBuka(false)
        setCari('')
      }
    }
    document.addEventListener('pointerdown', klikLuar)
    return () => document.removeEventListener('pointerdown', klikLuar)
  }, [buka])

  // Kolom cari langsung aktif saat dropdown dibuka.
  useEffect(() => {
    if (buka) cariRef.current?.focus()
  }, [buka])

  const dipilih = toko.filter(t => value.includes(t.id))
  const kata = cari.trim().toLowerCase()
  const hasil = kata ? toko.filter(t => t.nama.toLowerCase().includes(kata)) : toko

  const toggle = (id: number) => {
    onChange(value.includes(id) ? value.filter(x => x !== id) : [...value, id])
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && buka) {
      e.stopPropagation()
      tutup(true)
    }
  }

  return (
    <div className="tms" ref={rootRef} onKeyDown={onKeyDown}>
      <div className="tms-kotak">
        {dipilih.length === 0 ? (
          <span className="tms-kosong">{placeholder}</span>
        ) : (
          <ul className="tms-chips" aria-label="Toko terpilih">
            {dipilih.map(t => (
              <li key={t.id} className="tms-chip">
                <span>{t.nama}</span>
                <button
                  type="button"
                  className="tms-chip-x"
                  onClick={() => toggle(t.id)}
                  aria-label={`Hapus ${t.nama}`}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}

        <button
          ref={triggerRef}
          type="button"
          className="ghost tms-buka"
          aria-expanded={buka}
          aria-controls={panelId}
          onClick={() => (buka ? tutup() : setBuka(true))}
        >
          {buka ? 'Selesai' : '+ Cari & pilih toko'}
        </button>
      </div>

      {buka && (
        <div className="tms-panel" id={panelId}>
          <input
            ref={cariRef}
            type="search"
            className="tms-cari"
            value={cari}
            onChange={e => setCari(e.target.value)}
            onKeyDown={e => {
              // Enter di kolom cari tidak boleh mengirim form.
              if (e.key === 'Enter') e.preventDefault()
            }}
            placeholder="Cari nama toko…"
            aria-label="Cari toko"
          />

          <div className="tms-daftar" role="group" aria-label="Daftar toko">
            {hasil.length === 0 ? (
              <div className="tms-kosong tms-nihil">
                {toko.length === 0 ? 'Belum ada toko.' : 'Toko tidak ditemukan.'}
              </div>
            ) : (
              hasil.map(t => (
                <label key={t.id} className="tms-opsi">
                  <input
                    type="checkbox"
                    checked={value.includes(t.id)}
                    onChange={() => toggle(t.id)}
                  />
                  <span>
                    {t.nama}
                    {t.aktif === false ? ' (nonaktif)' : ''}
                  </span>
                </label>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}