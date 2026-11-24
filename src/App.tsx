import { useState } from 'react'
import './App.css'
import BottomNav from './components/BottomNav/BottomNav'
import Dashboard from './pages/Dashboard/Dashboard'
import Koki from './pages/Koki/Koki'
import Checklist from './pages/Checklist/Checklist'
import Supplier from './pages/Supplier/Supplier'
import { cekAwal } from './data/dummy'
import type { Tab } from './types'

const judul: Record<Tab, string> = {
  dashboard: 'Dashboard', koki: 'Koki', checklist: 'Checklist', supplier: 'Direktori Supplier',
}

export default function App() {
  const [tab, setTab] = useState<Tab>('dashboard')
  const [diminta, setDiminta] = useState<string[]>([])
  const [cek, setCek] = useState(cekAwal)

  const restock = (nama: string) => setDiminta(d => [...d, nama])
  const toggle = (i: number) => setCek(c => c.map((x, k) => (k === i ? { ...x, selesai: !x.selesai } : x)))

  return (
    <div className="app">
      <header>
        <small>Sultaf Restaurant · Supplier Directory System</small>
        <h1>{judul[tab]}</h1>
      </header>
      <main>
        {tab === 'dashboard' && <Dashboard diminta={diminta} cek={cek} />}
        {tab === 'koki' && <Koki diminta={diminta} onRestock={restock} />}
        {tab === 'checklist' && <Checklist cek={cek} onToggle={toggle} />}
        {tab === 'supplier' && <Supplier />}
      </main>
      <BottomNav aktif={tab} onPilih={setTab} />
    </div>
  )
}