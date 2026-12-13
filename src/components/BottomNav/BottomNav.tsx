import { useEffect, useRef, useState, type ReactNode } from 'react'
import { MENU_ROLE, type Role } from '../../auth/role'
import type { Tab } from '../../types'
import './BottomNav.css'

const Ikon = ({ children }: { children: ReactNode }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
)

type Item = { id: Tab; ikon: ReactNode; label: string }

const menu: Item[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    ikon: (
      <Ikon>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </Ikon>
    ),
  },
  {
    id: 'koki',
    label: 'Stok Harian',
    ikon: (
      <Ikon>
        <path d="M7 14.5A4 4 0 0 1 8 6.6a4.5 4.5 0 0 1 8 0 4 4 0 0 1 1 7.9" />
        <path d="M7 14.5V19a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-4.5" />
        <path d="M7 17h10" />
      </Ikon>
    ),
  },
  {
    id: 'pesanan',
    label: 'Pesanan',
    ikon: (
      <Ikon>
        <circle cx="9" cy="21" r="1" />
        <circle cx="20" cy="21" r="1" />
        <path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6" />
      </Ikon>
    ),
  },
  {
    id: 'penerimaan',
    label: 'Penerimaan',
    ikon: (
      <Ikon>
        <path d="M3 7l9-4 9 4v10l-9 4-9-4V7z" />
        <path d="m3 7 9 5 9-5" />
        <path d="M12 12v9" />
      </Ikon>
    ),
  },
  {
    id: 'checklist',
    label: 'Checklist terima',
    ikon: (
      <Ikon>
        <path d="M9 11l3 3 8-8" />
        <path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h9" />
      </Ikon>
    ),
  },
  {
    id: 'supplier',
    label: 'Bahan & Toko',
    ikon: (
      <Ikon>
        <path d="M4 9l1.5-5h13L20 9" />
        <path d="M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0A2.7 2.7 0 0 0 20 9" />
        <path d="M5 12v8h14v-8" />
        <path d="M10 20v-4h4v4" />
      </Ikon>
    ),
  },
  {
    id: 'prakiraan',
    label: 'Prakiraan',
    ikon: (
      <Ikon>
        <path d="M4 19V9" />
        <path d="M10 19V5" />
        <path d="M16 19v-7" />
        <path d="M22 19V8" />
      </Ikon>
    ),
  },
  {
    id: 'analitik',
    label: 'Analitik',
    ikon: (
      <Ikon>
        <path d="M3 3v18h18" />
        <path d="M7 15l4-4 3 3 5-6" />
      </Ikon>
    ),
  },
]

const IkonLainnya = (
  <Ikon>
    <circle cx="5" cy="12" r="1" />
    <circle cx="12" cy="12" r="1" />
    <circle cx="19" cy="12" r="1" />
  </Ikon>
)

/** Menu yang dilipat ke "Lainnya" untuk Manajemen (menu terlalu padat di HP). */
const LIPAT: Tab[] = ['checklist', 'supplier', 'analitik', 'prakiraan']

type Props = {
  aktif: Tab
  role: Role
  onPilih: (t: Tab) => void
}

export default function BottomNav({ aktif, role, onPilih }: Props) {
  const [buka, setBuka] = useState(false)
  const navRef = useRef<HTMLElement>(null)

  const terlihat = menu.filter(m => MENU_ROLE[role].includes(m.id))
  const lipat = role === 'MANAJEMEN'
  const utama = lipat ? terlihat.filter(m => !LIPAT.includes(m.id)) : terlihat
  const lainnya = lipat ? terlihat.filter(m => LIPAT.includes(m.id)) : []
  const lainnyaAktif = lainnya.some(m => m.id === aktif)

  useEffect(() => {
    if (!buka) return
    const tutupKlik = (e: PointerEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setBuka(false)
    }
    const tutupEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBuka(false)
    }
    document.addEventListener('pointerdown', tutupKlik)
    window.addEventListener('keydown', tutupEsc)
    return () => {
      document.removeEventListener('pointerdown', tutupKlik)
      window.removeEventListener('keydown', tutupEsc)
    }
  }, [buka])

  return (
    <nav className="bottomnav" ref={navRef} aria-label="Menu utama">
      <div className="nav-brand">
        <b>Sultaf Restaurant</b>
        <small>Stok dan belanja bahan</small>
      </div>

      {utama.map(m => (
        <button
          key={m.id}
          className={aktif === m.id ? 'act' : ''}
          onClick={() => {
            setBuka(false)
            onPilih(m.id)
          }}
          aria-current={aktif === m.id ? 'page' : undefined}
        >
          {m.ikon}
          {m.label}
        </button>
      ))}

      {lainnya.length > 0 && (
        <div className="nav-lainnya">
          <button
            className={lainnyaAktif ? 'act' : ''}
            onClick={() => setBuka(v => !v)}
            aria-expanded={buka}
            aria-haspopup="menu"
          >
            {IkonLainnya}
            Lainnya
          </button>

            <div className={`nav-popup${buka ? ' terbuka' : ''}`} role="menu">
              {lainnya.map(m => (
                <button
                  key={m.id}
                  role="menuitem"
                  className={aktif === m.id ? 'act' : ''}
                  onClick={() => {
                    setBuka(false)
                    onPilih(m.id)
                  }}
                >
                  {m.ikon}
                  {m.label}
                </button>
              ))}
            </div>
        </div>
      )}
    </nav>
  )
}