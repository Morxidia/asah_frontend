import { useState } from 'react'
import type { FormEvent } from 'react'

import ListRow from '../../components/ListRow/ListRow'
import KonfirmasiBelanja from './KonfirmasiBelanja'
import RiwayatPesanan from './RiwayatPesanan'

import type { Role } from '../../auth/role'

import type {
  Barang,
  BarangMasukBaru,
  FlowItemInput,
  Pesanan as PesananTipe,
  PesananBaru,
  Supplier,
} from '../../types'

import '../Koki/Koki.css'
import './Pesanan.css'

const BATAS_RIWAYAT = 5

type Props = {
  role: Role
  bahan: Barang[]
  suppliers: Supplier[]
  pesanan: PesananTipe[]
  onBuatPesanan: (p: PesananBaru) => Promise<void>
  onAutoOrder: () => Promise<void>
  onHapusPesanan: (id: number) => Promise<void>
  onToggleItemCheck: (idPesanan: number, idBarang: number) => Promise<void>
  onTerimaMasuk: (m: BarangMasukBaru) => Promise<void>
}

const todayIso = () => new Date().toISOString().slice(0, 10)

export default function Pesanan({
  role,
  bahan,
  suppliers,
  pesanan,
  onBuatPesanan,
  onAutoOrder,
  onHapusPesanan,
  onToggleItemCheck,
  onTerimaMasuk,
}: Props) {
  const bolehBuatPesanan =
    role === 'KOKI' || role === 'MANAJEMEN'

  const bolehHapusPesanan =
    role === 'KOKI' || role === 'MANAJEMEN'

  const hapus = (id: number) => {
    if (!window.confirm(`Hapus Pesanan #${id}? Tindakan ini tidak bisa dibatalkan.`)) {
      return
    }

    void run(() => onHapusPesanan(id), 'Gagal menghapus pesanan')
  }

  const bolehTerimaBarang =
    role === 'LOGISTIK' || role === 'MANAJEMEN'

  const [confirmOrderId, setConfirmOrderId] = useState<number | null>(null)
  const [tanggal, setTanggal] = useState(todayIso)
  const [catatan, setCatatan] = useState('')
  const [items, setItems] = useState<FlowItemInput[]>(() =>
    bahan[0]
      ? [{
          id_barang: bahan[0].id,
          id_toko: bahan[0].toko[0]?.id ?? suppliers[0]?.id ?? null,
          jumlah: 1,
        }]
      : []
  )
  const [lihatRiwayat, setLihatRiwayat] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const activeOrders = pesanan.filter(
    p => p.status === 'ordered' || p.status === 'draft'
  )

  const pastOrders = pesanan.filter(
    p => p.status === 'completed' || p.status === 'cancelled'
  )

  const selectedOrder = activeOrders.find(p => p.id === confirmOrderId)

  const run = async (fn: () => Promise<void>, fallback: string) => {
    setError('')
    setBusy(true)

    try {
      await fn()
    } catch (err) {
      setError(err instanceof Error ? err.message : fallback)
    } finally {
      setBusy(false)
    }
  }

  const addRow = () => {
    const used = new Set(items.map(i => i.id_barang))
    const candidate = bahan.find(b => !used.has(b.id)) ?? bahan[0]

    if (!candidate) return

    setItems(prev => [
      ...prev,
      {
        id_barang: candidate.id,
        id_toko: candidate.toko[0]?.id ?? suppliers[0]?.id ?? null,
        jumlah: 1,
      },
    ])
  }

  const updateRow = (idx: number, patch: Partial<FlowItemInput>) => {
    setItems(prev =>
      prev.map((row, i) => (i === idx ? { ...row, ...patch } : row))
    )
  }

  const submitPesanan = (e: FormEvent) => {
    e.preventDefault()

    if (!bolehBuatPesanan) {
      setError('Anda tidak memiliki izin membuat pesanan.')
      return
    }

    if (items.length === 0) {
      setError('Tambahkan minimal satu barang.')
      return
    }

    void run(async () => {
      await onBuatPesanan({ tanggal, catatan, items })
      setCatatan('')
    }, 'Gagal menyimpan pesanan.')
  }

  if (lihatRiwayat) {
    return (
      <RiwayatPesanan
        riwayat={pastOrders}
        onBack={() => setLihatRiwayat(false)}
      />
    )
  }

  if (selectedOrder && bolehTerimaBarang) {
    return (
      <KonfirmasiBelanja
        role={role}
        order={selectedOrder}
        suppliers={suppliers}
        busy={busy}
        onBack={() => setConfirmOrderId(null)}
        onToggleCheck={onToggleItemCheck}
        onConfirm={async payload => {
          setBusy(true)

          try {
            await onTerimaMasuk(payload)
            setConfirmOrderId(null)
          } finally {
            setBusy(false)
          }
        }}
      />
    )
  }

  return (
    <>
      {bolehBuatPesanan && (
        <>
          <div className="ord-bar">
            <p>
              Buat pesanan belanja (bisa campur beberapa toko dalam 1 pesanan).
            </p>

            <button
              disabled={busy}
              onClick={() =>
                void run(onAutoOrder, 'Gagal buat pesanan otomatis.')
              }
            >
              + Dari Stok Menipis
            </button>
          </div>

          {error && (
            <div className="flow-error" style={{ marginBottom: 10 }}>
              {error}
            </div>
          )}

          <form className="card flow-form" onSubmit={submitPesanan}>
            <h3>Buat Pesanan Baru</h3>

            <div className="flow-grid">
              <label className="flow-field">
                Tanggal
                <input
                  type="date"
                  value={tanggal}
                  onChange={e => setTanggal(e.target.value)}
                />
              </label>

              <label className="flow-field">
                Catatan
                <input
                  value={catatan}
                  onChange={e => setCatatan(e.target.value)}
                  placeholder="Contoh: Belanja pagi"
                />
              </label>
            </div>

            <div className="flow-field">
              <span>Barang &amp; Toko Tujuan</span>

              <div className="flow-items">
                {items.map((it, idx) => (
                  <div
                    className="ord-row"
                    key={`${idx}-${it.id_barang}`}
                  >
                    <select
                      value={it.id_barang}
                      onChange={e => {
                        const idBarang = Number(e.target.value)
                        const b = bahan.find(x => x.id === idBarang)

                        updateRow(idx, {
                          id_barang: idBarang,
                          id_toko:
                            b?.toko[0]?.id ??
                            it.id_toko ??
                            suppliers[0]?.id ??
                            null,
                        })
                      }}
                    >
                      {bahan.map(b => (
                        <option key={b.id} value={b.id}>
                          {b.nama} ({b.satuan})
                        </option>
                      ))}
                    </select>

                    <select
                      value={it.id_toko ?? ''}
                      onChange={e =>
                        updateRow(idx, {
                          id_toko: e.target.value
                            ? Number(e.target.value)
                            : null,
                        })
                      }
                    >
                      {suppliers.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.nama}
                        </option>
                      ))}
                    </select>

                    <input
                      type="number"
                      inputMode="decimal"
                      min="0.01"
                      step="any"
                      value={it.jumlah}
                      onChange={e =>
                        updateRow(idx, { jumlah: Number(e.target.value) })
                      }
                    />

                    {items.length > 1 && (
                      <button
                        type="button"
                        className="ghost flow-del"
                        onClick={() =>
                          setItems(prev =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        aria-label="Hapus baris"
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}

                <button
                  type="button"
                  className="ghost flow-add-line"
                  onClick={addRow}
                >
                  + Tambah barang
                </button>
              </div>
            </div>

            <button type="submit" disabled={busy || bahan.length === 0}>
              {busy ? 'Menyimpan…' : 'Simpan Pesanan'}
            </button>
          </form>
        </>
      )}

      {!bolehBuatPesanan && (
        <p className="koki-hint">
          Daftar pesanan belanja. Pilih pesanan untuk melihat checklist dan
          melakukan penerimaan barang.
        </p>
      )}

      {error && (
        <div className="flow-error" style={{ marginBottom: 10 }}>
          {error}
        </div>
      )}

      <h2>Pesanan Aktif</h2>

      <div className="card">
        {activeOrders.length === 0 && (
          <div className="flow-kosong">Tidak ada pesanan aktif.</div>
        )}

        {activeOrders.map(p => (
          <ListRow
            key={p.id}
            judul={`Pesanan #${p.id} · ${p.nama_toko}`}
            sub={`${p.tanggal} · ${p.items.map(i =>
              `${i.nama_barang} (${i.jumlah} ${i.satuan})`
            ).join(', ')}`}
            tag={`${p.items.filter(i => i.is_checked).length}/${p.items.length}`}
            tipe="warn"
          >
            {bolehTerimaBarang && (
              <button
                disabled={busy}
                onClick={() => setConfirmOrderId(p.id)}
              >
                Buka Penerimaan
              </button>
            )}
            {bolehHapusPesanan && (
              <button
                className="ghost"
                disabled={busy}
                onClick={() => hapus(p.id)}
              >
                Hapus
              </button>
            )}
          </ListRow>
        ))}
      </div>

      {pastOrders.length > 0 && (
        <>
          <h2>Riwayat Pesanan Selesai</h2>

          <div className="card">
            {pastOrders.slice(0, BATAS_RIWAYAT).map(p => (
              <ListRow
                key={p.id}
                judul={`Pesanan #${p.id} · ${p.nama_toko}`}
                sub={`${p.tanggal} · ${p.items.map(i =>
                  `${i.nama_barang} (${i.jumlah} ${i.satuan})`
                ).join(', ')}`}
                tag={p.status === 'completed' ? 'Selesai' : 'Dibatalkan'}
                tipe={p.status === 'completed' ? 'ok' : 'warn'}
              />
            ))}

            {pastOrders.length > BATAS_RIWAYAT && (
              <button
                className="ghost"
                style={{ width: '100%', marginTop: 12 }}
                onClick={() => setLihatRiwayat(true)}
              >
                Lihat semua riwayat ({pastOrders.length})
              </button>
            )}
          </div>
        </>
      )}
    </>
  )
}