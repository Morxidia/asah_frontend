import type { IncomingMessage, ServerResponse } from 'node:http'
import { db } from '../db.ts'
import {
  HttpError,
  parsePositiveInt,
  readJson,
  requireNonEmptyString,
  sendJson,
} from '../http.ts'

type TokoRow = {
  id: number
  nama: string
  jenis: string
  telp: string
  aktif: number
  created_at: string
}

type TokoBody = {
  nama?: unknown
  jenis?: unknown
  kategori?: unknown
  telp?: unknown
  aktif?: unknown
}

function formatToko(row: TokoRow) {
  return {
    id: row.id,
    nama: row.nama,
    jenis: row.jenis,
    kategori: row.jenis,
    telp: row.telp,
    aktif: Boolean(row.aktif),
  }
}

function validateTokoBody(body: TokoBody) {
  const nama = requireNonEmptyString(body.nama, 'Nama toko/supplier')
  const jenis = requireNonEmptyString(body.jenis ?? body.kategori, 'Jenis/kategori')
  const telp = requireNonEmptyString(body.telp, 'Nomor telepon')
  if (telp.replace(/\D/g, '').length < 8) {
    throw new HttpError(400, 'Nomor telepon minimal 8 angka')
  }
  const aktif = body.aktif === undefined ? true : Boolean(body.aktif)
  return { nama, jenis, telp, aktif: aktif ? 1 : 0 }
}

export async function handleToko(
  method: string,
  segments: string[],
  req: IncomingMessage,
  res: ServerResponse
): Promise<boolean> {
  if (segments[0] !== 'toko') return false

  // GET /api/toko
  if (method === 'GET' && segments.length === 1) {
    const rows = db.prepare('SELECT * FROM toko ORDER BY id ASC').all() as TokoRow[]
    sendJson(res, 200, rows.map(formatToko))
    return true
  }

  // POST /api/toko
  if (method === 'POST' && segments.length === 1) {
    const body = await readJson<TokoBody>(req)
    const { nama, jenis, telp, aktif } = validateTokoBody(body)
    const info = db
      .prepare('INSERT INTO toko (nama, jenis, telp, aktif) VALUES (?, ?, ?, ?)')
      .run(nama, jenis, telp, aktif)
    const created = db
      .prepare('SELECT * FROM toko WHERE id = ?')
      .get(Number(info.lastInsertRowid)) as TokoRow
    sendJson(res, 201, formatToko(created))
    return true
  }

  // PUT /api/toko/:id
  if (method === 'PUT' && segments.length === 2) {
    const id = parsePositiveInt(segments[1], 'ID toko')
    const body = await readJson<TokoBody>(req)
    const { nama, jenis, telp, aktif } = validateTokoBody(body)
    const info = db
      .prepare('UPDATE toko SET nama = ?, jenis = ?, telp = ?, aktif = ? WHERE id = ?')
      .run(nama, jenis, telp, aktif, id)
    if (info.changes === 0) throw new HttpError(404, 'Toko tidak ditemukan')
    const updated = db.prepare('SELECT * FROM toko WHERE id = ?').get(id) as TokoRow
    sendJson(res, 200, formatToko(updated))
    return true
  }

  // POST /api/toko/:id/barang -> link Barang dan Toko
  if (method === 'POST' && segments.length === 3 && segments[2] === 'barang') {
    const idToko = parsePositiveInt(segments[1], 'ID toko')
    const body = await readJson<{ id_barang?: unknown }>(req)
    const idBarang = parsePositiveInt(String(body.id_barang ?? ''), 'ID barang')
    db.prepare('INSERT OR IGNORE INTO barang_dan_toko (id_barang, id_toko) VALUES (?, ?)').run(
      idBarang,
      idToko
    )
    sendJson(res, 201, { id_barang: idBarang, id_toko: idToko })
    return true
  }

  // DELETE /api/toko/:id/barang/:barangId -> unlink Barang dan Toko
  if (method === 'DELETE' && segments.length === 4 && segments[2] === 'barang') {
    const idToko = parsePositiveInt(segments[1], 'ID toko')
    const idBarang = parsePositiveInt(segments[3], 'ID barang')
    db.prepare('DELETE FROM barang_dan_toko WHERE id_barang = ? AND id_toko = ?').run(
      idBarang,
      idToko
    )
    sendJson(res, 200, { ok: true })
    return true
  }

  return false
}
