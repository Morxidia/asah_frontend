import { useState } from 'react'
import type { FormEvent } from 'react'

import KonfirmasiAksi from './KonfirmasiAksi'
import './KonfirmasiAksi.css'
import KonfirmasiBelanja from './KonfirmasiBelanja'
import PesananDetail from './PesananDetail'
import { angka, qty, tgl } from '../../utils/Format'
import { normalisasiStatus, TIPE_STATUS } from '../../utils/StatusPesanan'
import { namaTokoPesanan } from '../../utils/PesanBelanja'

import type { Role } from '../../auth/role'

import type {
  Barang,
  BarangMasuk,
  BarangMasukBaru,
  FlowItemInput,
  Pesanan as PesananTipe,
  PesananBaru,
  Supplier,
} from '../../types'

import '../Koki/Koki.css'
import './Pesanan.css'

type Props = {
  role: Role
  bahan: Barang[]
  suppliers: Supplier[]
  pesanan: PesananTipe[]
  barangMasuk: BarangMasuk[]
  onBuatPesanan: (p: PesananBaru) => Promise<void>
  onAutoOrder: () => Promise<void>
  onHapusPesanan: (id: number) => Promise<void>
  onTandaiOrdered: (id: number) => Promise<void>
  onTerimaMasuk: (m: BarangMasukBaru) => Promise<void>
}

const todayIso = () => new Date().toISOString().slice(0, 10)

// Saran jumlah: selisih ke batas minimum (minimal sebesar batas minimum bila stok pas di batas).
const jumlahSaran = (b: Barang): number => {
  const kurang = b.min_stok - b.stock
  return Math.max(kurang > 0 ? kurang : b.min_stok, 1)
}

