import type { IncomingMessage, ServerResponse } from 'node:http'
import { db, withTransaction } from '../db.ts'
import {
  HttpError,
  parsePositiveInt,
  readJson,
  requireNonEmptyString,
  requireNumber,
  sendJson,
} from '../http.ts'

type BarangRow = {
  id: number
  nama: string
  jenis: string
  stock: number
  min_stok: number
  satuan: string
}

type LinkRow = {
  id_barang: number
  id_toko: number
  nama_toko: string
}

type BarangBody = {
  nama?: unknown
  jenis?: unknown
  stock?: unknown
  min_stok?: unknown
  satuan?: unknown
  toko_ids?: unknown
}

export function listBarangWithToko() {
  const rows = db.prepare('SELECT * FROM barang ORDER BY id ASC').all() as BarangRow[]
  const links = db
    .prepare(
      `SELECT bt.id_barang, bt.id_toko, t.nama AS nama_toko
       FROM barang_dan_toko bt
       JOIN toko t ON t.id = bt.id_toko
       ORDER BY t.nama ASC`
    )
    .all() as LinkRow[]

  const byBarang = new Map<number, { id: number; nama: string }[]>()
  for (const l of links) {
    const arr = byBarang.get(l.id_barang) ?? []
    arr.push({ id: l.id_toko, nama: l.nama_toko })
    byBarang.set(l.id_barang, arr)
  }

  return rows.map(b => ({
    id: b.id,
    nama: b.nama,
    jenis: b.jenis,
    stock: b.stock,
    min_stok: b.min_stok,
    satuan: b.satuan,
    toko: byBarang.get(b.id) ?? [],
  }))
}

function parseTokoIds(raw: unknown): number[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new HttpError(400, 'Pilih minimal satu toko/supplier')
  }
  const unique = new Set<number>()
  for (const val of raw) {
    unique.add(parsePositiveInt(String(val), 'ID toko'))
  }
  return [...unique]
}

export async function handleBarang(
  method: string,
  segments: string[],
  req: IncomingMessage,
  res: ServerResponse
): Promise<boolean> {
  if (segments[0] !== 'barang') return false

  // GET /api/barang
  if (method === 'GET' && segments.length === 1) {
    sendJson(res, 200, listBarangWithToko())
    return true
  }

  // POST /api/barang
  if (method === 'POST' && segments.length === 1) {
    const body = await readJson<BarangBody>(req)
    const nama = requireNonEmptyString(body.nama, 'Nama barang')
    const jenis = requireNonEmptyString(body.jenis, 'Jenis barang')
    const stock = requireNumber(body.stock, 'Stok awal', 0, true)
    const minStok = requireNumber(body.min_stok, 'Batas minimum', 0, false)
    const satuan = requireNonEmptyString(body.satuan, 'Satuan')
    const tokoIds = parseTokoIds(body.toko_ids)

    const id = withTransaction(() => {
      const info = db
        .prepare(
          'INSERT INTO barang (nama, jenis, stock, min_stok, satuan) VALUES (?, ?, ?, ?, ?)'
        )
        .run(nama, jenis, stock, minStok, satuan)
      const barangId = Number(info.lastInsertRowid)
      const linkStmt = db.prepare(
        'INSERT INTO barang_dan_toko (id_barang, id_toko) VALUES (?, ?)'
      )
      for (const tokoId of tokoIds) {
        linkStmt.run(barangId, tokoId)
      }
      return barangId
    })

    const created = listBarangWithToko().find(b => b.id === id)
    sendJson(res, 201, created)
    return true
  }

  // PUT /api/barang/:id/toko -> replace linked Toko for this Barang
  if (method === 'PUT' && segments.length === 3 && segments[2] === 'toko') {
    const idBarang = parsePositiveInt(segments[1], 'ID barang')
    const body = await readJson<{ toko_ids?: unknown }>(req)
    const tokoIds = parseTokoIds(body.toko_ids)

    withTransaction(() => {
      const exists = db.prepare('SELECT id FROM barang WHERE id = ?').get(idBarang)
      if (!exists) throw new HttpError(404, 'Barang tidak ditemukan')
      db.prepare('DELETE FROM barang_dan_toko WHERE id_barang = ?').run(idBarang)
      const linkStmt = db.prepare(
        'INSERT INTO barang_dan_toko (id_barang, id_toko) VALUES (?, ?)'
      )
      for (const tokoId of tokoIds) {
        linkStmt.run(idBarang, tokoId)
      }
    })

    const updated = listBarangWithToko().find(b => b.id === idBarang)
    sendJson(res, 200, updated)
    return true
  }

  return false
}
