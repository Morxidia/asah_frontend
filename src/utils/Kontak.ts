/** Nomor WhatsApp tujuan (format internasional, tanpa +). */
const NOMOR_WA = '6285190968813'

/** Link grup/kanal Telegram (opsional). Jika kosong, dipakai tautan "bagikan" Telegram. */
const TELEGRAM_URL = (import.meta.env.VITE_TELEGRAM_URL as string | undefined)?.trim()

/** Link WhatsApp ke nomor tetap, dengan pesan terisi. */
export function linkWhatsApp(pesan: string): string {
  return `https://wa.me/${NOMOR_WA}?text=${encodeURIComponent(pesan)}`
}

/** Link Telegram: grup dari env jika ada, jika tidak dialog "bagikan" dengan pesan terisi. */
export function linkTelegram(pesan: string): string {
  return (
    TELEGRAM_URL ||
    `https://t.me/share/url?url=${encodeURIComponent(window.location.origin)}&text=${encodeURIComponent(pesan)}`
  )
}