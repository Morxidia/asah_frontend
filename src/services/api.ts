import type {
  Barang,
  BarangBaru,
  BarangDigunakan,
  BarangDigunakanBaru,
  BarangMasuk,
  BarangMasukBaru,
  CekItem,
  Pesanan,
  PesananBaru,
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
  autoOrderLowStock: () =>
    request<Pesanan>('/api/pesanan/auto-low-stock', {
      method: 'POST',
    }),
  toggleOrderItemCheck: (idPesanan: number, idBarang: number) =>
    request<{ is_checked: boolean }>(`/api/pesanan/${idPesanan}/items/${idBarang}/check`, {
      method: 'PATCH',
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

  // Checklist
  listChecklist: () => request<CekItem[]>('/api/checklist'),
  createChecklist: (teks: string) =>
    request<CekItem>('/api/checklist', {
      method: 'POST',
      body: JSON.stringify({ teks }),
    }),
  toggleChecklist: (id: number) =>
    request<CekItem>(`/api/checklist/${id}/toggle`, {
      method: 'PATCH',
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
