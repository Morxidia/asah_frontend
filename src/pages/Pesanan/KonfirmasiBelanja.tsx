import { useState } from 'react'
import type { FormEvent } from 'react'

import type { Role } from '../../auth/role'

import type {
  BarangMasukBaru,
  Pesanan,
  Supplier,
} from '../../types'

type ActualLine = {
  id_barang: number
  id_toko: number | null
  nama_barang: string
  nama_toko: string
  satuan: string
  jumlah: number
  harga_dibayar: number
  is_checked: boolean
}

type Props = {
  role: Role
  order: Pesanan
  suppliers: Supplier[]
  busy: boolean
  onBack: () => void
  onToggleCheck: (idPesanan: number, idBarang: number) => Promise<void>
  onConfirm: (payload: BarangMasukBaru) => Promise<void>
}

export default function KonfirmasiBelanja({
  role,
  order,
  suppliers,
  busy,
  onBack,
  onToggleCheck,
  onConfirm,
}: Props) {
  const bolehChecklist = role === 'LOGISTIK'
  const bolehTerima =
    role === 'LOGISTIK' || role === 'MANAJEMEN'

  const [lines, setLines] = useState<ActualLine[]>(() =>
    order.items.map(it => ({
      id_barang: it.id_barang,
      id_toko: it.id_toko ?? order.id_toko ?? suppliers[0]?.id ?? null,
      nama_barang: it.nama_barang,
      nama_toko: it.nama_toko ?? order.nama_toko,
      satuan: it.satuan,
      jumlah: it.jumlah,
      harga_dibayar: it.estimasi_harga_satuan ?? 0,
      is_checked: Boolean(it.is_checked),
    }))
  )

  const [catatan, setCatatan] = useState(
    order.catatan || `Konfirmasi Pesanan #${order.id}`
  )

  const [error, setError] = useState('')

  const updateLine = (idBarang: number, patch: Partial<ActualLine>) => {
    setLines(prev =>
      prev.map(l => (l.id_barang === idBarang ? { ...l, ...patch } : l))
    )
  }

  const handleToggle = async (idBarang: number) => {
    if (!bolehChecklist || busy) return

    setError('')

    try {
      await onToggleCheck(order.id, idBarang)

      updateLine(idBarang, {
        is_checked: !lines.find(l => l.id_barang === idBarang)?.is_checked,
      })
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal mengubah checklist.'
      )
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()

    if (!bolehTerima) {
      setError('Anda tidak memiliki izin mencatat penerimaan barang.')
      return
    }

    if (lines.length === 0) {
      setError('Pesanan tidak memiliki barang untuk diterima.')
      return
    }

    if (lines.some(l => Number.isNaN(l.jumlah) || l.jumlah <= 0)) {
      setError('Jumlah aktual setiap barang harus lebih dari 0.')
      return
    }

    if (lines.some(l => Number.isNaN(l.harga_dibayar) || l.harga_dibayar < 0)) {
      setError('Harga aktual tidak boleh negatif.')
      return
    }

    setError('')

    try {
      await onConfirm({
        id_pesanan: order.id,
        id_toko: order.id_toko,
        tanggal: new Date().toISOString().slice(0, 10),
        catatan,
        items: lines.map(l => ({
          id_barang: l.id_barang,
          id_toko: l.id_toko,
          jumlah: l.jumlah,
          harga_dibayar: l.harga_dibayar,
        })),
      })
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan konfirmasi belanja.'
      )
    }
  }

  const totalAktual = lines.reduce(
    (sum, l) => sum + l.jumlah * l.harga_dibayar,
    0
  )

  return (
    <form onSubmit={handleSubmit}>
      <button
        type="button"
        className="ghost"
        style={{ marginBottom: 10 }}
        onClick={onBack}
      >
        ← Kembali ke Daftar Pesanan
      </button>

      <div className="card" style={{ marginBottom: 12 }}>
        <b>Konfirmasi Belanja · Pesanan #{order.id}</b>

        <div style={{ color: 'var(--mut)', fontSize: 13, marginTop: 2 }}>
          {order.tanggal} · {order.nama_toko}
        </div>
      </div>

      {error && (
        <div className="flow-error" style={{ marginBottom: 10 }}>
          {error}
        </div>
      )}

      {!bolehChecklist && (
        <p className="koki-hint">
          Checklist operasional hanya dapat diubah oleh LOGISTIK.
        </p>
      )}

      <div className="card" style={{ marginBottom: 12 }}>
        {lines.map(l => (
          <div className="conf-item" key={l.id_barang}>
            <label className="conf-check">
              <input
                type="checkbox"
                checked={l.is_checked}
                disabled={busy || !bolehChecklist}
                onChange={() => void handleToggle(l.id_barang)}
              />

              <span className={l.is_checked ? 'shop-done' : ''}>
                {l.nama_barang} ({l.satuan}) · {l.nama_toko}
              </span>
            </label>

            <div className="conf-inputs">
              <label>
                Jumlah aktual ({l.satuan})
                <input
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  step="any"
                  value={l.jumlah}
                  disabled={busy}
                  onChange={e =>
                    updateLine(l.id_barang, {
                      jumlah: Number(e.target.value),
                    })
                  }
                />
              </label>

              <label>
                Harga satuan dibayar
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={l.harga_dibayar}
                  disabled={busy}
                  onChange={e =>
                    updateLine(l.id_barang, {
                      harga_dibayar: Number(e.target.value),
                    })
                  }
                />
              </label>
            </div>
          </div>
        ))}
      </div>

      <div className="card flow-form">
        <label className="flow-field">
          Catatan penerimaan
          <input
            value={catatan}
            onChange={e => setCatatan(e.target.value)}
            disabled={busy}
          />
        </label>

        <div style={{ fontSize: 14 }}>
          Total biaya aktual:{' '}
          <b>Rp {totalAktual.toLocaleString('id-ID')}</b>
        </div>

        <button
          type="submit"
          disabled={busy || !bolehTerima || lines.length === 0}
        >
          {busy ? 'Menyimpan ke Stok…' : 'Konfirmasi & Masuk Stok Gudang'}
        </button>
      </div>
    </form>
  )
}