export default function Pesanan({
  role,
  bahan,
  suppliers,
  pesanan,
  barangMasuk,
  onBuatPesanan,
  onHapusPesanan,
  onTandaiOrdered,
  onTerimaMasuk,
}: Props) {
  const bolehBuatPesanan =
    role === 'KOKI' || role === 'MANAJEMEN'

  const bolehHapusPesanan =
    role === 'KOKI' || role === 'MANAJEMEN'

  const [hapusId, setHapusId] = useState<number | null>(null)
  const [autoBuka, setAutoBuka] = useState(false)
  // Pilihan di checklist stok menipis: id barang -> dicentang + jumlah pesan
  const [pilih, setPilih] = useState<Record<number, { on: boolean; jumlah: string }>>({})

  // Manajemen dan Logistik boleh mengonfirmasi penerimaan barang.
  const bolehTerimaBarang = role === 'MANAJEMEN' || role === 'LOGISTIK'

  // Hanya Manajemen yang menandai ordered dan mengirim pesan belanja.
  const bolehKelolaPesanan = role === 'MANAJEMEN'

  const [confirmOrderId, setConfirmOrderId] = useState<number | null>(null)
  const [detailOrderId, setDetailOrderId] = useState<number | null>(null)
  const [tanggal, setTanggal] = useState(todayIso)
  const [catatan, setCatatan] = useState('')
  const [items, setItems] = useState<FlowItemInput[]>(() =>
    bahan[0]
      ? [{
          id_barang: bahan[0].id,
          jumlah: 1,
        }]
      : []
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [formBuka, setFormBuka] = useState(false)
  const [sukses, setSukses] = useState('')

  // Pesanan yang sudah punya catatan penerimaan dianggap selesai,
  // walau data pesanan belum sempat dimuat ulang dari server.
  const sudahDiterima = new Set(
    barangMasuk.map(m => m.id_pesanan).filter((id): id is number => id != null)
  )

  // Status yang ditampilkan selalu salah satu dari: draft, ordered, completed, cancelled.
  const daftarPesanan: PesananTipe[] = pesanan.map(p => {
    const status = normalisasiStatus(p.status)

    return {
      ...p,
      status:
        (status === 'draft' || status === 'ordered') && sudahDiterima.has(p.id)
          ? 'completed'
          : status,
    }
  })

  // Logistik hanya melihat pesanan yang sudah ordered (draft belum untuk dibelanjakan).
  const activeOrders = daftarPesanan.filter(
    p =>
      p.status === 'ordered' ||
      (p.status === 'draft' && role !== 'LOGISTIK')
  )

  const selectedOrder = activeOrders.find(p => p.id === confirmOrderId)
  const detailOrder = activeOrders.find(
    p => p.id === detailOrderId && p.status === 'ordered'
  )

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

    setSukses('')
    void run(async () => {
      await onBuatPesanan({ tanggal, catatan, items })
      setCatatan('')
      setFormBuka(false)
      setSukses('Pesanan tersimpan.')
    }, 'Gagal menyimpan pesanan.')
  }

  if (detailOrder && bolehKelolaPesanan && !selectedOrder) {
    return (
      <PesananDetail
        key={detailOrder.id}
        order={detailOrder}
        bolehKirim={bolehKelolaPesanan}
        onBack={() => setDetailOrderId(null)}
      />
    )
  }

  if (selectedOrder && bolehTerimaBarang) {
    return (
      <KonfirmasiBelanja
        key={selectedOrder.id}
        role={role}
        order={selectedOrder}
        suppliers={suppliers}
        riwayatMasuk={barangMasuk}
        busy={busy}
        onBack={() => setConfirmOrderId(null)}
        onConfirm={async payload => {
          setBusy(true)

          try {
            await onTerimaMasuk(payload)
            setConfirmOrderId(null)
            setDetailOrderId(null)
            setSukses(
              `Pesanan #${payload.id_pesanan} sudah dikonfirmasi, stok bertambah, dan pesanan pindah ke halaman Penerimaan.`
            )
          } finally {
            setBusy(false)
          }
        }}
      />
    )
  }

  if (hapusId !== null) {
    const target = daftarPesanan.find(p => p.id === hapusId)
    return (
      <KonfirmasiAksi
        judul={`Hapus Pesanan #${hapusId}?`}
        labelKonfirmasi="Ya, hapus pesanan"
        bahaya
        busy={busy}
        error={error}
        onBatal={() => { setError(''); setHapusId(null) }}
        onKonfirmasi={() =>
          void run(async () => {
            await onHapusPesanan(hapusId)
            setHapusId(null)
            setSukses(`Pesanan #${hapusId} dihapus.`)
          }, 'Gagal menghapus pesanan')
        }
      >
        <p>Tindakan ini tidak bisa dibatalkan.</p>
        {target && (
          <ul className="ka-daftar">
            {target.items.map(i => (
              <li key={i.id_barang}>
                <span>{i.nama_barang}</span>
                <small>{qty(i.jumlah, i.satuan)}</small>
              </li>
            ))}
          </ul>
        )}
      </KonfirmasiAksi>
    )
  }

  const menipis = bahan.filter(b => b.stock <= b.min_stok)
  const jumlahDipilih = menipis.filter(b => pilih[b.id]?.on).length

  const ringkas = (p: PesananTipe) =>
    p.items.map(i => `${i.nama_barang} ${qty(i.jumlah, i.satuan)}`).join(', ')

  return (
    <>
      {autoBuka && (
        <div className="ka-overlay" onClick={() => !busy && setAutoBuka(false)}>
          <div
            className="card ka-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ka-judul"
            onClick={e => e.stopPropagation()}
          >
            <h3 id="ka-judul">Buat pesanan dari stok menipis</h3>

            {menipis.length === 0 ? (
              <p>Tidak ada bahan yang stoknya menipis.</p>
            ) : (
              <>
                <p>Centang bahan yang mau dipesan dan sesuaikan jumlahnya bila perlu.</p>

                <label className="ka-semua">
                  <input
                    type="checkbox"
                    checked={jumlahDipilih === menipis.length}
                    ref={el => {
                      if (el) el.indeterminate = jumlahDipilih > 0 && jumlahDipilih < menipis.length
                    }}
                    disabled={busy}
                    onChange={e =>
                      setPilih(p =>
                        Object.fromEntries(
                          menipis.map(b => [b.id, { jumlah: p[b.id]?.jumlah ?? String(jumlahSaran(b)), on: e.target.checked }])
                        )
                      )
                    }
                  />
                  <b>Pilih semua ({jumlahDipilih}/{menipis.length})</b>
                </label>

                <ul className="ka-daftar">
                  {menipis.map(b => {
                    const row = pilih[b.id] ?? { on: false, jumlah: String(jumlahSaran(b)) }
                    return (
                      <li key={b.id} className={row.on ? '' : 'ka-off'}>
                        <label className="ka-cek">
                          <input
                            type="checkbox"
                            checked={row.on}
                            disabled={busy}
                            onChange={e => setPilih(p => ({ ...p, [b.id]: { ...row, on: e.target.checked } }))}
                          />
                          <span>
                            {b.nama}
                            <small>stok {angka(b.stock)} / min {qty(b.min_stok, b.satuan)}</small>
                          </span>
                        </label>
                        <span className="ka-jumlah">
                          <input
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="any"
                            value={row.jumlah}
                            disabled={busy || !row.on}
                            aria-label={`Jumlah ${b.nama}`}
                            onChange={e => setPilih(p => ({ ...p, [b.id]: { ...row, jumlah: e.target.value } }))}
                          />
                          {b.satuan}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </>
            )}

            {error && <div className="flow-error">{error}</div>}

            <div className="ka-aksi">
              <button type="button" className="ghost" disabled={busy} onClick={() => setAutoBuka(false)}>
                Batal
              </button>
              <button
                type="button"
                disabled={busy || jumlahDipilih === 0}
                onClick={() => {
                  const terpilih = menipis.filter(b => pilih[b.id]?.on)
                  const itemsBaru = terpilih.map(b => ({ id_barang: b.id, jumlah: Number(pilih[b.id].jumlah) }))
                  if (itemsBaru.some(i => !Number.isFinite(i.jumlah) || i.jumlah <= 0)) {
                    setError('Jumlah setiap bahan yang dicentang harus lebih dari 0.')
                    return
                  }
                  void run(async () => {
                    await onBuatPesanan({
                      tanggal: todayIso(),
                      catatan: 'Dari stok menipis',
                      items: itemsBaru,
                    })
                    setAutoBuka(false)
                    setSukses(`Pesanan dari stok menipis tersimpan (${itemsBaru.length} bahan).`)
                  }, 'Gagal membuat pesanan dari stok menipis.')
                }}
              >
                {busy ? 'Memproses…' : `Buat pesanan (${jumlahDipilih} bahan)`}
              </button>
            </div>
          </div>
        </div>
      )}

      {sukses && (
        <div className="notif-ok" role="status">
          {sukses}
        </div>
      )}

      {bolehBuatPesanan && (
        <>
          <div className="koki-aksi">
            <button
              disabled={busy}
              onClick={() => {
                setSukses('')
                setFormBuka(v => !v)
              }}
            >
              Buat pesanan
            </button>

            <button
              className="ghost"
              disabled={busy}
              onClick={() => {
                setSukses('')
                setError('')
                setPilih(
                  Object.fromEntries(
                    bahan
                      .filter(b => b.stock <= b.min_stok)
                      .map(b => [b.id, { on: true, jumlah: String(jumlahSaran(b)) }])
                  )
                )
                setAutoBuka(true)
              }}
            >
              Buat dari stok menipis
            </button>
          </div>

          {error && (
            <div className="flow-error" style={{ marginBottom: 10 }}>
              {error}
            </div>
          )}

          {formBuka && (
            <form className="card flow-form" onSubmit={submitPesanan}>
              <h3>Pesanan baru</h3>

              <label className="flow-field">
                Tanggal
                <input
                  type="date"
                  value={tanggal}
                  onChange={e => setTanggal(e.target.value)}
                />
              </label>

              <label className="flow-field">
                Catatan (opsional)
                <input
                  value={catatan}
                  onChange={e => setCatatan(e.target.value)}
                  placeholder="Contoh: Belanja pagi"
                />
              </label>

              {items.map((it, idx) => {
                const terpilih = bahan.find(b => b.id === it.id_barang)

                return (
                  <fieldset className="ord-baris" key={`${idx}-${it.id_barang}`}>
                    <legend>Barang {idx + 1}</legend>

                    <label className="flow-field">
                      Nama barang
                      <select
                        value={it.id_barang}
                        onChange={e => {
                          updateRow(idx, { id_barang: Number(e.target.value) })
                        }}
                      >
                        {bahan.map(b => (
                          <option key={b.id} value={b.id}>
                            {b.nama}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="flow-field">
                      Jumlah{terpilih ? ` (${terpilih.satuan})` : ''}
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
                    </label>

                    {items.length > 1 && (
                      <button
                        type="button"
                        className="ghost flow-add-line"
                        onClick={() =>
                          setItems(prev => prev.filter((_, i) => i !== idx))
                        }
                      >
                        Hapus barang
                      </button>
                    )}
                  </fieldset>
                )
              })}

              <button
                type="button"
                className="ghost flow-add-line"
                onClick={addRow}
              >
                Tambah barang lain
              </button>

              <div className="ord-aksi">
                <button
                  type="button"
                  className="ghost"
                  onClick={() => setFormBuka(false)}
                >
                  Batal
                </button>
                <button type="submit" disabled={busy || bahan.length === 0}>
                  {busy ? 'Menyimpan…' : 'Simpan pesanan'}
                </button>
              </div>
            </form>
          )}
        </>
      )}

      {!bolehBuatPesanan && error && (
        <div className="flow-error" style={{ marginBottom: 10 }}>
          {error}
        </div>
      )}

      <h2>Pesanan aktif ({activeOrders.length})</h2>

      <div className="card">
        {activeOrders.length === 0 && (
          <div className="flow-kosong">Tidak ada pesanan aktif.</div>
        )}

        {activeOrders.map(p => (
          <div className="pesrow" key={p.id}>
            <div className="pesrow-atas">
              <b>Pesanan #{p.id}</b>
              <span className={`listrow-tag ${TIPE_STATUS[p.status]}`}>
                {p.status}
              </span>
            </div>
            <div className="pesrow-toko">
              {namaTokoPesanan(p)}
            </div>
            <small>{tgl(p.tanggal)}</small>
            <div className="pesrow-isi">{ringkas(p)}</div>
            <div className="pesrow-aksi">
            {bolehKelolaPesanan && p.status === 'draft' && (
              <button
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    await onTandaiOrdered(p.id)
                    setSukses(
                      `Pesanan #${p.id} ditandai ordered. Tekan "Buka pesanan" untuk mengirim pesan belanja ke Logistik.`
                    )
                  }, 'Gagal mengubah status pesanan.')
                }
              >
                Tandai ordered
              </button>
            )}
            {bolehKelolaPesanan && p.status === 'ordered' && (
              <button
                disabled={busy}
                onClick={() => {
                  setSukses('')
                  setDetailOrderId(p.id)
                }}
              >
                Buka pesanan
              </button>
            )}
            {role === 'LOGISTIK' && p.status === 'ordered' && (
              <button
                disabled={busy}
                onClick={() => {
                  setSukses('')
                  setConfirmOrderId(p.id)
                }}
              >
                Penerimaan pesanan
              </button>
            )}
            {!bolehKelolaPesanan && p.status === 'draft' && (
              <small>Draft: menunggu Manajemen mengubah ke ordered.</small>
            )}
            {bolehHapusPesanan && (role === 'MANAJEMEN' || p.status === 'draft') && (
              <button
                className="ghost"
                disabled={busy}
                onClick={() => {
                  setSukses('')
                  setError('')
                  setHapusId(p.id)
                }}
              >
                Hapus
              </button>
            )}
            </div>
          </div>
        ))}
      </div>

      <p className="koki-hint">
        Pesanan yang sudah diterima tercatat di riwayat halaman Penerimaan.
      </p>
    </>
  )
}