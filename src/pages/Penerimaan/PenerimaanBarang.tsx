import { useState } from 'react'
import type { FormEvent } from 'react'

import ListRow from '../../components/ListRow/ListRow'
import FlowItemsEditor from '../Koki/FlowItemsEditor'
import RiwayatPenerimaan from './RiwayatPenerimaan'

import type {
  Barang,
  BarangMasuk,
  BarangMasukBaru,
  FlowItemInput,
  Supplier,
} from '../../types'

import '../Koki/Koki.css'

const BATAS_RIWAYAT = 5

type Props = {
  bahan: Barang[]
  suppliers: Supplier[]
  barangMasuk: BarangMasuk[]
  onTerimaMasuk: (data: BarangMasukBaru) => Promise<void>
}

const todayIso = () => new Date().toISOString().slice(0, 10)

export default function PenerimaanBarang({
  bahan,
  suppliers,
  barangMasuk,
  onTerimaMasuk,
}: Props) {
  const [tokoId, setTokoId] = useState(suppliers[0]?.id ?? 0)
  const [tanggal, setTanggal] = useState(todayIso)
  const [catatan, setCatatan] = useState('')
  const [items, setItems] = useState<FlowItemInput[]>(
    bahan[0] ? [{ id_barang: bahan[0].id, jumlah: 1 }] : []
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sukses, setSukses] = useState('')
  const [lihatRiwayat, setLihatRiwayat] = useState(false)

  // Kalau daftar kosong tapi bahan sudah ada, tampilkan satu baris bawaan
  const itemsAktif: FlowItemInput[] =
    items.length === 0 && bahan.length > 0
      ? [{ id_barang: bahan[0].id, jumlah: 1 }]
      : items

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setSukses('')

    const selectedToko = tokoId || suppliers[0]?.id

    if (!selectedToko) {
      setError('Pilih supplier terlebih dahulu.')
      return
    }

    if (itemsAktif.length === 0) {
      setError('Tambahkan minimal satu barang.')
      return
    }

    if (itemsAktif.some(i => !i.jumlah || i.jumlah <= 0)) {
      setError('Jumlah barang harus lebih dari 0.')
      return
    }

    setBusy(true)

    try {
      await onTerimaMasuk({
        id_toko: selectedToko,
        tanggal,
        catatan,
        items: itemsAktif,
      })

      setCatatan('')
      setItems(bahan[0] ? [{ id_barang: bahan[0].id, jumlah: 1 }] : [])
      setSukses('Penerimaan barang berhasil dicatat dan stok gudang diperbarui.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal mencatat penerimaan barang.'
      )
    } finally {
      setBusy(false)
    }
  }

  if (lihatRiwayat) {
    return (
      <RiwayatPenerimaan
        riwayat={barangMasuk}
        onBack={() => setLihatRiwayat(false)}
      />
    )
  }

  return (
    <>
      <h2>Penerimaan Barang</h2>
      <p className="koki-hint">
        Catat barang yang diterima dari supplier dan perbarui stok gudang.
      </p>

      {error && (
        <div className="flow-error" style={{ marginBottom: 10 }}>
          {error}
        </div>
      )}

      {sukses && (
        <div className="card" style={{ marginBottom: 10 }}>
          {sukses}
        </div>
      )}

      <form className="card flow-form" onSubmit={submit}>
        <h3>Catat Penerimaan Baru</h3>

        <div className="flow-grid">
          <label className="flow-field">
            Supplier
            <select
              value={tokoId || suppliers[0]?.id || ''}
              onChange={e => setTokoId(Number(e.target.value))}
              disabled={busy}
            >
              {suppliers.map(s => (
                <option key={s.id} value={s.id}>
                  {s.nama}
                </option>
              ))}
            </select>
          </label>

          <label className="flow-field">
            Tanggal Penerimaan
            <input
              type="date"
              value={tanggal}
              onChange={e => setTanggal(e.target.value)}
              disabled={busy}
            />
          </label>
        </div>

        <label className="flow-field">
          Catatan
          <input
            value={catatan}
            onChange={e => setCatatan(e.target.value)}
            placeholder="Contoh: Pengiriman pagi dalam kondisi baik"
            disabled={busy}
          />
        </label>

        <div className="flow-field">
          <span>Daftar Barang Diterima</span>
          <FlowItemsEditor
            barang={bahan}
            items={itemsAktif}
            onChange={setItems}
          />
        </div>

        <button
          type="submit"
          disabled={busy || bahan.length === 0 || suppliers.length === 0}
        >
          {busy ? 'Menyimpan...' : 'Konfirmasi Penerimaan Barang'}
        </button>
      </form>

      <h2>Riwayat Penerimaan Barang</h2>

      <div className="card">
        {barangMasuk.length === 0 && (
          <div className="flow-kosong">
            Belum ada riwayat penerimaan barang.
          </div>
        )}

        {barangMasuk.slice(0, BATAS_RIWAYAT).map(m => (
          <ListRow
            key={m.id}
            judul={`Penerimaan #${m.id} · ${m.nama_toko}`}
            sub={`${m.tanggal} · ${m.items.map(i =>
              `${i.nama_barang} (+${i.jumlah} ${i.satuan})`
            ).join(', ')}`}
            tag="Diterima"
            tipe="ok"
          />
        ))}

        {barangMasuk.length > BATAS_RIWAYAT && (
          <button
            type="button"
            className="ghost"
            style={{ width: '100%', marginTop: 12 }}
            onClick={() => setLihatRiwayat(true)}
          >
            Lihat semua riwayat ({barangMasuk.length})
          </button>
        )}
      </div>
    </>
  )
}