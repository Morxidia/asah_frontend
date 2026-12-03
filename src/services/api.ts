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

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  })

  const data = (await res.json().catch(() => ({}))) as { error?: string } & T
  if (!res.ok) {
    throw new Error(data.error || `Permintaan gagal (${res.status})`)
  }
  return data
}

export const api = {
  // Toko / Supplier
  listToko: () => request<Supplier[]>('/api/toko'),
  createToko: (body: SupplierBaru) =>
    request<Supplier>('/api/toko', {
      method: 'POST',
      body: JSON.stringify({ ...body, jenis: body.kategori }),
    }),
  updateToko: (id: number, body: SupplierBaru) =>
    request<Supplier>(`/api/toko/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...body, jenis: body.kategori }),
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
    request<Barang>('/api/barang', { method: 'POST', body: JSON.stringify(body) }),

  // Alur Barang: Pesanan -> Barang Masuk -> Barang Digunakan
  listPesanan: () => request<Pesanan[]>('/api/pesanan'),
  createPesanan: (body: PesananBaru) =>
    request<Pesanan>('/api/pesanan', { method: 'POST', body: JSON.stringify(body) }),

  listBarangMasuk: () => request<BarangMasuk[]>('/api/barang-masuk'),
  createBarangMasuk: (body: BarangMasukBaru) =>
    request<BarangMasuk>('/api/barang-masuk', { method: 'POST', body: JSON.stringify(body) }),

  listBarangDigunakan: () => request<BarangDigunakan[]>('/api/barang-digunakan'),
  createBarangDigunakan: (body: BarangDigunakanBaru) =>
    request<BarangDigunakan>('/api/barang-digunakan', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  // Checklist
  listChecklist: () => request<CekItem[]>('/api/checklist'),
  createChecklist: (teks: string) =>
    request<CekItem>('/api/checklist', { method: 'POST', body: JSON.stringify({ teks }) }),
  toggleChecklist: (id: number) =>
    request<CekItem>(`/api/checklist/${id}/toggle`, { method: 'PATCH' }),

  // Chatbot
  sendChat: (pesan: string, riwayat: unknown[]) =>
    request<{ jawaban: string }>('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ pesan, riwayat }),
    }),
}
