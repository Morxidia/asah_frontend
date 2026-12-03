import type { IncomingMessage, ServerResponse } from 'node:http'
import { db } from '../db.ts'
import {
  HttpError,
  parsePositiveInt,
  readJson,
  requireNonEmptyString,
  sendJson,
} from '../http.ts'

type ChecklistRow = {
  id: number
  teks: string
  selesai: number
}

function formatChecklist(row: ChecklistRow) {
  return {
    id: row.id,
    teks: row.teks,
    selesai: Boolean(row.selesai),
  }
}

export async function handleChecklist(
  method: string,
  segments: string[],
  req: IncomingMessage,
  res: ServerResponse
): Promise<boolean> {
  if (segments[0] !== 'checklist') return false

  // GET /api/checklist
  if (method === 'GET' && segments.length === 1) {
    const rows = db.prepare('SELECT id, teks, selesai FROM checklist_items ORDER BY id ASC').all() as ChecklistRow[]
    sendJson(res, 200, rows.map(formatChecklist))
    return true
  }

  // POST /api/checklist
  if (method === 'POST' && segments.length === 1) {
    const body = await readJson<{ teks?: unknown }>(req)
    const teks = requireNonEmptyString(body.teks, 'Teks checklist')
    const exists = db
      .prepare('SELECT id FROM checklist_items WHERE LOWER(teks) = LOWER(?)')
      .get(teks)
    if (exists) throw new HttpError(409, 'Item itu sudah ada di checklist.')

    const info = db
      .prepare('INSERT INTO checklist_items (teks, selesai) VALUES (?, 0)')
      .run(teks)
    const created = db
      .prepare('SELECT id, teks, selesai FROM checklist_items WHERE id = ?')
      .get(Number(info.lastInsertRowid)) as ChecklistRow
    sendJson(res, 201, formatChecklist(created))
    return true
  }

  // PATCH /api/checklist/:id/toggle
  if (method === 'PATCH' && segments.length === 3 && segments[2] === 'toggle') {
    const id = parsePositiveInt(segments[1], 'ID checklist')
    const current = db
      .prepare('SELECT id, teks, selesai FROM checklist_items WHERE id = ?')
      .get(id) as ChecklistRow | undefined
    if (!current) throw new HttpError(404, 'Item checklist tidak ditemukan')

    const nextState = current.selesai ? 0 : 1
    db.prepare('UPDATE checklist_items SET selesai = ? WHERE id = ?').run(nextState, id)
    sendJson(res, 200, { id: current.id, teks: current.teks, selesai: Boolean(nextState) })
    return true
  }

  return false
}
