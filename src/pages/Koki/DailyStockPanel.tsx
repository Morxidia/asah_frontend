import { useState } from 'react'
import type { FormEvent } from 'react'

import ListRow from '../../components/ListRow/ListRow'
import BahanForm from '../../components/BahanForm/BahanForm'
import FlowItemsEditor from './FlowItemsEditor'

import type {
  Barang,
  BarangBaru,
  BarangDigunakan,
  BarangDigunakanBaru,
  BarangMasuk,
  BarangMasukBaru,
  FlowItemInput,
  Pesanan,
  PesananBaru,
  Supplier,
} from '../../types'

import type { Role } from '../../auth/role'

type DailyTab = 'stok' | 'masuk' | 'dipakai'

type Props = {
  role: Role
  bahan: Barang[]
  suppliers: Supplier[]
  pesanan: Pesanan[]
  barangMasuk: BarangMasuk[]
  barangDigunakan: BarangDigunakan[]
  busy: boolean
  onBusy: (b: boolean) => void
  onError: (msg: string) => void
  onTambahBarang: (b: BarangBaru) => Promise<void>
  onBuatPesanan: (p: PesananBaru) => Promise<void>
  onTerimaMasuk: (m: BarangMasukBaru) => Promise<void>
  onCatatDipakai: (d: BarangDigunakanBaru) => Promise<void>
}

const todayIso = () => new Date().toISOString().slice(0, 10)

