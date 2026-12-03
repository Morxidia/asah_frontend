import type { IncomingMessage, ServerResponse } from 'node:http'
import { db, withTransaction } from '../db.ts'
import { HttpError, parsePositiveInt, readJson, requireNumber, sendJson } from '../http.ts'

type LineItemInput = {
  id_barang: number
  jumlah: number
}

type LineItemRow = {
  parent_id: number
  id_barang: number
  nama_barang: string
  satuan: string
  jumlah: number
}

function parseFlowItems(raw: unknown): LineItemInput[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new HttpError(400, 'Minimal satu barang harus dipilih')
  }
  const merged = new Map<number, number>()
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') {
      throw new HttpError(400, 'Format item barang tidak valid')
    }
    const obj = entry as { id_barang?: unknown; jumlah?: unknown }
    const idBarang = parsePositiveInt(String(obj.id_barang ?? ''), 'ID barang')
    const jumlah = requireNumber(obj.jumlah, 'Jumlah barang', 0, false)
    merged.set(idBarang, (merged.get(idBarang) ?? 0) + jumlah)
  }
  return [...merged.entries()].map(([id_barang, jumlah]) => ({ id_barang, jumlah }))
}

function defaultToday(raw: unknown): string {
  if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
    return raw.trim()
  }
  return new Date().toISOString().slice(0, 10)
}

function groupLineItems(rows: LineItemRow[]) {
  const byParent = new Map<
    number,
    { id_barang: number; nama_barang: string; satuan: string; jumlah: number }[]
  >()
  for (const r of rows) {
    const arr = byParent.get(r.parent_id) ?? []
    arr.push({
      id_barang: r.id_barang,
      nama_barang: r.nama_barang,
      satuan: r.satuan,
      jumlah: r.jumlah,
    })
    byParent.set(r.parent_id, arr)
  }
  return byParent
}

export function listPesanan() {
  const headers = db
    .prepare(
      `SELECT p.id, p.id_toko, t.nama AS nama_toko, p.tanggal, p.status, p.catatan, p.created_at
       FROM pesanan p
       JOIN toko t ON t.id = p.id_toko
       ORDER BY p.id DESC`
    )
    .all() as {
    id: number
    id_toko: number
    nama_toko: string
    tanggal: string
    status: 'Menunggu' | 'Selesai'
    catatan: string
    created_at: string
  }[]

  const lines = db
    .prepare(
      `SELECT l.id_pesanan AS parent_id, l.id_barang, b.nama AS nama_barang, b.satuan, l.jumlah
       FROM list_barang_pesanan l
       JOIN barang b ON b.id = l.id_barang
       ORDER BY b.nama ASC`
    )
    .all() as LineItemRow[]

  const byOrder = groupLineItems(lines)
  return headers.map(h => ({ ...h, items: byOrder.get(h.id) ?? [] }))
}

export function listBarangMasuk() {
  const headers = db
    .prepare(
      `SELECT m.id, m.id_pesanan, m.id_toko, t.nama AS nama_toko, m.tanggal, m.catatan, m.created_at
       FROM barang_masuk m
       JOIN toko t ON t.id = m.id_toko
       ORDER BY m.id DESC`
    )
    .all() as {
    id: number
    id_pesanan: number | null
    id_toko: number
    nama_toko: string
    tanggal: string
    catatan: string
    created_at: string
  }[]

  const lines = db
    .prepare(
      `SELECT l.id_barang_masuk AS parent_id, l.id_barang, b.nama AS nama_barang, b.satuan, l.jumlah
       FROM list_barang_masuk l
       JOIN barang b ON b.id = l.id_barang
       ORDER BY b.nama ASC`
    )
    .all() as LineItemRow[]

  const byMasuk = groupLineItems(lines)
  return headers.map(h => ({ ...h, items: byMasuk.get(h.id) ?? [] }))
}

export function listBarangDigunakan() {
  const headers = db
    .prepare(
      `SELECT d.id, d.id_pesanan, d.tanggal, d.catatan, d.created_at
       FROM barang_digunakan d
       ORDER BY d.id DESC`
    )
    .all() as {
    id: number
    id_pesanan: number | null
    tanggal: string
    catatan: string
    created_at: string
  }[]

  const lines = db
    .prepare(
      `SELECT l.id_barang_digunakan AS parent_id, l.id_barang, b.nama AS nama_barang, b.satuan, l.jumlah
       FROM list_barang_digunakan l
       JOIN barang b ON b.id = l.id_barang
       ORDER BY b.nama ASC`
    )
    .all() as LineItemRow[]

  const byPakai = groupLineItems(lines)
  return headers.map(h => ({ ...h, items: byPakai.get(h.id) ?? [] }))
}

