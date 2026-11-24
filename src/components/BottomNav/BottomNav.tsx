import type { Tab } from '../../types'
import './BottomNav.css'

const menu: { id: Tab; ikon: string; label: string }[] = [
  { id: 'dashboard', ikon: '▦', label: 'Dashboard' },
  { id: 'koki', ikon: '🍳', label: 'Koki' },
  { id: 'checklist', ikon: '✔', label: 'Checklist' },
  { id: 'supplier', ikon: '☎', label: 'Supplier' },
]

type Props = { aktif: Tab; onPilih: (t: Tab) => void }

export default function BottomNav({ aktif, onPilih }: Props) {
  return (
    <nav className="bottomnav">
      {menu.map(m => (
        <button
          key={m.id}
          className={aktif === m.id ? 'act' : ''}
          onClick={() => onPilih(m.id)}
        >
          <span>{m.ikon}</span>
          {m.label}
        </button>
      ))}
    </nav>
  )
}