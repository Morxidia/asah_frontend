import { useLayoutEffect, useState } from 'react'
import './App.css'
import BottomNav from './components/BottomNav/BottomNav'
import ThemeToggle from './components/Theme/Theme'
import Dashboard from './pages/Dashboard/Dashboard'
import Koki from './pages/Koki/Koki'
import Checklist from './pages/Checklist/Checklist'
import Supplier from './pages/Supplier/Supplier'
import { cekAwal, daftarBahan, daftarSupplier } from './data/dummy'
import type { Bahan, Tab, Tema, SupplierBaru } from './types'

const judul: Record<Tab, string> = {
  dashboard: 'Dashboard',
  koki: 'Koki',
  checklist: 'Checklist',
  supplier: 'Direktori Supplier',
}

// Pilihan tersimpan dipakai dulu; kunjungan pertama mengikuti perangkat
const bacaTema = (): Tema => {
  try {
    const t = localStorage.getItem('tema')
    if (t === 'terang' || t === 'gelap') return t
  } catch {
    // abaikan jika penyimpanan diblokir
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'gelap' : 'terang'
}

export default function App() {
  const [tab, setTab] = useState<Tab>('dashboard')
  const [diminta, setDiminta] = useState<string[]>([])
  const [cek, setCek] = useState(cekAwal)
  const [suppliers, setSuppliers] = useState(daftarSupplier)
  const [bahan, setBahan] = useState(daftarBahan)
  const [tema, setTema] = useState<Tema>(bacaTema)

  // Pasang tema ke <html data-tema="..."> dan simpan pilihannya
    // Pasang tema ke <html data-tema="..."> dan simpan pilihannya
  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-tema', tema)
    try {
      localStorage.setItem('tema', tema)
    } catch {
      // abaikan jika penyimpanan diblokir
    }
  }, [tema])

  const restock = (nama: string) => setDiminta(d => [...d, nama])
  const toggle = (i: number) =>
    setCek(c => c.map((x, k) => (k === i ? { ...x, selesai: !x.selesai } : x)))
  const tambahCek = (teks: string) => setCek(c => [...c, { teks, selesai: false }])
  const tambahBahan = (b: Bahan) => setBahan(d => [...d, b])
  const tambahSupplier = (s: SupplierBaru) =>
    setSuppliers(d => [...d, { ...s, id: Date.now() }])
  const ubahSupplier = (id: number, s: SupplierBaru) =>
    setSuppliers(d => d.map(x => (x.id === id ? { ...x, ...s } : x)))

  return (
    <div className="app">
      <header>
        <div>
          <small>Sultaf Restaurant · Supplier Directory System</small>
          <h1>{judul[tab]}</h1>
        </div>
        <ThemeToggle tema={tema} onUbah={setTema} />
      </header>

      <main>
        {tab === 'dashboard' && (
          <Dashboard supplier={suppliers} bahan={bahan} diminta={diminta} cek={cek} />
        )}
        {tab === 'koki' && (
          <Koki
            bahan={bahan}
            suppliers={suppliers}
            diminta={diminta}
            onRestock={restock}
            onTambah={tambahBahan}
          />
        )}
        {tab === 'checklist' && <Checklist cek={cek} onToggle={toggle} onTambah={tambahCek} />}
        {tab === 'supplier' && (
          <Supplier
            suppliers={suppliers}
            bahan={bahan}
            onTambah={tambahSupplier}
            onUbah={ubahSupplier}
          />
        )}
      </main>

      <BottomNav aktif={tab} onPilih={setTab} />
    </div>
  )
}