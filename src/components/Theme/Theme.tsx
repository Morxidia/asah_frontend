import type { Tema } from '../../types'
import './Theme.css'

const pilihan: { id: Tema; label: string; judul: string }[] = [
  { id: 'sistem', label: 'Auto', judul: 'Ikut pengaturan perangkat' },
  { id: 'terang', label: '☀', judul: 'Tema terang' },
  { id: 'gelap', label: '☾', judul: 'Tema gelap' },
]

type Props = { tema: Tema; onUbah: (t: Tema) => void }

export default function ThemeToggle({ tema, onUbah }: Props) {
  return (
    <div className="tema" role="group" aria-label="Pilih tema">
      {pilihan.map(p => (
        <button
          key={p.id}
          className={tema === p.id ? 'on' : ''}
          title={p.judul}
          aria-label={p.judul}
          aria-pressed={tema === p.id}
          onClick={() => onUbah(p.id)}
        >
          {p.label}
        </button>
      ))}
    </div>
  )
}