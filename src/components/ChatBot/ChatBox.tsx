import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { Pesan } from '../../types'
import { kirimPesan } from './ChatService'
import './ChatBot.css'

const sapaan: Pesan = {
  id: 0,
  dari: 'bot',
  teks: 'Halo! Saya asisten Sultaf Restaurant. Fitur ini masih dalam pengembangan, tapi tampilan obrolannya sudah bisa dicoba.',
}

const IkonChat = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z" />
  </svg>
)

const IkonTutup = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M18 6L6 18M6 6l12 12" />
  </svg>
)

const IkonKirim = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M22 2L11 13" />
    <path d="M22 2l-7 20-4-9-9-4z" />
  </svg>
)

export default function ChatBot() {
  const [buka, setBuka] = useState(false)
  const [pesan, setPesan] = useState<Pesan[]>([sapaan])
  const [teks, setTeks] = useState('')
  const [mengetik, setMengetik] = useState(false)

  const idBerikut = useRef(1)
  const daftarRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const el = daftarRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [pesan, mengetik, buka])

  useEffect(() => {
    if (!buka) return
    if (window.matchMedia('(min-width: 768px)').matches) inputRef.current?.focus()
    const tutupEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBuka(false)
    }
    window.addEventListener('keydown', tutupEsc)
    return () => window.removeEventListener('keydown', tutupEsc)
  }, [buka])

  const kirim = async (e: FormEvent) => {
    e.preventDefault()
    const isi = teks.trim()
    if (!isi || mengetik) return

    const baru: Pesan = { id: idBerikut.current++, dari: 'user', teks: isi }
    const riwayat = [...pesan, baru]
    setPesan(riwayat)
    setTeks('')
    setMengetik(true)

    let jawaban: string
    try {
      jawaban = await kirimPesan(isi, riwayat)
    } catch {
      jawaban = 'Maaf, terjadi kesalahan. Coba lagi sebentar lagi.'
    }

    setPesan(p => [...p, { id: idBerikut.current++, dari: 'bot', teks: jawaban }])
    setMengetik(false)
  }

  return (
    <>
      {!buka && (
        <button className="cb-fab" onClick={() => setBuka(true)} aria-label="Buka chatbot">
          <IkonChat />
        </button>
      )}

      {buka && (
        <section className="cb-panel" role="dialog" aria-label="Chatbot asisten">
          <header className="cb-atas">
            <div className="cb-judul">
              <span className="cb-avatar"><IkonChat /></span>
              <div>
                <b>Asisten Sultaf</b>
                <small>Asisten virtual</small>
              </div>
            </div>
            <button className="cb-tutup" onClick={() => setBuka(false)} aria-label="Tutup chatbot">
              <IkonTutup />
            </button>
          </header>

          <div className="cb-daftar" ref={daftarRef} aria-live="polite">
            {pesan.map(p => (
              <div key={p.id} className={`cb-pesan ${p.dari}`}>{p.teks}</div>
            ))}
            {mengetik && (
              <div className="cb-pesan bot cb-ketik" aria-label="Bot sedang mengetik">
                <i /><i /><i />
              </div>
            )}
          </div>

          <form className="cb-form" onSubmit={kirim}>
            <input
              ref={inputRef}
              className="cb-input"
              value={teks}
              onChange={e => setTeks(e.target.value)}
              placeholder="Tulis pesan…"
              aria-label="Tulis pesan"
            />
            <button type="submit" className="cb-kirim" disabled={!teks.trim() || mengetik} aria-label="Kirim">
              <IkonKirim />
            </button>
          </form>
        </section>
      )}
    </>
  )
}