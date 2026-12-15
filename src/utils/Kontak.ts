/** Link grup/kanal Telegram (opsional). Jika kosong, dipakai tautan "bagikan" Telegram. */
const TELEGRAM_URL = import.meta.env.VITE_TELEGRAM_URL as string | undefined

/**
 * Link WhatsApp dengan pesan terisi.
 * - Nomor telepon (0812... / 62812...) -> wa.me/<nomor>?text=...
 * - Link wa.me / whatsapp.com -> ditambah parameter text
 * - Selain itu (kosong / website toko) -> wa.me/?text=... (pilih kontak sendiri)
 */
export function linkWhatsApp(kontak: string | null | undefined, pesan: string): string {
  const raw = kontak?.trim() ?? ''
  const umum = `https://wa.me/?text=${encodeURIComponent(pesan)}`

  if (/^https?:\/\//i.test(raw)) {
    try {
      const u = new URL(raw)
      if (u.hostname === 'wa.me' || u.hostname.endsWith('whatsapp.com')) {
        u.searchParams.set('text', pesan)
        return u.toString()
      }
    } catch {
      // URL tidak valid: pakai tautan umum
    }
    return umum
  }

  const digit = raw.replace(/\D/g, '')
  if (!digit) return umum

  const nomor = digit.startsWith('0') ? `62${digit.slice(1)}` : digit
  return `https://wa.me/${nomor}?text=${encodeURIComponent(pesan)}`
}

/**
 * Link Telegram. Jika VITE_TELEGRAM_URL diisi (mis. link grup), tombol membuka grup itu.
 * Jika tidak, membuka dialog "bagikan" Telegram dengan pesan terisi.
 */
export function linkTelegram(pesan: string): string {
  const grup = TELEGRAM_URL?.trim()
  if (grup) return grup

  return `https://t.me/share/url?url=${encodeURIComponent(window.location.origin)}&text=${encodeURIComponent(pesan)}`
}