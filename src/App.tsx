import PenerimaanBarang from './pages/Penerimaan/PenerimaanBarang'
import { bolehBukaTab, TAB_AWAL } from './auth/role'
import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import './App.css'
import BottomNav from './components/BottomNav/BottomNav'
import ThemeToggle from './components/Theme/Theme'
import Dashboard from './pages/Dashboard/Dashboard'
import Koki from './pages/Koki/Koki'
import PesananPage from './pages/Pesanan/Pesanan'
import Supplier from './pages/Supplier/Supplier'
import Prakiraan from './pages/Prakiraan/Prakiraan'
import ChatBot from './components/ChatBot/ChatBox'
import { api, type AuthUser } from './services/api'
import type {
  Barang,
  BarangBaru,
  BarangDigunakan,
  BarangDigunakanBaru,
  BarangMasuk,
  BarangMasukBaru,
  Pesanan,
  PesananBaru,
  Supplier as SupplierTipe,
  SupplierBaru,
  Tab,
  Tema,
} from './types'

// Alamat dashboard analitik (Streamlit). VITE_ANALYTICS_URL didahulukan bila diisi.
const ANALITIK_URL =
  (import.meta.env.VITE_ANALYTICS_URL as string | undefined) ||
  'https://asahds-tpopynu9jaidu2yvv6x4mb.streamlit.app'

/** Tambahkan parameter embed Streamlit agar tampil rapi di dalam iframe dan mengikuti tema aplikasi. */
const urlEmbed = (url: string, tema: Tema): string => {
  try {
    const u = new URL(url)
    u.searchParams.set('embed', 'true')
    u.searchParams.set('embed_options', tema === 'gelap' ? 'dark_theme' : 'light_theme')
    return u.toString()
  } catch {
    return url
  }
}

const judul: Record<Tab, string> = {
  dashboard: 'Dashboard',
  koki: 'Stok Harian',
  pesanan: 'Pesanan & Belanja',
  penerimaan: 'Penerimaan Barang',
  supplier: 'Master Bahan & Toko',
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

const fetchAllData = (role: AuthUser['role']) => {
  const bolehLihatBarangMasuk =
    role === 'LOGISTIK' || role === 'MANAJEMEN'

  const bolehLihatStokHarian =
    role === 'KOKI' || role === 'MANAJEMEN'

  return Promise.all([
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
}

type Props = { user: AuthUser; onKeluar: () => void }

export default function App({ user, onKeluar }: Props) {
  const [tab, setTab] = useState<Tab>(TAB_AWAL[user.role])
  const [suppliers, setSuppliers] = useState<SupplierTipe[]>([])
  const [bahan, setBahan] = useState<Barang[]>([])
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

  const muatSemua = useCallback(async () => {
    try {
      const [t, b, p, m, d] = await fetchAllData(user.role)
      setApiError('')
      setSuppliers(t)
      setBahan(b)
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
      .then(([t, b, p, m, d]) => {
        if (!active) return
        setApiError('')
        setSuppliers(t)
        setBahan(b)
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
  }

  // API selalu membuat pesanan baru sebagai draft. Untuk Manajemen, langsung
  // dinaikkan ke ordered lewat PATCH /api/pesanan/:id/status.
  const buatPesanan = async (p: PesananBaru) => {
    const created = await api.createPesanan(p)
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
    setBahan(await api.listBarang())
  }

  const unlinkBarang = async (idToko: number, idBarang: number) => {
    await api.unlinkBarangToko(idToko, idBarang)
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
            {tab === 'analitik' && user.role === 'MANAJEMEN' && (
              <>
                <div className="card" style={{ marginBottom: 12 }}>
                  <p style={{ margin: 0 }}>
                    Dashboard ini disediakan tim Data Science. Datanya masih simulasi sampai data nyata Sultaf masuk.
                  </p>
                </div>
                <iframe
                  key={tema}
                  title="Dashboard analitik belanja"
                  src={urlEmbed(ANALITIK_URL, tema)}
                  loading="lazy"
                  style={{
                    width: '100%',
                    height: '80vh',
                    minHeight: 600,
                    border: '1px solid var(--line)',
                    borderRadius: 12,
                    background: 'transparent',
                  }}
                />
              </>
            )}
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
                  suppliers={suppliers}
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
