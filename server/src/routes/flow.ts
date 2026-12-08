import type { IncomingMessage, ServerResponse } from 'node:http'
import { db, withTransaction } from '../db.ts'
import { HttpError, parsePositiveInt, readJson, requireNumber, sendJson } from '../http.ts'

type FlowInput = { id_barang: number; id_toko: number | null; jumlah: number; harga: number }

function parseItems(raw: unknown): FlowInput[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new HttpError(400, 'Minimal satu barang harus dipilih')
  }
  const merged = new Map<number, FlowInput>()
  for (const entry of raw) {
    const obj = (entry ?? {}) as {
      id_barang?: unknown; id_toko?: unknown; jumlah?: unknown
      harga_dibayar?: unknown; estimasi_harga_satuan?: unknown
    }
    const id_barang = parsePositiveInt(String(obj.id_barang ?? ''), 'ID barang')
    const id_toko = obj.id_toko ? parsePositiveInt(String(obj.id_toko), 'ID toko') : null
    const jumlah = requireNumber(obj.jumlah, 'Jumlah barang', 0, false)
    const rawHarga = obj.harga_dibayar ?? obj.estimasi_harga_satuan
    const harga = rawHarga !== undefined && rawHarga !== '' ? requireNumber(rawHarga, 'Harga', 0, true) : 0
    const prev = merged.get(id_barang)
    merged.set(id_barang, {
      id_barang,
      id_toko: id_toko ?? prev?.id_toko ?? null,
      jumlah: (prev?.jumlah ?? 0) + jumlah,
      harga: harga || (prev?.harga ?? 0),
    })
  }
  return [...merged.values()]
}

const todayIso = (raw: unknown) =>
  typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.trim())
    ? raw.trim()
    : new Date().toISOString().slice(0, 10)

export function listPesanan() {
  const headers = db
    .prepare(
      `SELECT p.id, p.id_toko, COALESCE(t.nama, 'Multi-toko') AS nama_toko,
              p.tanggal, p.status, p.estimasi_total, p.catatan, p.created_at
       FROM pesanan p LEFT JOIN toko t ON t.id = p.id_toko ORDER BY p.id DESC`
    )
    .all() as { id: number; id_toko: number | null; nama_toko: string; tanggal: string; status: string; estimasi_total: number; catatan: string }[]

  const lines = db
    .prepare(
      `SELECT l.id_pesanan, l.id_barang, l.id_toko, t.nama AS nama_toko,
              b.nama AS nama_barang, b.satuan, l.jumlah, l.estimasi_harga_satuan, l.is_checked
       FROM list_barang_pesanan l
       JOIN barang b ON b.id = l.id_barang
       LEFT JOIN toko t ON t.id = l.id_toko
       ORDER BY COALESCE(t.nama, ''), b.nama ASC`
    )
    .all() as {
    id_pesanan: number; id_barang: number; id_toko: number | null; nama_toko: string | null
    nama_barang: string; satuan: string; jumlah: number; estimasi_harga_satuan: number; is_checked: number
  }[]

  const byId = new Map<number, unknown[]>()
  for (const l of lines) {
    const arr = byId.get(l.id_pesanan) ?? []
    arr.push({ ...l, is_checked: Boolean(l.is_checked) })
    byId.set(l.id_pesanan, arr)
  }
  return headers.map(h => ({ ...h, items: byId.get(h.id) ?? [] }))
}

export function listBarangMasuk() {
  const headers = db
    .prepare(
      `SELECT m.id, m.id_pesanan, m.id_toko, COALESCE(t.nama, 'Multi-toko') AS nama_toko,
              m.tanggal, m.total_biaya, m.catatan, m.created_at
       FROM barang_masuk m LEFT JOIN toko t ON t.id = m.id_toko ORDER BY m.id DESC`
    )
    .all() as { id: number; id_pesanan: number | null; id_toko: number | null; nama_toko: string; tanggal: string; total_biaya: number; catatan: string }[]

  const lines = db
    .prepare(
      `SELECT l.id_barang_masuk, l.id_barang, l.id_toko, t.nama AS nama_toko,
              b.nama AS nama_barang, b.satuan, l.jumlah, l.harga_dibayar
       FROM list_barang_masuk l
       JOIN barang b ON b.id = l.id_barang
       LEFT JOIN toko t ON t.id = l.id_toko
       ORDER BY b.nama ASC`
    )
    .all() as { id_barang_masuk: number; id_barang: number; id_toko: number | null; nama_toko: string | null; nama_barang: string; satuan: string; jumlah: number; harga_dibayar: number }[]

  const byId = new Map<number, unknown[]>()
  for (const l of lines) {
    const arr = byId.get(l.id_barang_masuk) ?? []
    arr.push(l)
    byId.set(l.id_barang_masuk, arr)
  }
  return headers.map(h => ({ ...h, items: byId.get(h.id) ?? [] }))
}

