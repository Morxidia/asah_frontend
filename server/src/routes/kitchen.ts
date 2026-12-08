import type { IncomingMessage, ServerResponse } from 'node:http'
import { db, withTransaction } from '../db.ts'
import { HttpError, parsePositiveInt, readJson, requireNumber, sendJson } from '../http.ts'

type KitchenLineRow = {
  id_barang_digunakan: number
  id_barang: number
  nama_barang: string
  satuan: string
  carryover_kemarin: number
  diambil_gudang: number
  sisa_akhir_hari: number
  jumlah: number
}

export function listBarangDigunakan() {
  const headers = db
    .prepare('SELECT id, tanggal, status, catatan, created_at FROM barang_digunakan ORDER BY id DESC')
    .all() as {
    id: number
    tanggal: string
    status: 'open' | 'closed'
    catatan: string
    created_at: string
  }[]

  const lines = db
    .prepare(
      `SELECT l.id_barang_digunakan, l.id_barang, b.nama AS nama_barang, b.satuan,
              l.carryover_kemarin, l.diambil_gudang, l.sisa_akhir_hari, l.jumlah
       FROM list_barang_digunakan l
       JOIN barang b ON b.id = l.id_barang
       ORDER BY b.nama ASC`
    )
    .all() as KitchenLineRow[]

  const byId = new Map<number, Omit<KitchenLineRow, 'id_barang_digunakan'>[]>()
  for (const l of lines) {
    const arr = byId.get(l.id_barang_digunakan) ?? []
    arr.push({
      id_barang: l.id_barang,
      nama_barang: l.nama_barang,
      satuan: l.satuan,
      carryover_kemarin: l.carryover_kemarin,
      diambil_gudang: l.diambil_gudang,
      sisa_akhir_hari: l.sisa_akhir_hari,
      jumlah: l.jumlah,
    })
    byId.set(l.id_barang_digunakan, arr)
  }

  return headers.map(h => ({ ...h, items: byId.get(h.id) ?? [] }))
}

export async function handleKitchen(
  method: string,
  segments: string[],
  req: IncomingMessage,
  res: ServerResponse
): Promise<boolean> {
  if (segments[0] !== 'barang-digunakan' || segments.length !== 1) return false

  if (method === 'GET') {
    sendJson(res, 200, listBarangDigunakan())
    return true
  }

  if (method === 'POST') {
    const body = await readJson<{ tanggal?: unknown; catatan?: unknown; items?: unknown }>(req)
    const tanggal =
      typeof body.tanggal === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.tanggal.trim())
        ? body.tanggal.trim()
        : new Date().toISOString().slice(0, 10)
    const catatan = typeof body.catatan === 'string' ? body.catatan.trim() : ''

    if (!Array.isArray(body.items) || body.items.length === 0) {
      throw new HttpError(400, 'Minimal satu barang harus dipilih')
    }
    const items = body.items.map(entry => {
      const obj = (entry ?? {}) as { id_barang?: unknown; jumlah?: unknown }
      return {
        id_barang: parsePositiveInt(String(obj.id_barang ?? ''), 'ID barang'),
        jumlah: requireNumber(obj.jumlah, 'Jumlah diambil', 0, false),
      }
    })

    const id = withTransaction(() => {
      const findStock = db.prepare('SELECT id, nama, stock, satuan FROM barang WHERE id = ?')
      for (const item of items) {
        const row = findStock.get(item.id_barang) as
          | { id: number; nama: string; stock: number; satuan: string }
          | undefined
        if (!row) throw new HttpError(404, `Barang dengan ID ${item.id_barang} tidak ditemukan`)
        if (row.stock < item.jumlah) {
          throw new HttpError(
            400,
            `Stok ${row.nama} tidak cukup (tersisa ${row.stock} ${row.satuan}, diminta ${item.jumlah} ${row.satuan})`
          )
        }
      }

      const existing = db
        .prepare('SELECT id, status FROM barang_digunakan WHERE tanggal = ?')
        .get(tanggal) as { id: number; status: string } | undefined
      if (existing?.status === 'closed') {
        throw new HttpError(400, `Sesi dapur tanggal ${tanggal} sudah ditutup`)
      }

      const idPakai = existing
        ? existing.id
        : Number(
            db
              .prepare('INSERT INTO barang_digunakan (tanggal, status, catatan) VALUES (?, ?, ?)')
              .run(tanggal, 'open', catatan).lastInsertRowid
          )

      const upsertLine = db.prepare(
        `INSERT INTO list_barang_digunakan (id_barang_digunakan, id_barang, carryover_kemarin, diambil_gudang, sisa_akhir_hari, jumlah)
         VALUES (?, ?, 0, ?, 0, ?)
         ON CONFLICT(id_barang_digunakan, id_barang) DO UPDATE SET
           diambil_gudang = diambil_gudang + excluded.diambil_gudang,
           jumlah = jumlah + excluded.jumlah`
      )
      const subStock = db.prepare(
        "UPDATE barang SET stock = stock - ?, updated_at = datetime('now') WHERE id = ?"
      )
      for (const item of items) {
        upsertLine.run(idPakai, item.id_barang, item.jumlah, item.jumlah)
        subStock.run(item.jumlah, item.id_barang)
      }
      return idPakai
    })

    sendJson(res, 201, listBarangDigunakan().find(d => d.id === id))
    return true
  }

  return false
}
