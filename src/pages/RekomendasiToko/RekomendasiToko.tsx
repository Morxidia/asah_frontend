import { useEffect, useState } from 'react'
import type { Tema } from '../../types'
import './RekomendasiToko.css'

// Alamat dashboard rekomendasi toko dari tim AI Engineer (Streamlit).
// VITE_REKOMENDASI_URL didahulukan bila diisi. Sementara, untuk percobaan,
// dipakai dashboard Data Science yang sama dengan menu Analitik.
const REKOMENDASI_URL =
  (import.meta.env.VITE_REKOMENDASI_URL as string | undefined) ||
  'https://sultaf.farizefanya.my.id/rekomendasi-ai/'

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

export default function RekomendasiToko({ tema }: { tema: Tema }) {
  const laptop = useLayarLaptop()

  return (
    <>
      <div className="card rektoko-info">
        <p>
          Halaman ini menampilkan dashboard rekomendasi toko dari tim AI Engineer. Untuk sementara masih
          memakai dashboard tim Data Science sebagai percobaan, dan akan diganti dengan dashboard tim AI
          Engineer.
        </p>
      </div>

      {laptop ? (
        <iframe
          key={tema}
          className="rektoko-frame"
          title="Dashboard rekomendasi toko"
          src={urlEmbed(REKOMENDASI_URL, tema)}
          loading="lazy"
        />
      ) : (
        <div className="card rektoko-buka">
          <p>Dashboard rekomendasi toko tampil lebih nyaman di halaman sendiri pada layar kecil.</p>
          <a
            className="rektoko-btn"
            href={REKOMENDASI_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            Buka Dashboard Rekomendasi Toko
          </a>
        </div>
      )}
    </>
  )
}