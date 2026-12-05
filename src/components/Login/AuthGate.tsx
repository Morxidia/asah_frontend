import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import App from '../../App'
import { api, SESI_HABIS, type AuthUser } from '../../services/api'
import Login from './Login'
import './Login.css'

type Status = 'memeriksa' | 'tamu' | 'masuk' | 'gagal'

export default function AuthGate() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [status, setStatus] = useState<Status>(() => (api.hasToken() ? 'memeriksa' : 'tamu'))
  const [info, setInfo] = useState('')

  // Terapkan tema tersimpan agar halaman login ikut terang/gelap
  useLayoutEffect(() => {
    let tema: string | null = null
    try {
      tema = localStorage.getItem('tema')
    } catch {
      // abaikan jika penyimpanan diblokir
    }
    const gelap = window.matchMedia('(prefers-color-scheme: dark)').matches
    document.documentElement.setAttribute('data-tema', tema ?? (gelap ? 'gelap' : 'terang'))
  }, [])

  const periksaSesi = useCallback(async () => {
    try {
      setUser(await api.me())
      setStatus('masuk')
    } catch {
      // Jika token masih ada, berarti server bermasalah, bukan sesi habis
      setStatus(api.hasToken() ? 'gagal' : 'tamu')
    }
  }, [])

  useEffect(() => {
    if (!api.hasToken()) return
    let aktif = true
    api
      .me()
      .then(u => {
        if (!aktif) return
        setUser(u)
        setStatus('masuk')
      })
      .catch(() => {
        if (aktif) setStatus(api.hasToken() ? 'gagal' : 'tamu')
      })
    return () => {
      aktif = false
    }
  }, [])

  useEffect(() => {
    const sesiHabis = () => {
      setUser(null)
      setStatus('tamu')
      setInfo('Sesi Anda berakhir. Silakan login kembali.')
    }
    window.addEventListener(SESI_HABIS, sesiHabis)
    return () => window.removeEventListener(SESI_HABIS, sesiHabis)
  }, [])

  const masuk = (u: AuthUser) => {
    setInfo('')
    setUser(u)
    setStatus('masuk')
  }

  const keluar = () => {
    api.logout()
    setInfo('')
    setUser(null)
    setStatus('tamu')
  }

  if (status === 'memeriksa') {
    return <div className="login">Memeriksa sesi…</div>
  }

  if (status === 'gagal') {
    return (
      <div className="login">
        <div className="card login-form">
          <div>Tidak dapat memeriksa sesi. Pastikan server API berjalan.</div>
          <button
            onClick={() => {
              setStatus('memeriksa')
              void periksaSesi()
            }}
          >
            Coba lagi
          </button>
          <button className="ghost" onClick={keluar}>Keluar</button>
        </div>
      </div>
    )
  }

  if (status === 'tamu' || !user) {
    return <Login onMasuk={masuk} info={info} />
  }

  return <App user={user} onKeluar={keluar} />
}