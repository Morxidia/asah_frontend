import { useEffect, useState } from 'react'
import type { Tema } from '../../types'
import './Analitik.css'

// Alamat dashboard analitik (Streamlit). VITE_ANALYTICS_URL didahulukan bila diisi.
const ANALITIK_URL =
  (import.meta.env.VITE_ANALYTICS_URL as string | undefined) ||
  'https://asahds-tpopynu9jaidu2yvv6x4mb.streamlit.app'

// Iframe hanya dipakai di laptop/web. HP dan tablet memakai tombol ke tab baru.
const LAYAR_LAPTOP = '(min-width: 1024px)'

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

function useLayarLaptop(): boolean {
  const [laptop, setLaptop] = useState(() => window.matchMedia(LAYAR_LAPTOP).matches)

  useEffect(() => {
    const mq = window.matchMedia(LAYAR_LAPTOP)
    const ubah = () => setLaptop(mq.matches)
    mq.addEventListener('change', ubah)
    return () => mq.removeEventListener('change', ubah)
  }, [])

  return laptop
}

export default function Analitik({ tema }: { tema: Tema }) {
  const laptop = useLayarLaptop()

  return (
    <>
      <div className="card analitik-info">
        <p>
          Dashboard ini disediakan tim Data Science. Datanya masih simulasi sampai data nyata Sultaf masuk.
        </p>
      </div>

      {laptop ? (
        <iframe
          key={tema}
          className="analitik-frame"
          title="Dashboard analitik belanja"
          src={urlEmbed(ANALITIK_URL, tema)}
          loading="lazy"
        />
      ) : (
        <div className="card analitik-buka">
          <p>Dashboard analitik tampil lebih nyaman di halaman sendiri pada layar kecil.</p>
          <a
            className="analitik-btn"
            href={ANALITIK_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            Buka Dashboard Analitik
          </a>
        </div>
      )}
    </>
  )
}