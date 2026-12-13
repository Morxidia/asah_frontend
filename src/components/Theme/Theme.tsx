import type { Tema } from '../../types'
import './Theme.css'

type Props = { tema: Tema; onUbah: (t: Tema) => void }

const svgProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
}

export default function ThemeToggle({ tema, onUbah }: Props) {
  const gelap = tema === 'gelap'
  const judul = gelap ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'

  return (
    <button
      type="button"
      className="ghost tema-btn"
      title={judul}
      aria-label={judul}
      aria-pressed={gelap}
      onClick={() => onUbah(gelap ? 'terang' : 'gelap')}
    >
      {gelap ? (
        <svg {...svgProps}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        <svg {...svgProps}>
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        </svg>
      )}
    </button>
  )
}