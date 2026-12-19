import PenerimaanBarang from './pages/Penerimaan/PenerimaanBarang'
import { bolehBukaTab, TAB_AWAL } from './auth/role'
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import './App.css'
import BottomNav from './components/BottomNav/BottomNav'
import ThemeToggle from './components/Theme/Theme'
import Dashboard from './pages/Dashboard/Dashboard'
import Koki from './pages/Koki/Koki'
import PesananPage from './pages/Pesanan/Pesanan'
import Supplier from './pages/Supplier/Supplier'
import Prakiraan from './pages/Prakiraan/Prakiraan'
import Analitik from './pages/Analitik/Analitik'
import ChatBot from './components/ChatBot/ChatBox'
import RekomendasiToko from './pages/RekomendasiToko/RekomendasiToko'
import { api, type AuthUser } from './services/api'
import type {
  Barang,
  BarangApi,
  BarangBaru,
  BarangDigunakan,
  BarangDigunakanBaru,
  BarangMasuk,
  BarangMasukBaru,
  FlowItemInput,
  Pesanan,
  PesananBaru,
  Supplier as SupplierTipe,
  SupplierBaru,
  Tab,
  Tema,
} from './types'

const judul: Record<Tab, string> = {
  dashboard: 'Dashboard',
  koki: 'Stok Harian',
  pesanan: 'Pesanan & Belanja',
  penerimaan: 'Penerimaan Barang',
  supplier: 'Master Bahan & Toko',
  rekomendasi: 'Rekomendasi Toko dari AI Engineer',
  analitik: 'Analitik Belanja',
  prakiraan: 'Prakiraan & Prediksi Stok',
}

const namaRole: Record<AuthUser['role'], string> = {
  KOKI: 'Koki',
  LOGISTIK: 'Logistik',
  MANAJEMEN: 'Manajemen',
}

