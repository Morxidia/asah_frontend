import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { api, ApiRequestError } from '../../services/api'
import type { Pesan } from '../../types'
import ChatCartPanel from './ChatCartPanel'
import ChatComposer from './ChatComposer'
import { conversationFor, newConversationFor } from './ChatService'
import type { ChatCart, ChatCartItem, TelegramPreview } from '../../types/chat'
import './ChatBot.css'

const sapaan: Pesan = {
  id: 0,
  dari: 'bot',
  teks: 'Halo! Saya asisten Sultaf Restaurant. Saya bisa cek stok, cari supplier, dan siapkan draft belanja.',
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

const errorText = (error: unknown, fallback: string) => error instanceof ApiRequestError ? error.message : fallback

function latestCart(previous: ChatCart | null, next: ChatCart) {
  return previous?.conversationId === next.conversationId && previous.version > next.version ? previous : next
}

export default function ChatBot({ userId, canConfirmTelegram }: { userId: number; canConfirmTelegram: boolean }) {
  const [buka, setBuka] = useState(false)
  const [pesan, setPesan] = useState<Pesan[]>([sapaan])
  const [teks, setTeks] = useState('')
  const [busy, setBusy] = useState(false)
  const [conversationId, setConversationId] = useState(() => conversationFor(userId))
  const [cartSnapshot, setCart] = useState<ChatCart | null>(null)
  const [cartOpen, setCartOpen] = useState(false)
  const [cartError, setCartError] = useState('')
  const [unsupported, setUnsupported] = useState(false)
  const [reload, setReload] = useState(0)
  const [removing, setRemoving] = useState<number | null>(null)
  const [preview, setPreview] = useState<TelegramPreview | null>(null)

  const idBerikut = useRef(1)
  const busyRef = useRef(false)
  const daftarRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const openRef = useRef<HTMLButtonElement>(null)
  const cart = cartSnapshot?.conversationId === conversationId ? cartSnapshot : null
  const activePreview = cart && preview?.version === cart.version ? preview : null

  useEffect(() => {
    const el = daftarRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [pesan, busy, buka, cartOpen])

  useEffect(() => {
    if (!buka) return
    if (window.matchMedia('(min-width: 768px)').matches) inputRef.current?.focus()
    const tutupEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setBuka(false)
        requestAnimationFrame(() => openRef.current?.focus())
      }
    }
    window.addEventListener('keydown', tutupEsc)
    return () => window.removeEventListener('keydown', tutupEsc)
  }, [buka])

  useEffect(() => {
    if (!buka) return
    const controller = new AbortController()
    api.chatCart(conversationId, controller.signal).then(({ cart: incoming }) => {
      if (controller.signal.aborted) return
      if (incoming?.conversationId === conversationId && Array.isArray(incoming.items)) {
        setCart(previous => latestCart(previous, incoming))
        setUnsupported(false)
      } else {
        setUnsupported(true)
      }
    }).catch(error => {
      if (controller.signal.aborted) return
      if (error instanceof ApiRequestError && [404, 405, 501].includes(error.status)) {
        setUnsupported(true)
      } else {
        setCartError(errorText(error, 'Keranjang gagal dimuat.'))
      }
    })
    return () => controller.abort()
  }, [buka, conversationId, reload])

  const addMessage = (dari: Pesan['dari'], isi: string) => {
    const message = { id: idBerikut.current++, dari, teks: isi }
    setPesan(messages => [...messages, message])
  }

  const runAction = async (action: () => Promise<void>) => {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    try {
      await action()
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  const sendChat = (isi: string, source: 'composer' | 'preview' | 'confirm') => runAction(async () => {
    if (source === 'composer') {
      addMessage('user', isi)
      setTeks('')
    } else setCartError('')
    const isConfirmation = source === 'confirm' || /^konfirmasi\s+telegram\b/i.test(isi)
    if (isConfirmation) setPreview(null)
    try {
      const result = await api.sendChat(isi, conversationId)
      if (result.cart?.conversationId === conversationId) {
        const incoming = result.cart
        setCart(previous => latestCart(previous, incoming))
        setCartError('')
      }
      if (result.telegram) {
        setPreview(result.telegram)
        setCartOpen(true)
      } else {
        addMessage('bot', result.jawaban || 'Asisten belum menerima jawaban yang bisa ditampilkan.')
      }
    } catch (error) {
      addMessage('bot', isConfirmation
        ? 'Status pengiriman belum bisa dipastikan. Cek grup Telegram sebelum mencoba lagi.'
        : errorText(error, 'Pesan gagal diproses. Coba lagi sebentar lagi.'))
    }
  })

  const kirim = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const isi = teks.trim()
    if (isi) void sendChat(isi, 'composer')
  }

  const removeItem = (item: ChatCartItem) => runAction(async () => {
    setRemoving(item.id)
    setCartError('')
    try {
      const { cart: updated } = await api.deleteChatCartItem(item.id, conversationId)
      setCart(previous => latestCart(previous, updated))
      setPreview(null)
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 404) setReload(count => count + 1)
      setCartError(errorText(error, 'Bahan gagal dihapus. Coba lagi sebentar lagi.'))
    } finally {
      setRemoving(null)
    }
  })

  const confirmTelegram = () => {
    if (!activePreview || busyRef.current) return
    if (Date.now() >= Date.parse(activePreview.expiresAt)) {
      setPreview(null)
      setCartError('Pratinjau Telegram kedaluwarsa. Buat pratinjau baru untuk mengirim.')
      return
    }
    void sendChat(`Konfirmasi Telegram ${activePreview.code}`, 'confirm')
  }

  const startConversation = () => {
    if (busyRef.current) return
    setConversationId(newConversationFor(userId))
    setPesan([sapaan])
    setTeks('')
    setCart(null)
    setCartOpen(false)
    setCartError('')
    setUnsupported(false)
    setPreview(null)
    inputRef.current?.focus()
  }

  const closeChat = () => {
    setBuka(false)
    requestAnimationFrame(() => openRef.current?.focus())
  }

  return (
    <>
      {!buka && (
        <button ref={openRef} className="cb-fab" onClick={() => setBuka(true)} aria-label="Buka chatbot">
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
            <button className="cb-tutup" onClick={closeChat} aria-label="Tutup chatbot">
              <IkonTutup />
            </button>
          </header>

          <div className="cb-toolbar">
            <button type="button" className="ghost" onClick={startConversation} disabled={busy}>Percakapan baru</button>
            <button type="button" className="ghost" aria-expanded={cartOpen} onClick={() => setCartOpen(open => !open)}>
              Keranjang{cart ? ` (${cart.items.length})` : ''}
            </button>
          </div>
          {cartOpen && (
            <ChatCartPanel cart={cart} error={cartError} unsupported={unsupported && !cart} busy={busy}
              removing={removing} preview={activePreview} canConfirmTelegram={canConfirmTelegram} onRemove={removeItem}
              onPreview={() => void sendChat(canConfirmTelegram ? 'Kirim keranjang ke Telegram' : 'Kirim ke manajemen', 'preview')}
              onConfirm={confirmTelegram} onCancel={() => setPreview(null)}
              onRetry={() => {
                setCartError('')
                setReload(count => count + 1)
              }} />
          )}

          <div className="cb-daftar" ref={daftarRef} role="log" aria-label="Riwayat percakapan">
            {pesan.map(p => (
              <div key={p.id} className={`cb-pesan ${p.dari}`}>{p.teks}</div>
            ))}
            {busy && removing === null && (
              <div className="cb-pesan bot cb-ketik" aria-label="Bot sedang mengetik">
                <i /><i /><i />
              </div>
            )}
          </div>

          <ChatComposer value={teks} blocked={busy} inputRef={inputRef} onChange={setTeks} onSubmit={kirim} />
        </section>
      )}
    </>
  )
}
