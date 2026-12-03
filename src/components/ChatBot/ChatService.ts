import { api } from '../../services/api'
import type { Pesan } from '../../types'

export async function kirimPesan(pesan: string, riwayat: Pesan[]): Promise<string> {
  const data = await api.sendChat(pesan, riwayat)
  return data.jawaban
}
