import PenerimaanBarang from './pages/Penerimaan/PenerimaanBarang'
import { bolehBukaTab, TAB_AWAL } from './auth/role'
import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import './App.css'
import BottomNav from './components/BottomNav/BottomNav'
import ThemeToggle from './components/Theme/Theme'
import Dashboard from './pages/Dashboard/Dashboard'
import Koki from './pages/Koki/Koki'
import PesananPage from './pages/Pesanan/Pesanan'
import Checklist from './pages/Checklist/Checklist'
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
  CekItem,
  Pesanan,
  PesananBaru,
  Supplier as SupplierTipe,
  SupplierBaru,
  Tab,
  Tema,
} from './types'

const ANALITIK_URL = import.meta.env.VITE_ANALYTICS_URL as string | undefined

const judul: Record<Tab, string> = {
  dashboard: 'Dashboard',
  koki: 'Stok Harian',
  pesanan: 'Pesanan & Belanja',
  checklist: 'Checklist Penerimaan Barang',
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

  const bolehLihatChecklist =
    role === 'LOGISTIK' || role === 'MANAJEMEN'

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

    bolehLihatChecklist
      ? api.listChecklist()
      : Promise.resolve<CekItem[]>([]),
  ])
}

type Props = { user: AuthUser; onKeluar: () => void }

export default function App({ user, onKeluar }: Props) {
  const [tab, setTab] = useState<Tab>(TAB_AWAL[user.role])
  const [cek, setCek] = useState<CekItem[]>([])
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
      const [t, b, p, m, d, c] = await fetchAllData(user.role)
      setApiError('')
      setSuppliers(t)
      setBahan(b)
      setPesanan(p)
      setBarangMasuk(m)
      setBarangDigunakan(d)
      setCek(c)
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
      .then(([t, b, p, m, d, c]) => {
        if (!active) return
        setApiError('')
        setSuppliers(t)
        setBahan(b)
        setPesanan(p)
        setBarangMasuk(m)
        setBarangDigunakan(d)
        setCek(c)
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

  const toggleCek = async (id: number) => {
    const updated = await api.toggleChecklist(id)
    setCek(c => c.map(x => (x.id === id ? updated : x)))
  }

  const tambahCek = async (teks: string) => {
    const created = await api.createChecklist(teks)
    setCek(c => [...c, created])
  }

  const tambahBarang = async (b: BarangBaru) => {
    const created = await api.createBarang(b)
    setBahan(d => [...d, created])
  }

  const buatPesanan = async (p: PesananBaru) => {
    const created = await api.createPesanan(p)
    setPesanan(d => [created, ...d])
  }

  const hapusPesanan = async (id: number) => {
    await api.deletePesanan(id)
    setPesanan(d => d.filter(p => p.id !== id))
  }

  const autoOrderLowStock = async () => {
    const created = await api.autoOrderLowStock()
    setPesanan(d => [created, ...d])
  }

  const toggleOrderItemCheck = async (idPesanan: number, idBarang: number) => {
    const { is_checked } = await api.toggleOrderItemCheck(idPesanan, idBarang)
    setPesanan(list =>
      list.map(p =>
        p.id === idPesanan
          ? {
              ...p,
              items: p.items.map(it =>
                it.id_barang === idBarang ? { ...it, is_checked } : it
              ),
            }
          : p
      )
    )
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
                cek={cek}
                onBuka={pilihTab}
              />
            )}
            {tab === 'prakiraan' && user.role === 'MANAJEMEN' && <Prakiraan />}
            {tab === 'analitik' && user.role === 'MANAJEMEN' && (
              <div className="card">
                <p>
                  Analisis pengeluaran, pemenuhan, pasokan supplier, dan prakiraan permintaan ada di dashboard
                  Streamlit tim Data Science. Data di dashboard itu masih simulasi sampai data nyata Sultaf masuk.
                </p>
                {ANALITIK_URL ? (
                  <button onClick={() => window.open(ANALITIK_URL, '_blank', 'noopener,noreferrer')}>
                    Buka dashboard analitik
                  </button>
                ) : (
                  <p style={{ color: 'var(--mut)' }}>Alamat dashboard analitik belum diatur (VITE_ANALYTICS_URL).</p>
                )}
              </div>
            )}
            {tab === 'koki' &&
              (user.role === 'KOKI' || user.role === 'MANAJEMEN') && (
                <Koki
                  role={user.role}
                  bahan={bahan}
                  suppliers={suppliers}
                  pesanan={pesanan}
                  barangMasuk={barangMasuk}
                  barangDigunakan={barangDigunakan}
                  onTambahBarang={tambahBarang}
                  onBuatPesanan={buatPesanan}
                  onTerimaMasuk={terimaMasuk}
                  onCatatDipakai={catatDipakai}
                />
              )}

            {tab === 'pesanan' && (
              <PesananPage
                role={user.role}
                bahan={bahan}
                suppliers={suppliers}
                pesanan={pesanan}
                onBuatPesanan={buatPesanan}
                onAutoOrder={autoOrderLowStock}
                onHapusPesanan={hapusPesanan}
                onToggleItemCheck={toggleOrderItemCheck}
                onTerimaMasuk={terimaMasuk}
              />
            )}

            {tab === 'penerimaan' &&
              (user.role === 'LOGISTIK' || user.role === 'MANAJEMEN') && (
                <PenerimaanBarang
                  bahan={bahan}
                  suppliers={suppliers}
                  barangMasuk={barangMasuk}
                  onTerimaMasuk={terimaMasuk}
                />
              )}

            {tab === 'checklist' && (user.role === 'LOGISTIK' || user.role === 'MANAJEMEN') && (
              <Checklist role={user.role} cek={cek} onToggle={toggleCek} onTambah={tambahCek} />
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
