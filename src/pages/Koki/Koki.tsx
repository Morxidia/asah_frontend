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
import './Koki.css'

type SubTab = 'stok' | 'pesanan' | 'masuk' | 'dipakai'

type Props = {
  bahan: Barang[]
  suppliers: Supplier[]
  pesanan: Pesanan[]
  barangMasuk: BarangMasuk[]
  barangDigunakan: BarangDigunakan[]
  onTambahBarang: (b: BarangBaru) => Promise<void>
  onBuatPesanan: (p: PesananBaru) => Promise<void>
  onTerimaMasuk: (m: BarangMasukBaru) => Promise<void>
  onCatatDipakai: (d: BarangDigunakanBaru) => Promise<void>
}

const todayIso = () => new Date().toISOString().slice(0, 10)

export default function Koki({
  bahan,
  suppliers,
  pesanan,
  barangMasuk,
  barangDigunakan,
  onTambahBarang,
  onBuatPesanan,
  onTerimaMasuk,
  onCatatDipakai,
}: Props) {
  const [sub, setSub] = useState<SubTab>('stok')
  const [formBarang, setFormBarang] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // Pesanan form state
  const [orderTokoId, setOrderTokoId] = useState<number>(suppliers[0]?.id ?? 0)
  const [orderTanggal, setOrderTanggal] = useState(todayIso)
  const [orderCatatan, setOrderCatatan] = useState('')
  const [orderItems, setOrderItems] = useState<FlowItemInput[]>(
    bahan[0] ? [{ id_barang: bahan[0].id, jumlah: 1 }] : []
  )

  // Barang Masuk form state
  const [masukPesananId, setMasukPesananId] = useState<string>('')
  const [masukTokoId, setMasukTokoId] = useState<number>(suppliers[0]?.id ?? 0)
  const [masukTanggal, setMasukTanggal] = useState(todayIso)
  const [masukCatatan, setMasukCatatan] = useState('')
  const [masukItems, setMasukItems] = useState<FlowItemInput[]>(
    bahan[0] ? [{ id_barang: bahan[0].id, jumlah: 1 }] : []
  )

  // Barang Digunakan form state
  const [pakaiPesananId, setPakaiPesananId] = useState<string>('')
  const [pakaiTanggal, setPakaiTanggal] = useState(todayIso)
  const [pakaiCatatan, setPakaiCatatan] = useState('')
  const [pakaiItems, setPakaiItems] = useState<FlowItemInput[]>(
    bahan[0] ? [{ id_barang: bahan[0].id, jumlah: 1 }] : []
  )

  const pendingOrders = pesanan.filter(p => p.status === 'Menunggu')
  const pendingBarangIds = new Set(
    pendingOrders.flatMap(p => p.items.map(i => i.id_barang))
  )

  const switchSub = (next: SubTab) => {
    setSub(next)
    setError('')
    if (next === 'pesanan' && orderItems.length === 0 && bahan[0]) {
      setOrderItems([{ id_barang: bahan[0].id, jumlah: 1 }])
    }
    if (next === 'masuk' && masukItems.length === 0 && bahan[0]) {
      setMasukItems([{ id_barang: bahan[0].id, jumlah: 1 }])
    }
    if (next === 'dipakai' && pakaiItems.length === 0 && bahan[0]) {
      setPakaiItems([{ id_barang: bahan[0].id, jumlah: 1 }])
    }
  }

  const quickOrder = async (b: Barang) => {
    const tokoId = b.toko[0]?.id ?? suppliers[0]?.id
    if (!tokoId) {
      setError('Hubungkan barang ini ke toko terlebih dahulu.')
      return
    }
    setError('')
    setBusy(true)
    try {
      const jumlah = Math.max(Math.ceil(b.min_stok - b.stock), 1)
      await onBuatPesanan({
        id_toko: tokoId,
        tanggal: todayIso(),
        catatan: `Restock otomatis ${b.nama}`,
        items: [{ id_barang: b.id, jumlah }],
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat pesanan.')
    } finally {
      setBusy(false)
    }
  }

  const submitPesanan = async (e: FormEvent) => {
    e.preventDefault()
    const idToko = orderTokoId || suppliers[0]?.id
    if (!idToko) return setError('Pilih toko terlebih dahulu.')
    setError('')
    setBusy(true)
    try {
      await onBuatPesanan({
        id_toko: idToko,
        tanggal: orderTanggal,
        catatan: orderCatatan,
        items: orderItems,
      })
      setOrderCatatan('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat pesanan.')
    } finally {
      setBusy(false)
    }
  }

  const selectMasukPesanan = (rawId: string) => {
    setMasukPesananId(rawId)
    const found = pendingOrders.find(p => String(p.id) === rawId)
    if (found) {
      setMasukTokoId(found.id_toko)
      setMasukItems(found.items.map(i => ({ id_barang: i.id_barang, jumlah: i.jumlah })))
    }
  }

  const receiveOrderNow = async (order: Pesanan) => {
    setError('')
    setBusy(true)
    try {
      await onTerimaMasuk({
        id_pesanan: order.id,
        id_toko: order.id_toko,
        tanggal: todayIso(),
        catatan: `Penerimaan Pesanan #${order.id}`,
        items: order.items.map(i => ({ id_barang: i.id_barang, jumlah: i.jumlah })),
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mencatat barang masuk.')
    } finally {
      setBusy(false)
    }
  }

  const submitMasuk = async (e: FormEvent) => {
    e.preventDefault()
    const idToko = masukTokoId || suppliers[0]?.id
    if (!idToko) return setError('Pilih toko terlebih dahulu.')
    setError('')
    setBusy(true)
    try {
      await onTerimaMasuk({
        id_pesanan: masukPesananId ? Number(masukPesananId) : null,
        id_toko: idToko,
        tanggal: masukTanggal,
        catatan: masukCatatan,
        items: masukItems,
      })
      setMasukPesananId('')
      setMasukCatatan('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mencatat barang masuk.')
    } finally {
      setBusy(false)
    }
  }

  const submitPakai = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await onCatatDipakai({
        id_pesanan: pakaiPesananId ? Number(pakaiPesananId) : null,
        tanggal: pakaiTanggal,
        catatan: pakaiCatatan,
        items: pakaiItems,
      })
      setPakaiPesananId('')
      setPakaiCatatan('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mencatat pemakaian barang.')
    } finally {
      setBusy(false)
    }
  }

  if (formBarang) {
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
      <div className="koki-tabs" role="tablist" aria-label="Alur barang">
        <button className={sub === 'stok' ? 'act' : ''} onClick={() => switchSub('stok')}>Stok</button>
        <button className={sub === 'pesanan' ? 'act' : ''} onClick={() => switchSub('pesanan')}>
          Pesanan ({pendingOrders.length})
        </button>
        <button className={sub === 'masuk' ? 'act' : ''} onClick={() => switchSub('masuk')}>Masuk</button>
        <button className={sub === 'dipakai' ? 'act' : ''} onClick={() => switchSub('dipakai')}>Dipakai</button>
      </div>

      {error && <div className="flow-error" style={{ marginBottom: 10 }}>{error}</div>}

      {sub === 'stok' && (
        <>
          <div className="koki-bar">
            <p className="koki-hint">
              Alur: Stok menipis → Pesanan → Barang Masuk (+stok) → Barang Digunakan (-stok).
            </p>
            <button onClick={() => setFormBarang(true)}>+ Tambah</button>
          </div>

          <div className="card">
            {bahan.map(b => {
              const menipis = b.stock < b.min_stok
              const sudahDipesan = pendingBarangIds.has(b.id)
              const tokoNama = b.toko.map(t => t.nama).join(', ') || 'Belum ada toko'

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
                      {sudahDipesan ? 'Dipesan ✓' : 'Buat Pesanan'}
                    </button>
                  )}
                </ListRow>
              )
            })}
          </div>
        </>
      )}

      {sub === 'pesanan' && (
        <>
          <form className="card flow-form" onSubmit={submitPesanan}>
            <h3>Buat Pesanan ke Toko</h3>
            <div className="flow-grid">
              <label className="flow-field">
                Toko / Supplier
                <select
                  value={orderTokoId || suppliers[0]?.id || ''}
                  onChange={e => setOrderTokoId(Number(e.target.value))}
                >
                  {suppliers.map(s => (
                    <option key={s.id} value={s.id}>{s.nama}</option>
                  ))}
                </select>
              </label>
              <label className="flow-field">
                Tanggal
                <input type="date" value={orderTanggal} onChange={e => setOrderTanggal(e.target.value)} />
              </label>
            </div>
            <label className="flow-field">
              Catatan
              <input
                value={orderCatatan}
                onChange={e => setOrderCatatan(e.target.value)}
                placeholder="Contoh: Kirim pagi jam 07:00"
              />
            </label>
            <div className="flow-field">
              <span>List Barang Pesanan</span>
              <FlowItemsEditor barang={bahan} items={orderItems} onChange={setOrderItems} />
            </div>
            <button type="submit" disabled={busy || bahan.length === 0}>
              {busy ? 'Menyimpan…' : 'Simpan Pesanan'}
            </button>
          </form>

          <h2>Daftar Pesanan</h2>
          <div className="card">
            {pesanan.length === 0 && <div className="flow-kosong">Belum ada pesanan.</div>}
            {pesanan.map(p => (
              <ListRow
                key={p.id}
                judul={`Pesanan #${p.id} · ${p.nama_toko}`}
                sub={`${p.tanggal} · ${p.items.map(i => `${i.nama_barang} (${i.jumlah} ${i.satuan})`).join(', ')}`}
                tag={p.status}
                tipe={p.status === 'Selesai' ? 'ok' : 'warn'}
              >
                {p.status === 'Menunggu' && (
                  <button disabled={busy} onClick={() => receiveOrderNow(p)}>
                    Terima Barang
                  </button>
                )}
              </ListRow>
            ))}
          </div>
        </>
      )}

      {sub === 'masuk' && (
        <>
          <form className="card flow-form" onSubmit={submitMasuk}>
            <h3>Catat Barang Masuk (+ Stok)</h3>
            <div className="flow-grid">
              <label className="flow-field">
                Dari Pesanan (opsional)
                <select value={masukPesananId} onChange={e => selectMasukPesanan(e.target.value)}>
                  <option value="">Penerimaan langsung (tanpa pesanan)</option>
                  {pendingOrders.map(p => (
                    <option key={p.id} value={p.id}>
                      Pesanan #{p.id} · {p.nama_toko} ({p.tanggal})
                    </option>
                  ))}
                </select>
              </label>
              <label className="flow-field">
                Toko / Supplier
                <select
                  value={masukTokoId || suppliers[0]?.id || ''}
                  onChange={e => setMasukTokoId(Number(e.target.value))}
                >
                  {suppliers.map(s => (
                    <option key={s.id} value={s.id}>{s.nama}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="flow-grid">
              <label className="flow-field">
                Tanggal
                <input type="date" value={masukTanggal} onChange={e => setMasukTanggal(e.target.value)} />
              </label>
              <label className="flow-field">
                Catatan
                <input
                  value={masukCatatan}
                  onChange={e => setMasukCatatan(e.target.value)}
                  placeholder="Contoh: Kualitas bagus"
                />
              </label>
            </div>
            <div className="flow-field">
              <span>List Barang Masuk</span>
              <FlowItemsEditor barang={bahan} items={masukItems} onChange={setMasukItems} />
            </div>
            <button type="submit" disabled={busy || bahan.length === 0}>
              {busy ? 'Menyimpan…' : 'Catat Barang Masuk'}
            </button>
          </form>

          <h2>Riwayat Barang Masuk</h2>
          <div className="card">
            {barangMasuk.length === 0 && <div className="flow-kosong">Belum ada barang masuk.</div>}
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
            <h3>Catat Barang Digunakan (- Stok)</h3>
            <div className="flow-grid">
              <label className="flow-field">
                Terkait Pesanan (opsional)
                <select value={pakaiPesananId} onChange={e => setPakaiPesananId(e.target.value)}>
                  <option value="">Pemakaian dapur umum</option>
                  {pesanan.map(p => (
                    <option key={p.id} value={p.id}>
                      Pesanan #{p.id} · {p.nama_toko} ({p.tanggal})
                    </option>
                  ))}
                </select>
              </label>
              <label className="flow-field">
                Tanggal
                <input type="date" value={pakaiTanggal} onChange={e => setPakaiTanggal(e.target.value)} />
              </label>
            </div>
            <label className="flow-field">
              Catatan pemakaian
              <input
                value={pakaiCatatan}
                onChange={e => setPakaiCatatan(e.target.value)}
                placeholder="Contoh: Persiapan makan malam"
              />
            </label>
            <div className="flow-field">
              <span>List Barang Digunakan</span>
              <FlowItemsEditor
                barang={bahan}
                items={pakaiItems}
                onChange={setPakaiItems}
                showAvailable
              />
            </div>
            <button type="submit" disabled={busy || bahan.length === 0}>
              {busy ? 'Menyimpan…' : 'Catat Pemakaian'}
            </button>
          </form>

          <h2>Riwayat Barang Digunakan</h2>
          <div className="card">
            {barangDigunakan.length === 0 && <div className="flow-kosong">Belum ada pemakaian barang.</div>}
            {barangDigunakan.map(d => (
              <ListRow
                key={d.id}
                judul={`Dipakai #${d.id} · ${d.tanggal}`}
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
