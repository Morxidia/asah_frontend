import type { IncomingMessage, ServerResponse } from 'node:http'
import { db } from '../db.ts'
import { readJson, requireNonEmptyString, sendJson } from '../http.ts'

function replyFromDatabase(pesan: string): string {
  const q = pesan.toLowerCase()

  if (q.includes('menipis') || q.includes('kurang') || q.includes('habis') || q.includes('restock')) {
    const low = db
      .prepare('SELECT nama, stock, min_stok, satuan FROM barang WHERE stock < min_stok ORDER BY nama ASC')
      .all() as { nama: string; stock: number; min_stok: number; satuan: string }[]
    if (low.length === 0) return 'Semua stok barang saat ini aman di atas batas minimum.'
    const list = low.map(b => `${b.nama} (${b.stock}/${b.min_stok} ${b.satuan})`).join(', ')
    return `Barang dengan stok menipis saat ini: ${list}. Anda bisa buat Pesanan di tab Koki → Pesanan.`
  }

  if (q.includes('pesanan') || q.includes('order')) {
    const orders = db
      .prepare(
        `SELECT p.id, t.nama AS toko, p.tanggal, p.status
         FROM pesanan p
         JOIN toko t ON t.id = p.id_toko
         WHERE p.status = 'Menunggu'
         ORDER BY p.id DESC`
      )
      .all() as { id: number; toko: string; tanggal: string; status: string }[]
    if (orders.length === 0) return 'Tidak ada pesanan yang sedang menunggu pengiriman.'
    const list = orders.map(o => `#${o.id} ke ${o.toko} (${o.tanggal})`).join(', ')
    return `Ada ${orders.length} pesanan menunggu: ${list}.`
  }

  if (q.includes('masuk') || q.includes('terima')) {
    const masuk = db
      .prepare(
        `SELECT m.id, t.nama AS toko, m.tanggal
         FROM barang_masuk m
         JOIN toko t ON t.id = m.id_toko
         ORDER BY m.id DESC LIMIT 3`
      )
      .all() as { id: number; toko: string; tanggal: string }[]
    if (masuk.length === 0) return 'Belum ada catatan barang masuk.'
    const list = masuk.map(m => `#${m.id} dari ${m.toko} (${m.tanggal})`).join(', ')
    return `Catatan barang masuk terbaru: ${list}.`
  }

  if (q.includes('pakai') || q.includes('digunakan') || q.includes('keluar')) {
    const pakai = db
      .prepare('SELECT id, tanggal, catatan FROM barang_digunakan ORDER BY id DESC LIMIT 3')
      .all() as { id: number; tanggal: string; catatan: string }[]
    if (pakai.length === 0) return 'Belum ada catatan barang digunakan.'
    const list = pakai.map(p => `#${p.id} (${p.tanggal}${p.catatan ? ` · ${p.catatan}` : ''})`).join(', ')
    return `Pemakaian barang terbaru: ${list}.`
  }

  if (q.includes('toko') || q.includes('supplier')) {
    const active = db
      .prepare('SELECT nama, jenis FROM toko WHERE aktif = 1 ORDER BY nama ASC')
      .all() as { nama: string; jenis: string }[]
    if (active.length === 0) return 'Belum ada toko/supplier aktif.'
    const list = active.map(t => `${t.nama} (${t.jenis})`).join(', ')
    return `Toko/supplier aktif (${active.length}): ${list}.`
  }

  const totalBarang = (db.prepare('SELECT COUNT(*) AS c FROM barang').get() as { c: number }).c
  const totalMenipis = (
    db.prepare('SELECT COUNT(*) AS c FROM barang WHERE stock < min_stok').get() as { c: number }
  ).c
  const totalMenunggu = (
    db.prepare("SELECT COUNT(*) AS c FROM pesanan WHERE status = 'Menunggu'").get() as { c: number }
  ).c

  return `Ringkasan dapur saat ini: ${totalBarang} jenis barang (${totalMenipis} menipis), dan ${totalMenunggu} pesanan menunggu. Coba tanya tentang "stok menipis", "pesanan", "barang masuk", "barang digunakan", atau "toko".`
}

export async function handleChat(
  method: string,
  segments: string[],
  req: IncomingMessage,
  res: ServerResponse
): Promise<boolean> {
  if (method !== 'POST' || segments.length !== 1 || segments[0] !== 'chat') {
    return false
  }

  const body = await readJson<{ pesan?: unknown }>(req)
  const pesan = requireNonEmptyString(body.pesan, 'Pesan')
  const jawaban = replyFromDatabase(pesan)
  sendJson(res, 200, { jawaban })
  return true
}
