import { useEffect, useId, useRef } from 'react'
import type { ChatCart, ChatCartItem, TelegramPreview } from '../../types/chat'
import './ChatCartPanel.css'

const number = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 })

type Props = {
  cart: ChatCart | null
  error: string
  unsupported: boolean
  busy: boolean
  removing: number | null
  preview: TelegramPreview | null
  canConfirmTelegram: boolean
  onRemove: (item: ChatCartItem) => void
  onPreview: () => void
  onConfirm: () => void
  onCancel: () => void
  onRetry: () => void
}

export default function ChatCartPanel({
  cart, error, unsupported, busy, removing, preview, canConfirmTelegram, onRemove, onPreview, onConfirm, onCancel, onRetry,
}: Props) {
  const titleId = useId()
  const previewTitle = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (preview) previewTitle.current?.focus()
  }, [preview])

  return (
    <section className="cb-cart" aria-labelledby={titleId}>
      <h2 id={titleId}>Keranjang belanja</h2>
      {error && <p className="cb-cart-error" role="alert">{error}</p>}
      {unsupported ? (
        <p className="cb-cart-status">Keranjang belum tersedia di API ini. Chat tetap bisa digunakan.</p>
      ) : cart === null ? (
        error
          ? <button type="button" className="ghost" onClick={onRetry}>Coba lagi</button>
          : <p className="cb-cart-status" role="status">Memuat keranjang…</p>
      ) : !cart.items.length ? (
        <p className="cb-cart-status">Keranjang kosong. Tambahkan bahan lewat chat.</p>
      ) : preview ? (
        <section aria-label="Pratinjau Telegram">
          <h3 ref={previewTitle} tabIndex={-1}>Pratinjau Telegram</h3>
          <div className="cb-preview-text">{preview.preview}</div>
          <div className="cb-cart-actions">
            <button type="button" className="ghost" onClick={onCancel} disabled={busy}>Kembali</button>
            {canConfirmTelegram
              ? <button type="button" onClick={onConfirm} disabled={busy}>Konfirmasi kirim</button>
              : <span>Pengiriman perlu konfirmasi Manajemen.</span>}
          </div>
        </section>
      ) : (
        <>
          <ul className="cb-cart-list">
            {cart.items.map(item => (
              <li key={item.id}>
                <div className="cb-cart-item">
                  <strong>{item.materialName}</strong> <span>{number.format(Number(item.quantity))} {item.unit}</span>
                  <small>{item.supplierName ?? 'Supplier belum dipilih'}{item.supplierPublic && ' · Kandidat publik'}</small>
                  {item.needsMaterialReview && <small>Perlu dicocokkan ke Master Bahan</small>}
                </div>
                <button type="button" className="ghost" disabled={busy} onClick={() => onRemove(item)}
                  aria-label={`Hapus ${item.materialName}${item.supplierName ? ' dari ' + item.supplierName : ''}`}>
                  {removing === item.id ? 'Menghapus…' : 'Hapus'}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={onPreview} disabled={busy}>
            {canConfirmTelegram ? 'Pratinjau Telegram' : 'Ajukan ke Manajemen'}
          </button>
        </>
      )}
    </section>
  )
}
