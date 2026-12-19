import { useState } from 'react'
import type { FormEvent } from 'react'

import ListRow from '../../components/ListRow/ListRow'
import BahanForm from '../../components/BahanForm/BahanForm'
import StokRow from '../../components/StokRow/StokRow'
import { qty, statusStok, tgl } from '../../utils/Format'
import { normalisasiStatus } from '../../utils/StatusPesanan'
import BahanDetail from './BahanDetail'
import FlowItemsEditor from './FlowItemsEditor'

import type {
  Barang,
  BarangBaru,
  BarangDigunakan,
  BarangDigunakanBaru,
  FlowItemInput,
  Pesanan,
  PesananBaru,
  Supplier,
} from '../../types'

import type { Role } from '../../auth/role'

type DailyTab = 'stok' | 'dipakai'

type Props = {
  role: Role
  bahan: Barang[]
  suppliers: Supplier[]
  pesanan: Pesanan[]
  barangDigunakan: BarangDigunakan[]
  busy: boolean
  onBusy: (b: boolean) => void
  onError: (msg: string) => void
  onTambahBarang: (b: BarangBaru) => Promise<void>
  onBuatPesanan: (p: PesananBaru) => Promise<void>
  onCatatDipakai: (d: BarangDigunakanBaru) => Promise<void>
}

const todayIso = () => new Date().toISOString().slice(0, 10)

export default function DailyStockPanel({
  role,
  bahan,
  suppliers,
  pesanan,
  barangDigunakan,
  busy,
  onBusy,
  onError,
  onTambahBarang,
  onBuatPesanan,
  onCatatDipakai,
}: Props) {
  const [sub, setSub] = useState<DailyTab>('stok')
  const [formBarang, setFormBarang] = useState(false)
  const [detailId, setDetailId] = useState<number | null>(null)
  const [sukses, setSukses] = useState('')

  const [pakaiTanggal, setPakaiTanggal] = useState(todayIso)
  const [pakaiCatatan, setPakaiCatatan] = useState('')
  const [pakaiItems, setPakaiItems] = useState<FlowItemInput[]>(
    bahan[0] ? [{ id_barang: bahan[0].id, jumlah: 1 }] : []
  )

  const pendingBarangIds = new Set(
    pesanan
      .filter(p => {
        const status = normalisasiStatus(p.status)
        return status === 'ordered' || status === 'draft'
      })
      .flatMap(p => p.items.map(i => i.id_barang))
  )

  const quickOrder = async (b: Barang) => {
    onError('')
    onBusy(true)

    try {
      await onBuatPesanan({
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

  const submitPakai = async (e: FormEvent) => {
    e.preventDefault()
    onError('')
    setSukses('')
    onBusy(true)

    try {
      await onCatatDipakai({
        tanggal: pakaiTanggal,
        catatan: pakaiCatatan,
        items: pakaiItems,
      })

      setPakaiCatatan('')
      setSukses('Pemakaian tersimpan. Stok sudah dikurangi.')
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

  const bahanDetail = detailId === null ? undefined : bahan.find(b => b.id === detailId)

  if (bahanDetail) {
    return (
      <BahanDetail
        key={bahanDetail.id}
        bahan={bahanDetail}
        onKembali={() => setDetailId(null)}
      />
    )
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
          onClick={() => { setSub('stok'); setSukses('') }}
        >
          Stok Gudang
        </button>

        <button
          className={sub === 'dipakai' ? 'act' : ''}
          onClick={() => { setSub('dipakai'); setSukses('') }}
        >
          Dipakai
        </button>
      </div>

      {sukses && (
        <div className="notif-ok" role="status">
          {sukses}
        </div>
      )}

      {sub === 'stok' && (
        <>
          <div className="koki-aksi kecil">
            <button onClick={() => { setSub('dipakai'); setSukses('') }}>
              Catat pemakaian
            </button>

            {role === 'MANAJEMEN' && (
              <button className="ghost" onClick={() => setFormBarang(true)}>
                Tambah bahan
              </button>
            )}
          </div>

          <div className="card">
            <div className="stok-head" aria-hidden="true">
              <span>Bahan</span>
              <span>Tersedia</span>
              <span>Minimum</span>
              <span>Status</span>
              <span />
            </div>

            {bahan.length === 0 && (
              <div className="flow-kosong">Belum ada bahan.</div>
            )}

            {bahan.map(b => {
              const status = statusStok(b.stock, b.min_stok)
              const menipis = status.tipe !== 'ok'
              const sudahDipesan = pendingBarangIds.has(b.id)
              const kurang = Math.max(Math.ceil(b.min_stok - b.stock), 1)

              return (
                <StokRow
                  key={b.id}
                  nama={b.nama}
                  tersedia={qty(b.stock, b.satuan)}
                  minimum={qty(b.min_stok, b.satuan)}
                  status={status}
                  onBuka={() => {
                    setDetailId(b.id)
                    window.scrollTo({ top: 0 })
                  }}
                >
                  {menipis && (
                    <button
                      className={sudahDipesan ? 'outline' : 'ghost'}
                      disabled={sudahDipesan || busy}
                      onClick={() => quickOrder(b)}
                    >
                      {sudahDipesan ? 'Sudah dipesan' : `Pesan ${qty(kurang, b.satuan)}`}
                    </button>
                  )}
                </StokRow>
              )
            })}
          </div>
        </>
      )}

      {sub === 'dipakai' && (
        <>
          <form className="card flow-form" onSubmit={submitPakai}>
            <h3>Catat pemakaian</h3>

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
                Catatan (opsional)
                <input
                  value={pakaiCatatan}
                  onChange={e => setPakaiCatatan(e.target.value)}
                  placeholder="Contoh: Masak makan malam"
                />
              </label>
            </div>

            <div className="flow-field">
              <span>Barang yang dipakai</span>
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
              {busy ? 'Menyimpan…' : 'Simpan pemakaian'}
            </button>
          </form>

          <h2>Riwayat pemakaian</h2>

          <div className="card">
            {barangDigunakan.length === 0 && (
              <div className="flow-kosong">
                Belum ada catatan pemakaian.
              </div>
            )}

            {barangDigunakan.map(d => (
              <ListRow
                key={d.id}
                judul={tgl(d.tanggal)}
                sub={`${d.catatan ? `${d.catatan} · ` : ''}${d.items.map(i => `${i.nama_barang} ${qty(i.jumlah, i.satuan)}`).join(', ')}`}
              />
            ))}
          </div>
        </>
      )}
    </>
  )
}