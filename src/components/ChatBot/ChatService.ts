import type { Pesan } from '../../types'

/*
  ============================================================
  TITIK SAMBUNG KE TIM AI ENGINEER
  ============================================================
  Semua jawaban chatbot lewat fungsi ini. Tampilan (ChatBot.tsx)
  tidak perlu diubah: cukup ganti isi fungsi ini dengan panggilan
  ke API chatbot.

  Masukan : pesan terbaru dari pengguna + seluruh riwayat percakapan
  Keluaran: teks jawaban dari bot (Promise<string>)

  Contoh setelah API siap (hapus awalan "_" pada nama parameter):

    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pesan, riwayat }),
    })
    const data = await res.json()
    return data.jawaban

  Kalau fungsi ini melempar error, tampilan otomatis menampilkan
  pesan "terjadi kesalahan" kepada pengguna.
*/
export async function kirimPesan(_pesan: string, _riwayat: Pesan[]): Promise<string> {
  // Jeda singkat supaya indikator "mengetik" terlihat. Hapus saat API asli dipasang.
  await new Promise(selesai => setTimeout(selesai, 900))
  return 'Chatbot ini masih dalam pengembangan. Jawaban asli akan muncul di sini setelah tim AI selesai menyambungkannya.'
}