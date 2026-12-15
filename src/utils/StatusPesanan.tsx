import type { StatusPesanan } from '../types'

/** Satu-satunya status pesanan yang dipakai: IN ('draft', 'ordered', 'completed', 'cancelled'). */
export const STATUS_PESANAN = [
  'draft',
  'ordered',
  'completed',
  'cancelled',
] as const satisfies readonly StatusPesanan[]

export const adalahStatusPesanan = (s: unknown): s is StatusPesanan =>
  (STATUS_PESANAN as readonly unknown[]).includes(s)

/** Nilai di luar daftar (mis. data lama dari server) dianggap 'draft'. */
export const normalisasiStatus = (s: unknown): StatusPesanan =>
  adalahStatusPesanan(s) ? s : 'draft'

/** Warna tag per status. */
export const TIPE_STATUS: Record<StatusPesanan, 'ok' | 'warn' | 'bad'> = {
  draft: 'warn',
  ordered: 'warn',
  completed: 'ok',
  cancelled: 'bad',
}