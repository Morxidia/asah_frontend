import { useState } from 'react'
import type { FormEvent } from 'react'

import ListRow from '../../components/ListRow/ListRow'
import KonfirmasiBelanja from './KonfirmasiBelanja'
import PesananDetail from './PesananDetail'
import RiwayatPesanan from './RiwayatPesanan'
import { qty, tgl } from '../../utils/Format'
import { normalisasiStatus, TIPE_STATUS } from '../../utils/StatusPesanan'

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

const BATAS_RIWAYAT = 5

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

export default function Pesanan({
  role,
  bahan,
  suppliers,
  pesanan,
  barangMasuk,
  onBuatPesanan,
  onAutoOrder,
  onHapusPesanan,
  onTandaiOrdered,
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
          id_toko: bahan[0].toko[0]?.id ?? suppliers[0]?.id ?? null,
          jumlah: 1,
        }]
      : []
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [formBuka, setFormBuka] = useState(false)
  const [lihatRiwayat, setLihatRiwayat] = useState(false)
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

  const pastOrders = daftarPesanan.filter(
    p => p.status === 'completed' || p.status === 'cancelled'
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

    setSukses('')
    void run(async () => {
      await onBuatPesanan({ tanggal, catatan, items })
      setCatatan('')
      setFormBuka(false)
      setSukses('Pesanan tersimpan.')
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

  const ringkas = (p: PesananTipe) =>
    p.items.map(i => `${i.nama_barang} ${qty(i.jumlah, i.satuan)}`).join(', ')

  const jumlahToko = (p: PesananTipe) =>
    new Set(p.items.map(i => i.id_toko ?? p.id_toko)).size

  return (
    <>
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
                void run(async () => {
                  await onAutoOrder()
                  setSukses('Pesanan dari stok menipis tersimpan.')
                }, 'Gagal buat pesanan otomatis.')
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
                            {b.nama}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="flow-field">
                      Toko tujuan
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
                        {suppliers.map(sp => (
                          <option key={sp.id} value={sp.id}>
                            {sp.nama}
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
              {jumlahToko(p) > 1 ? 'Multi-toko' : p.nama_toko}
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
                onClick={() => hapus(p.id)}
              >
                Hapus
              </button>
            )}
            </div>
          </div>
        ))}
      </div>

      {pastOrders.length > 0 && (
        <>
          <h2>Riwayat pesanan</h2>

          <div className="card">
            {pastOrders.slice(0, BATAS_RIWAYAT).map(p => (
              <ListRow
                key={p.id}
                judul={`Pesanan #${p.id} · ${jumlahToko(p) > 1 ? 'Multi-toko' : p.nama_toko}`}
                sub={`${tgl(p.tanggal)} · ${ringkas(p)}`}
                tag={p.status}
                tipe={TIPE_STATUS[p.status]}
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