export async function handleFlow(
  method: string,
  segments: string[],
  req: IncomingMessage,
  res: ServerResponse
): Promise<boolean> {
  const resource = segments[0]

  // Pesanan (Purchase Order)
  if (resource === 'pesanan' && segments.length === 1) {
    if (method === 'GET') {
      sendJson(res, 200, listPesanan())
      return true
    }
    if (method === 'POST') {
      const body = await readJson<{
        id_toko?: unknown
        tanggal?: unknown
        catatan?: unknown
        items?: unknown
      }>(req)
      const idToko = parsePositiveInt(String(body.id_toko ?? ''), 'ID toko')
      const tanggal = defaultToday(body.tanggal)
      const catatan = typeof body.catatan === 'string' ? body.catatan.trim() : ''
      const items = parseFlowItems(body.items)

      const id = withTransaction(() => {
        const info = db
          .prepare('INSERT INTO pesanan (id_toko, tanggal, status, catatan) VALUES (?, ?, ?, ?)')
          .run(idToko, tanggal, 'Menunggu', catatan)
        const idPesanan = Number(info.lastInsertRowid)
        const insertItem = db.prepare(
          'INSERT INTO list_barang_pesanan (id_pesanan, id_barang, jumlah) VALUES (?, ?, ?)'
        )
        for (const item of items) {
          insertItem.run(idPesanan, item.id_barang, item.jumlah)
        }
        return idPesanan
      })

      const created = listPesanan().find(p => p.id === id)
      sendJson(res, 201, created)
      return true
    }
  }

  // Barang Masuk (Receiving -> automatically increments barang.stock & completes linked pesanan)
  if (resource === 'barang-masuk' && segments.length === 1) {
    if (method === 'GET') {
      sendJson(res, 200, listBarangMasuk())
      return true
    }
    if (method === 'POST') {
      const body = await readJson<{
        id_pesanan?: unknown
        id_toko?: unknown
        tanggal?: unknown
        catatan?: unknown
        items?: unknown
      }>(req)
      const idPesanan =
        body.id_pesanan !== undefined && body.id_pesanan !== null && body.id_pesanan !== ''
          ? parsePositiveInt(String(body.id_pesanan), 'ID pesanan')
          : null
      const idToko = parsePositiveInt(String(body.id_toko ?? ''), 'ID toko')
      const tanggal = defaultToday(body.tanggal)
      const catatan = typeof body.catatan === 'string' ? body.catatan.trim() : ''
      const items = parseFlowItems(body.items)

      const id = withTransaction(() => {
        if (idPesanan !== null) {
          const order = db
            .prepare('SELECT id, status FROM pesanan WHERE id = ?')
            .get(idPesanan) as { id: number; status: string } | undefined
          if (!order) throw new HttpError(404, 'Pesanan tidak ditemukan')
          db.prepare("UPDATE pesanan SET status = 'Selesai' WHERE id = ?").run(idPesanan)
        }

        const info = db
          .prepare(
            'INSERT INTO barang_masuk (id_pesanan, id_toko, tanggal, catatan) VALUES (?, ?, ?, ?)'
          )
          .run(idPesanan, idToko, tanggal, catatan)
        const idMasuk = Number(info.lastInsertRowid)

        const insertLine = db.prepare(
          'INSERT INTO list_barang_masuk (id_barang_masuk, id_barang, jumlah) VALUES (?, ?, ?)'
        )
        const addStock = db.prepare(
          "UPDATE barang SET stock = stock + ?, updated_at = datetime('now') WHERE id = ?"
        )
        for (const item of items) {
          insertLine.run(idMasuk, item.id_barang, item.jumlah)
          const updated = addStock.run(item.jumlah, item.id_barang)
          if (updated.changes === 0) {
            throw new HttpError(404, `Barang dengan ID ${item.id_barang} tidak ditemukan`)
          }
        }
        return idMasuk
      })

      const created = listBarangMasuk().find(m => m.id === id)
      sendJson(res, 201, created)
      return true
    }
  }

  // Barang Digunakan (Consumption -> validates & decrements barang.stock)
  if (resource === 'barang-digunakan' && segments.length === 1) {
    if (method === 'GET') {
      sendJson(res, 200, listBarangDigunakan())
      return true
    }
    if (method === 'POST') {
      const body = await readJson<{
        id_pesanan?: unknown
        tanggal?: unknown
        catatan?: unknown
        items?: unknown
      }>(req)
      const idPesanan =
        body.id_pesanan !== undefined && body.id_pesanan !== null && body.id_pesanan !== ''
          ? parsePositiveInt(String(body.id_pesanan), 'ID pesanan')
          : null
      const tanggal = defaultToday(body.tanggal)
      const catatan = typeof body.catatan === 'string' ? body.catatan.trim() : ''
      const items = parseFlowItems(body.items)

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

        const info = db
          .prepare('INSERT INTO barang_digunakan (id_pesanan, tanggal, catatan) VALUES (?, ?, ?)')
          .run(idPesanan, tanggal, catatan)
        const idPakai = Number(info.lastInsertRowid)

        const insertLine = db.prepare(
          'INSERT INTO list_barang_digunakan (id_barang_digunakan, id_barang, jumlah) VALUES (?, ?, ?)'
        )
        const subtractStock = db.prepare(
          "UPDATE barang SET stock = stock - ?, updated_at = datetime('now') WHERE id = ?"
        )
        for (const item of items) {
          insertLine.run(idPakai, item.id_barang, item.jumlah)
          subtractStock.run(item.jumlah, item.id_barang)
        }
        return idPakai
      })

      const created = listBarangDigunakan().find(d => d.id === id)
      sendJson(res, 201, created)
      return true
    }
  }

  return false
}