export default function DailyStockPanel({
  role,
  bahan,
  suppliers,
  pesanan,
  barangMasuk,
  barangDigunakan,
  busy,
  onBusy,
  onError,
  onTambahBarang,
  onBuatPesanan,
  onTerimaMasuk,
  onCatatDipakai,
}: Props) {
  const [sub, setSub] = useState<DailyTab>('stok')
  const [formBarang, setFormBarang] = useState(false)

  const [masukTokoId, setMasukTokoId] = useState<number>(
    suppliers[0]?.id ?? 0
  )
  const [masukTanggal, setMasukTanggal] = useState(todayIso)
  const [masukCatatan, setMasukCatatan] = useState('')
  const [masukItems, setMasukItems] = useState<FlowItemInput[]>(
    bahan[0] ? [{ id_barang: bahan[0].id, jumlah: 1 }] : []
  )

  const [pakaiTanggal, setPakaiTanggal] = useState(todayIso)
  const [pakaiCatatan, setPakaiCatatan] = useState('')
  const [pakaiItems, setPakaiItems] = useState<FlowItemInput[]>(
    bahan[0] ? [{ id_barang: bahan[0].id, jumlah: 1 }] : []
  )

  const pendingBarangIds = new Set(
    pesanan
      .filter(p => p.status === 'ordered' || p.status === 'draft')
      .flatMap(p => p.items.map(i => i.id_barang))
  )

  const quickOrder = async (b: Barang) => {
    const tokoId = b.toko[0]?.id ?? suppliers[0]?.id

    if (!tokoId) {
      return onError('Hubungkan barang ini ke toko terlebih dahulu.')
    }

    onError('')
    onBusy(true)

    try {
      await onBuatPesanan({
        id_toko: tokoId,
        tanggal: todayIso(),
        catatan: `Restock ${b.nama}`,
        items: [
          {
            id_barang: b.id,
            jumlah: Math.max(Math.ceil(b.min_stok - b.stock), 1),
          },
        ],
      })
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'Gagal membuat pesanan.'
      )
    } finally {
      onBusy(false)
    }
  }

  const submitMasuk = async (e: FormEvent) => {
    e.preventDefault()

    if (role !== 'MANAJEMEN') {
      onError('Anda tidak memiliki izin mencatat barang masuk di Stok Harian.')
      return
    }

    const idToko = masukTokoId || suppliers[0]?.id

    if (!idToko) {
      return onError('Pilih toko terlebih dahulu.')
    }

    onError('')
    onBusy(true)

    try {
      await onTerimaMasuk({
        id_toko: idToko,
        tanggal: masukTanggal,
        catatan: masukCatatan,
        items: masukItems,
      })

      setMasukCatatan('')
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Gagal mencatat barang masuk.'
      )
    } finally {
      onBusy(false)
    }
  }

  const submitPakai = async (e: FormEvent) => {
    e.preventDefault()
    onError('')
    onBusy(true)

    try {
      await onCatatDipakai({
        tanggal: pakaiTanggal,
        catatan: pakaiCatatan,
        items: pakaiItems,
      })

      setPakaiCatatan('')
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Gagal mencatat pemakaian barang.'
      )
    } finally {
      onBusy(false)
    }
  }

  if (formBarang && role === 'MANAJEMEN') {
    return (
      <BahanForm
        suppliers={suppliers}
        namaAda={bahan.map(b => b.nama)}
        onBatal={() => setFormBarang(false)}
        onSimpan={async b => {
          await onTambahBarang(b)
          setFormBarang(false)
        }}
      />
    )
  }

  return (
    <>
      <div
        className="koki-subtabs"
        role="tablist"
        aria-label="Stok harian"
      >
        <button
          className={sub === 'stok' ? 'act' : ''}
          onClick={() => setSub('stok')}
        >
          Stok Gudang
        </button>

        {role === 'MANAJEMEN' && (
          <button
            className={sub === 'masuk' ? 'act' : ''}
            onClick={() => setSub('masuk')}
          >
            Stok Masuk (+)
          </button>
        )}

        <button
          className={sub === 'dipakai' ? 'act' : ''}
          onClick={() => setSub('dipakai')}
        >
          Dipakai (-)
        </button>
      </div>

      {sub === 'stok' && (
        <>
          <div className="koki-bar">
            <p className="koki-hint">
              Pantau stok gudang harian dan buat pesanan saat menipis.
            </p>

            {role === 'MANAJEMEN' && (
              <button onClick={() => setFormBarang(true)}>
                + Tambah
              </button>
            )}
          </div>

          <div className="card">
            {bahan.map(b => {
              const menipis = b.stock <= b.min_stok
              const sudahDipesan = pendingBarangIds.has(b.id)
              const tokoNama =
                b.toko.map(t => t.nama).join(', ') || 'Belum ada toko'

              return (
                <ListRow
                  key={b.id}
                  judul={b.nama}
                  sub={`${tokoNama} · ${b.stock}/${b.min_stok} ${b.satuan}`}
                  tag={menipis ? 'Menipis' : 'Aman'}
                  tipe={menipis ? 'bad' : 'ok'}
                >
                  {menipis && (
                    <button
                      className={sudahDipesan ? 'ghost' : ''}
                      disabled={sudahDipesan || busy}
                      onClick={() => quickOrder(b)}
                    >
                      {sudahDipesan ? 'Dipesan ✓' : 'Pesan'}
                    </button>
                  )}
                </ListRow>
              )
            })}
          </div>
        </>
      )}

      {sub === 'masuk' && role === 'MANAJEMEN' && (
        <>
          <form className="card flow-form" onSubmit={submitMasuk}>
            <h3>Catat Barang Masuk Langsung (+ Stok)</h3>

            <div className="flow-grid">
              <label className="flow-field">
                Toko / Supplier
                <select
                  value={masukTokoId || suppliers[0]?.id || ''}
                  onChange={e => setMasukTokoId(Number(e.target.value))}
                >
                  {suppliers.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.nama}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flow-field">
                Tanggal
                <input
                  type="date"
                  value={masukTanggal}
                  onChange={e => setMasukTanggal(e.target.value)}
                />
              </label>
            </div>

            <label className="flow-field">
              Catatan
              <input
                value={masukCatatan}
                onChange={e => setMasukCatatan(e.target.value)}
                placeholder="Contoh: Pengiriman langsung"
              />
            </label>

            <div className="flow-field">
              <span>List Barang Masuk</span>
              <FlowItemsEditor
                barang={bahan}
                items={masukItems}
                onChange={setMasukItems}
              />
            </div>

            <button
              type="submit"
              disabled={busy || bahan.length === 0}
            >
              {busy ? 'Menyimpan…' : 'Catat Barang Masuk'}
            </button>
          </form>

          <h2>Riwayat Barang Masuk</h2>

          <div className="card">
            {barangMasuk.length === 0 && (
              <div className="flow-kosong">
                Belum ada barang masuk.
              </div>
            )}

            {barangMasuk.map(m => (
              <ListRow
                key={m.id}
                judul={`Masuk #${m.id} · ${m.nama_toko}${m.id_pesanan ? ` (Pesanan #${m.id_pesanan})` : ''}`}
                sub={`${m.tanggal} · ${m.items.map(i => `${i.nama_barang} (+${i.jumlah} ${i.satuan})`).join(', ')}`}
                tag="Masuk"
                tipe="ok"
              />
            ))}
          </div>
        </>
      )}

      {sub === 'dipakai' && (
        <>
          <form className="card flow-form" onSubmit={submitPakai}>
            <h3>Catat Pemakaian Dapur Harian (- Stok)</h3>

            <div className="flow-grid">
              <label className="flow-field">
                Tanggal
                <input
                  type="date"
                  value={pakaiTanggal}
                  onChange={e => setPakaiTanggal(e.target.value)}
                />
              </label>

              <label className="flow-field">
                Catatan
                <input
                  value={pakaiCatatan}
                  onChange={e => setPakaiCatatan(e.target.value)}
                  placeholder="Contoh: Masak makan malam"
                />
              </label>
            </div>

            <div className="flow-field">
              <span>List Barang Diambil / Digunakan</span>
              <FlowItemsEditor
                barang={bahan}
                items={pakaiItems}
                onChange={setPakaiItems}
                showAvailable
              />
            </div>

            <button
              type="submit"
              disabled={busy || bahan.length === 0}
            >
              {busy ? 'Menyimpan…' : 'Catat Pemakaian'}
            </button>
          </form>

          <h2>Riwayat Dapur Harian</h2>

          <div className="card">
            {barangDigunakan.length === 0 && (
              <div className="flow-kosong">
                Belum ada catatan dapur.
              </div>
            )}

            {barangDigunakan.map(d => (
              <ListRow
                key={d.id}
                judul={`Dapur #${d.id} · ${d.tanggal}`}
                sub={`${d.catatan ? `${d.catatan} · ` : ''}${d.items.map(i => `${i.nama_barang} (-${i.jumlah} ${i.satuan})`).join(', ')}`}
                tag="Keluar"
                tipe="warn"
              />
            ))}
          </div>
        </>
      )}
    </>
  )
}