const bacaTema = (): Tema => {
  try {
    const t = localStorage.getItem('tema')
    if (t === 'terang' || t === 'gelap') return t
  } catch {
    // abaikan jika penyimpanan diblokir
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'gelap' : 'terang'
}

const PESAN_RELASI_GAGAL =
  'Sebagian daftar toko untuk bahan gagal dimuat, jadi nama toko di beberapa bahan mungkin kosong. Muat ulang halaman.'

// id barang -> id toko yang menjualnya
type Relasi = Record<number, number[]>

// Jumlah request detail barang yang berjalan bersamaan
const BATAS_PARALEL = 8

/**
 * GET /api/barang hanya mengirim ringkasan bahan tanpa daftar toko. Bila server
 * sudah mengirim `toko` yang terisi di daftar itu, data tersebut dipakai dan
 * tidak ada request tambahan. Jika tidak, daftar toko tiap bahan diambil dari
 * GET /api/barang/:id (dibatasi BATAS_PARALEL request sekaligus).
 */
async function muatRelasi(
  barang: BarangApi[]
): Promise<{ relasi: Relasi; gagal: boolean }> {
  if (barang.some(b => Array.isArray(b.toko) && b.toko.length > 0)) return { relasi: {}, gagal: false }

  const relasi: Relasi = {}
  let gagal = false
  let berikut = 0

  const pekerja = async () => {
    while (berikut < barang.length) {
      const b = barang[berikut++]
      try {
        const detail = await api.getBarang(b.id)
        relasi[b.id] = (detail.toko ?? []).map(t => t.id)
      } catch {
        gagal = true
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(BATAS_PARALEL, barang.length) }, pekerja))
  return { relasi, gagal }
}

const fetchAllData = async (role: AuthUser['role']) => {
  const bolehLihatBarangMasuk =
    role === 'LOGISTIK' || role === 'MANAJEMEN'

  const bolehLihatStokHarian =
    role === 'KOKI' || role === 'MANAJEMEN'

  const [t, b, p, m, d] = await Promise.all([
    api.listToko(),
    api.listBarang(),
    api.listPesanan(),

    bolehLihatBarangMasuk
      ? api.listBarangMasuk()
      : Promise.resolve<BarangMasuk[]>([]),

    bolehLihatStokHarian
      ? api.listBarangDigunakan()
      : Promise.resolve<BarangDigunakan[]>([]),
  ])

  const { relasi, gagal } = await muatRelasi(b)
  return { t, b, p, m, d, relasi, gagal }
}

type Props = { user: AuthUser; onKeluar: () => void }

export default function App({ user, onKeluar }: Props) {
  const [tab, setTab] = useState<Tab>(TAB_AWAL[user.role])
  const [suppliers, setSuppliers] = useState<SupplierTipe[]>([])
  const [bahanApi, setBahan] = useState<BarangApi[]>([])
  const [relasi, setRelasi] = useState<Relasi>({})
  const [pesanan, setPesanan] = useState<Pesanan[]>([])
  const [barangMasuk, setBarangMasuk] = useState<BarangMasuk[]>([])
  const [barangDigunakan, setBarangDigunakan] = useState<BarangDigunakan[]>([])
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState('')
  const [tema, setTema] = useState<Tema>(bacaTema)

  const pilihTab = (next: Tab) => {
    if (bolehBukaTab(user.role, next)) {
      setTab(next)
    }
  }

  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-tema', tema)
    try {
      localStorage.setItem('tema', tema)
    } catch {
      // abaikan jika penyimpanan diblokir
    }
  }, [tema])

  // Barang lengkap dengan daftar toko (dari server bila ada, jika tidak dari relasi).
  const bahan = useMemo<Barang[]>(
    () =>
      bahanApi.map(b => ({
        ...b,
        toko:
          (b.toko && b.toko.length > 0 ? b.toko : undefined) ??
          (relasi[b.id] ?? []).flatMap(id => {
            const s = suppliers.find(x => x.id === id)
            return s ? [{ id: s.id, nama: s.nama }] : []
          }),
      })),
    [bahanApi, relasi, suppliers]
  )

  const muatSemua = useCallback(async () => {
    try {
      const { t, b, p, m, d, relasi: r, gagal } = await fetchAllData(user.role)
      setApiError(gagal ? PESAN_RELASI_GAGAL : '')
      setSuppliers(t)
      setBahan(b)
      setRelasi(r)
      setPesanan(p)
      setBarangMasuk(m)
      setBarangDigunakan(d)
    } catch (err) {
      setApiError(
        err instanceof Error
          ? `${err.message} (Pastikan API berjalan dengan npm run dev:api)`
          : 'Gagal terhubung ke server API.'
      )
    } finally {
      setLoading(false)
    }
  }, [user.role])

  useEffect(() => {
    let active = true
    fetchAllData(user.role)
      .then(({ t, b, p, m, d, relasi: r, gagal }) => {
        if (!active) return
        setApiError(gagal ? PESAN_RELASI_GAGAL : '')
        setSuppliers(t)
        setBahan(b)
        setRelasi(r)
        setPesanan(p)
        setBarangMasuk(m)
        setBarangDigunakan(d)
      })
      .catch(err => {
        if (!active) return
        setApiError(
          err instanceof Error
            ? `${err.message} (Pastikan API berjalan dengan npm run dev:api)`
            : 'Gagal terhubung ke server API.'
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [user.role])

  const tambahBarang = async (b: BarangBaru) => {
    const created = await api.createBarang(b)
    setBahan(d => [...d, created])
    setRelasi(r => ({ ...r, [created.id]: b.toko_ids }))
  }

  // Tanpa id_toko, API menaruh semua item di toko aktif pertama. Karena itu toko
  // tiap item ditetapkan di sini dari toko yang menjual bahan tersebut, sehingga
  // pesanan berisi bahan dari toko berbeda otomatis menjadi multi-toko.
  const tetapkanToko = (items: FlowItemInput[]): FlowItemInput[] => {
    const tanpaToko: string[] = []
    const hasil = items.map(it => {
      if (it.id_toko != null) return it
      const b = bahan.find(x => x.id === it.id_barang)
      const idToko = b?.toko[0]?.id
      if (idToko == null) {
        tanpaToko.push(b?.nama ?? `Bahan #${it.id_barang}`)
        return it
      }
      return { ...it, id_toko: idToko }
    })
    if (tanpaToko.length > 0) {
      throw new Error(
        `Bahan berikut belum terhubung ke toko: ${tanpaToko.join(', ')}. ` +
          'Tautkan dulu di menu Master Bahan & Toko, atau muat ulang halaman bila daftar toko gagal dimuat.'
      )
    }
    return hasil
  }

  // API selalu membuat pesanan baru sebagai draft. Untuk Manajemen, langsung
  // dinaikkan ke ordered lewat PATCH /api/pesanan/:id/status.
  const buatPesanan = async (p: PesananBaru) => {
    const created = await api.createPesanan({ ...p, items: tetapkanToko(p.items) })
    setPesanan(d => [created, ...d])

    if (user.role === 'MANAJEMEN') {
      const ordered = await api.updatePesananStatus(created.id, 'ordered')
      setPesanan(d => d.map(x => (x.id === ordered.id ? ordered : x)))
    }
  }

  const tandaiOrdered = async (id: number) => {
    const updated = await api.updatePesananStatus(id, 'ordered')
    setPesanan(d => d.map(x => (x.id === id ? updated : x)))
  }

  const hapusPesanan = async (id: number) => {
    await api.deletePesanan(id)
    setPesanan(d => d.filter(p => p.id !== id))
  }

  const autoOrderLowStock = async () => {
    const created = await api.autoOrderLowStock()
    setPesanan(d => [created, ...d])
  }

  const terimaMasuk = async (m: BarangMasukBaru) => {
    await api.createBarangMasuk(m)
    await muatSemua()
  }

  const catatDipakai = async (d: BarangDigunakanBaru) => {
    await api.createBarangDigunakan(d)
    await muatSemua()
  }

  const tambahSupplier = async (s: SupplierBaru) => {
    const created = await api.createToko(s)
    setSuppliers(d => [...d, created])
  }

  const ubahSupplier = async (id: number, s: SupplierBaru) => {
    const updated = await api.updateToko(id, s)
    setSuppliers(d => d.map(x => (x.id === id ? updated : x)))
    await muatSemua()
  }

  const linkBarang = async (idToko: number, idBarang: number) => {
    await api.linkBarangToko(idToko, idBarang)
    setRelasi(r => ({ ...r, [idBarang]: [...new Set([...(r[idBarang] ?? []), idToko])] }))
    setBahan(await api.listBarang())
  }

  const unlinkBarang = async (idToko: number, idBarang: number) => {
    await api.unlinkBarangToko(idToko, idBarang)
    setRelasi(r => ({ ...r, [idBarang]: (r[idBarang] ?? []).filter(id => id !== idToko) }))
    setBahan(await api.listBarang())
  }

  return (
    <div className="app">
      <header>
        <div className="info">
          <span className="resto">Sultaf Restaurant</span>
          <small>{namaRole[user.role]}</small>
          {import.meta.env.VITE_LOCAL_DEMO === '1' && <small>Lingkungan uji · data latihan</small>}
        </div>
        <div className="header-aksi">
          <ThemeToggle tema={tema} onUbah={setTema} />
          <button className="ghost" onClick={onKeluar}>Keluar</button>
        </div>
        <h1 className="judul">{judul[tab]}</h1>
      </header>

      <main>
        {apiError && (
          <div className="card" style={{ borderColor: 'var(--bad)', color: 'var(--bad)', marginBottom: 12 }}>
            {apiError}
          </div>
        )}
        {loading ? (
          <div className="card" style={{ color: 'var(--mut)' }}>Memuat data dari database…</div>
        ) : (
          <>
            {tab === 'dashboard' && user.role === 'MANAJEMEN' && (
              <Dashboard
                supplier={suppliers}
                bahan={bahan}
                pesanan={pesanan}
                barangMasuk={barangMasuk}
                barangDigunakan={barangDigunakan}
                onBuka={pilihTab}
              />
            )}
            {tab === 'prakiraan' && user.role === 'MANAJEMEN' && <Prakiraan />}
            {tab === 'rekomendasi' && user.role === 'MANAJEMEN' && <RekomendasiToko tema={tema} />}
            {tab === 'analitik' && user.role === 'MANAJEMEN' && <Analitik tema={tema} />}
            {tab === 'koki' &&
              (user.role === 'KOKI' || user.role === 'MANAJEMEN') && (
                <Koki
                  role={user.role}
                  bahan={bahan}
                  suppliers={suppliers}
                  pesanan={pesanan}
                  barangDigunakan={barangDigunakan}
                  onTambahBarang={tambahBarang}
                  onBuatPesanan={buatPesanan}
                  onCatatDipakai={catatDipakai}
                />
              )}

            {tab === 'pesanan' && (
              <PesananPage
                role={user.role}
                bahan={bahan}
                suppliers={suppliers}
                pesanan={pesanan}
                barangMasuk={barangMasuk}
                onBuatPesanan={buatPesanan}
                onAutoOrder={autoOrderLowStock}
                onHapusPesanan={hapusPesanan}
                onTandaiOrdered={tandaiOrdered}
                onTerimaMasuk={terimaMasuk}
              />
            )}

            {tab === 'penerimaan' &&
              (user.role === 'LOGISTIK' || user.role === 'MANAJEMEN') && (
                <PenerimaanBarang
                  role={user.role}
                  barangMasuk={barangMasuk}
                />
              )}

            {tab === 'supplier' && (
              <Supplier
                role={user.role}
                suppliers={suppliers}
                bahan={bahan}
                pesanan={pesanan}
                barangMasuk={barangMasuk}
                onTambah={tambahSupplier}
                onUbah={ubahSupplier}
                onTambahBarang={tambahBarang}
                onLinkBarang={linkBarang}
                onUnlinkBarang={unlinkBarang}
              />
            )}
          </>
        )}
      </main>

      <BottomNav
        aktif={tab}
        role={user.role}
        onPilih={pilihTab}
      />

      {(user.role === 'KOKI' || user.role === 'MANAJEMEN') && (
        <ChatBot key={user.id} userId={user.id} canConfirmTelegram={user.role === 'MANAJEMEN'} />
      )}
    </div>
  )
}