export async function handleFlow(method: string, segments: string[], req: IncomingMessage, res: ServerResponse): Promise<boolean> {
  const [resource, idStr, sub, barangIdStr, action] = segments

  if (resource === 'pesanan' && segments.length === 1) {
    if (method === 'GET') { sendJson(res, 200, listPesanan()); return true }
    if (method === 'POST') {
      const body = await readJson<{ id_toko?: unknown; tanggal?: unknown; catatan?: unknown; items?: unknown }>(req)
      const fallbackToko = body.id_toko ? parsePositiveInt(String(body.id_toko), 'ID toko') : null
      const items = parseItems(body.items).map(it => ({ ...it, id_toko: it.id_toko ?? fallbackToko }))

      const id = withTransaction(() => {
        const findPrice = db.prepare('SELECT harga_satuan FROM barang_dan_toko WHERE id_barang = ? AND id_toko = ?')
        const resolved = items.map(it => {
          const row = it.id_toko ? (findPrice.get(it.id_barang, it.id_toko) as { harga_satuan: number } | undefined) : undefined
          return { ...it, harga: it.harga || row?.harga_satuan || 0 }
        })
        const tokoSet = new Set(resolved.map(r => r.id_toko).filter((x): x is number => x !== null))
        const headerToko = tokoSet.size === 1 ? [...tokoSet][0] : null
        const estimasiTotal = resolved.reduce((s, r) => s + r.jumlah * r.harga, 0)

        const orderId = Number(
          db.prepare('INSERT INTO pesanan (id_toko, tanggal, status, estimasi_total, catatan) VALUES (?, ?, ?, ?, ?)')
            .run(headerToko, todayIso(body.tanggal), 'ordered', estimasiTotal, typeof body.catatan === 'string' ? body.catatan.trim() : '').lastInsertRowid
        )
        const ins = db.prepare(
          'INSERT INTO list_barang_pesanan (id_pesanan, id_barang, id_toko, jumlah, estimasi_harga_satuan) VALUES (?, ?, ?, ?, ?)'
        )
        for (const it of resolved) ins.run(orderId, it.id_barang, it.id_toko, it.jumlah, it.harga)
        return orderId
      })
      sendJson(res, 201, listPesanan().find(p => p.id === id))
      return true
    }
  }

  if (resource === 'pesanan' && idStr === 'auto-low-stock' && method === 'POST' && segments.length === 2) {
    const low = db.prepare(
      `SELECT b.id, b.stock, b.min_stok, bt.id_toko, bt.harga_satuan
       FROM barang b
       LEFT JOIN barang_dan_toko bt ON bt.id_barang = b.id AND bt.is_preferred = 1
       WHERE b.stock <= b.min_stok`
    ).all() as { id: number; stock: number; min_stok: number; id_toko: number | null; harga_satuan: number | null }[]
    if (low.length === 0) throw new HttpError(400, 'Tidak ada barang dengan stok menipis')

    const id = withTransaction(() => {
      const tokoSet = new Set(low.map(x => x.id_toko).filter((x): x is number => x !== null))
      const headerToko = tokoSet.size === 1 ? [...tokoSet][0] : null
      const total = low.reduce((sum, x) => sum + Math.max(Math.ceil(x.min_stok - x.stock), 1) * (x.harga_satuan ?? 0), 0)
      const orderId = Number(
        db.prepare('INSERT INTO pesanan (id_toko, tanggal, status, estimasi_total, catatan) VALUES (?, ?, ?, ?, ?)')
          .run(headerToko, todayIso(null), 'ordered', total, 'Belanja otomatis dari stok menipis').lastInsertRowid
      )
      const ins = db.prepare(
        'INSERT INTO list_barang_pesanan (id_pesanan, id_barang, id_toko, jumlah, estimasi_harga_satuan) VALUES (?, ?, ?, ?, ?)'
      )
      for (const x of low) ins.run(orderId, x.id, x.id_toko, Math.max(Math.ceil(x.min_stok - x.stock), 1), x.harga_satuan ?? 0)
      return orderId
    })
    sendJson(res, 201, listPesanan().find(p => p.id === id))
    return true
  }

  if (resource === 'pesanan' && sub === 'items' && action === 'check' && method === 'PATCH' && segments.length === 5) {
    const idPesanan = parsePositiveInt(idStr, 'ID pesanan')
    const idBarang = parsePositiveInt(barangIdStr, 'ID barang')
    const row = db.prepare('SELECT is_checked FROM list_barang_pesanan WHERE id_pesanan = ? AND id_barang = ?')
      .get(idPesanan, idBarang) as { is_checked: number } | undefined
    if (!row) throw new HttpError(404, 'Item pesanan tidak ditemukan')
    db.prepare('UPDATE list_barang_pesanan SET is_checked = ? WHERE id_pesanan = ? AND id_barang = ?')
      .run(row.is_checked ? 0 : 1, idPesanan, idBarang)
    sendJson(res, 200, { is_checked: !row.is_checked })
    return true
  }

  if (resource === 'barang-masuk' && segments.length === 1) {
    if (method === 'GET') { sendJson(res, 200, listBarangMasuk()); return true }
    if (method === 'POST') {
      const body = await readJson<{ id_pesanan?: unknown; id_toko?: unknown; tanggal?: unknown; catatan?: unknown; items?: unknown }>(req)
      const idPesanan = body.id_pesanan ? parsePositiveInt(String(body.id_pesanan), 'ID pesanan') : null
      const fallbackToko = body.id_toko ? parsePositiveInt(String(body.id_toko), 'ID toko') : null
      const items = parseItems(body.items).map(it => ({ ...it, id_toko: it.id_toko ?? fallbackToko }))

      const id = withTransaction(() => {
        if (idPesanan !== null) {
          const upd = db.prepare("UPDATE pesanan SET status = 'completed' WHERE id = ? AND status IN ('draft', 'ordered')").run(idPesanan)
          if (upd.changes === 0) throw new HttpError(400, 'Pesanan tidak ditemukan atau sudah selesai')
        }
        const tokoSet = new Set(items.map(r => r.id_toko).filter((x): x is number => x !== null))
        const headerToko = tokoSet.size === 1 ? [...tokoSet][0] : fallbackToko
        const totalBiaya = items.reduce((s, it) => s + it.jumlah * it.harga, 0)
        const idMasuk = Number(
          db.prepare('INSERT INTO barang_masuk (id_pesanan, id_toko, tanggal, total_biaya, catatan) VALUES (?, ?, ?, ?, ?)')
            .run(idPesanan, headerToko, todayIso(body.tanggal), totalBiaya, typeof body.catatan === 'string' ? body.catatan.trim() : '').lastInsertRowid
        )
        const ins = db.prepare('INSERT INTO list_barang_masuk (id_barang_masuk, id_barang, id_toko, jumlah, harga_dibayar) VALUES (?, ?, ?, ?, ?)')
        const addStock = db.prepare("UPDATE barang SET stock = stock + ?, updated_at = datetime('now') WHERE id = ?")
        const upsertPrice = db.prepare(
          `INSERT INTO barang_dan_toko (id_barang, id_toko, harga_satuan, updated_at) VALUES (?, ?, ?, datetime('now'))
           ON CONFLICT(id_barang, id_toko) DO UPDATE SET harga_satuan = excluded.harga_satuan, updated_at = datetime('now')`
        )
        for (const it of items) {
          ins.run(idMasuk, it.id_barang, it.id_toko, it.jumlah, it.harga)
          if (addStock.run(it.jumlah, it.id_barang).changes === 0) throw new HttpError(404, `Barang ${it.id_barang} tidak ditemukan`)
          if (it.id_toko && it.harga > 0) upsertPrice.run(it.id_barang, it.id_toko, it.harga)
        }
        return idMasuk
      })
      sendJson(res, 201, listBarangMasuk().find(m => m.id === id))
      return true
    }
  }
  return false
}
