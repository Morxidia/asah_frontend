import type {
  Barang,
  BarangBaru,
  BarangDigunakan,
  BarangDigunakanBaru,
  BarangMasuk,
  BarangMasukBaru,
  Pesanan,
  PesananBaru,
  StatusPesanan,
  Supplier,
  SupplierBaru,
} from '../types'
import type { ChatCart, ChatResponse } from '../types/chat'

const TOKEN_KEY = 'asah_kece_token'
export const SESI_HABIS = 'asah-kece:sesi-habis'

export type AuthUser = {
  id: number
  nama: string
  username: string
  role: 'KOKI' | 'LOGISTIK' | 'MANAJEMEN'
}

type LoginResponse = {
  token: string
  user: AuthUser
}

export class ApiRequestError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

function saveToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY)
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers)

  headers.set('Content-Type', 'application/json')

  const token = getToken()
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const res = await fetch(path, {
    ...init,
    headers,
  })

  const data = (await res.json().catch(() => ({}))) as { error?: string; jawaban?: string } & T

  if (!res.ok) {
    if (res.status === 401 && path !== '/api/auth/login') {
      clearToken()
      window.dispatchEvent(new Event(SESI_HABIS))
    }

    throw new ApiRequestError(res.status, data.error || data.jawaban || `Permintaan gagal (${res.status})`)
  }

  return data
}

/** Ambil angka harga dari respons: `12000`, `{ harga_satuan }`, `{ harga }`, atau `{ unit_price }`. */
function ekstrakHarga(data: unknown): number | null {
  if (typeof data === 'number') return Number.isFinite(data) ? data : null

  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>

    for (const kunci of ['harga_satuan', 'harga', 'unit_price']) {
      const nilai = obj[kunci]
      if (typeof nilai === 'number' && Number.isFinite(nilai)) return nilai
    }
  }

  return null
}

export const api = {
  // Autentikasi
  hasToken: (): boolean => getToken() !== null,

  login: async (username: string, password: string): Promise<AuthUser> => {
    const result = await request<LoginResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    })

    saveToken(result.token)
    return result.user
  },

  me: async (): Promise<AuthUser> => {
    const result = await request<{ user: AuthUser }>('/api/auth/me')
    return result.user
  },

  logout: (): void => {
    clearToken()
  },

  // Toko / Supplier
  listToko: () => request<Supplier[]>('/api/toko'),
  createToko: (body: SupplierBaru) =>
    request<Supplier>('/api/toko', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateToko: (id: number, body: SupplierBaru) =>
    request<Supplier>(`/api/toko/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  linkBarangToko: (idToko: number, idBarang: number) =>
    request<{ id_barang: number; id_toko: number }>(`/api/toko/${idToko}/barang`, {
      method: 'POST',
      body: JSON.stringify({ id_barang: idBarang }),
    }),
  unlinkBarangToko: (idToko: number, idBarang: number) =>
    request<{ ok: boolean }>(`/api/toko/${idToko}/barang/${idBarang}`, {
      method: 'DELETE',
    }),

  // Barang
  listBarang: () => request<Barang[]>('/api/barang'),
  createBarang: (body: BarangBaru) =>
    request<Barang>('/api/barang', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  /** Harga satuan (untuk 1 satuan barang) di sebuah toko. `null` bila belum ada harga. */
  getHargaBarangToko: async (idBarang: number, idToko: number): Promise<number | null> =>
    ekstrakHarga(await request<unknown>(`/api/barang/${idBarang}/toko/${idToko}/harga`)),

  // Alur Barang: Pesanan -> Barang Masuk -> Barang Digunakan
  listPesanan: () => request<Pesanan[]>('/api/pesanan'),
  createPesanan: (body: PesananBaru) =>
    request<Pesanan>('/api/pesanan', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  deletePesanan: (id: number) =>
    request<{ ok: boolean }>(`/api/pesanan/${id}`, {
      method: 'DELETE',
    }),
  updatePesananStatus: (id: number, status: StatusPesanan) =>
    request<Pesanan>(`/api/pesanan/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  autoOrderLowStock: () =>
    request<Pesanan>('/api/pesanan/auto-low-stock', {
      method: 'POST',
    }),

  listBarangMasuk: () => request<BarangMasuk[]>('/api/barang-masuk'),
  createBarangMasuk: (body: BarangMasukBaru) =>
    request<BarangMasuk>('/api/barang-masuk', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  listBarangDigunakan: () => request<BarangDigunakan[]>('/api/barang-digunakan'),
  createBarangDigunakan: (body: BarangDigunakanBaru) =>
    request<BarangDigunakan>('/api/barang-digunakan', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  // Chatbot
  sendChat: (pesan: string, conversationId: string) =>
    request<ChatResponse>('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ pesan, conversationId }),
    }),
  chatCart: (conversationId: string, signal?: AbortSignal) =>
    request<{ cart: ChatCart }>(`/api/chat/cart?conversationId=${encodeURIComponent(conversationId)}`, { signal }),
  deleteChatCartItem: (id: number, conversationId: string) =>
    request<{ cart: ChatCart }>(`/api/chat/cart/items/${id}?conversationId=${encodeURIComponent(conversationId)}`, {
      method: 'DELETE',
    }),
}