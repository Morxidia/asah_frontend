import { useState, type FormEvent } from 'react'
import { api, type AuthUser } from '../../services/api'
import './Login.css'

type Props = { onMasuk: (user: AuthUser) => void; info?: string }

export default function Login({ onMasuk, info }: Props) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [lihat, setLihat] = useState(false)
  const [error, setError] = useState('')
  const [proses, setProses] = useState(false)

  const kirim = async (e: FormEvent) => {
    e.preventDefault()
    if (proses) return
    setError('')
    setProses(true)
    try {
      onMasuk(await api.login(username.trim(), password))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal login.')
      setProses(false)
    }
  }

  return (
    <div className="login">
      <form className="card login-form" onSubmit={kirim}>
        <div>
          <h1>Masuk ke Sultaf Restaurant</h1>
          <small>Stok dan belanja bahan</small>
        </div>

        {info && <div className="login-info" role="status">{info}</div>}

        <label className="login-field">
          Nama pengguna
          <input
            value={username}
            onChange={e => setUsername(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            disabled={proses}
            required
          />
        </label>

        <div className="login-field">
          <label htmlFor="password">Kata sandi</label>
          <div className="login-password">
            <input
              id="password"
              type={lihat ? 'text' : 'password'}
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="current-password"
              disabled={proses}
              required
            />
            <button
              type="button"
              className="ghost"
              onClick={() => setLihat(v => !v)}
              aria-pressed={lihat}
            >
              {lihat ? 'Sembunyikan' : 'Tampilkan'}
            </button>
          </div>
        </div>

        {error && <div className="login-error" role="alert">{error}</div>}

        <button type="submit" disabled={proses}>
          {proses ? 'Memproses…' : 'Masuk'}
        </button>
      </form>
    </div>
  )
}