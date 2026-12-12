import { MENU_ROLE, type Role } from '../../auth/role'
import type { ReactNode } from 'react'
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

const menu: { id: Tab; ikon: ReactNode; label: string }[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    ikon: (
      <Ikon>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </Ikon>
    ),
  },
  {
    id: 'koki',
    label: 'Stok Harian',
    ikon: (
      <Ikon>
        <path d="M6 14a4 4 0 1 1 1.5-7.7A4.5 4.5 0 0 1 16.5 6.3 4 4 0 1 1 18 14v5H6z" />
        <path d="M6 17h12" />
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
    label: 'Checklist',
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
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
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

type Props = {
  aktif: Tab
  role: Role
  onPilih: (t: Tab) => void
}

export default function BottomNav({ aktif, role, onPilih }: Props) {
  const menuTerlihat = menu.filter(m => MENU_ROLE[role].includes(m.id))
  return (
    <nav className="bottomnav">
      {menuTerlihat.map(m => (
        <button
          key={m.id}
          className={aktif === m.id ? 'act' : ''}
          onClick={() => onPilih(m.id)}
          aria-current={aktif === m.id ? 'page' : undefined}
        >
          {m.ikon}
          {m.label}
        </button>
      ))}
    </nav>
  )
}
