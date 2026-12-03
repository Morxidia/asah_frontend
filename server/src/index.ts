import { createServer } from 'node:http'
import { HttpError, sendError, sendJson } from './http.ts'
import { handleBarang } from './routes/barang.ts'
import { handleChat } from './routes/chat.ts'
import { handleChecklist } from './routes/checklist.ts'
import { handleFlow } from './routes/flow.ts'
import { handleToko } from './routes/toko.ts'

const port = Number(process.env.PORT ?? 3000)

const server = createServer(async (req, res) => {
  try {
    if (req.method === 'OPTIONS') {
      sendJson(res, 204, {})
      return
    }

    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`)
    const method = req.method ?? 'GET'

    if (url.pathname === '/api/health') {
      sendJson(res, 200, { ok: true })
      return
    }

    if (!url.pathname.startsWith('/api/')) {
      throw new HttpError(404, 'Endpoint tidak ditemukan')
    }

    const segments = url.pathname.slice('/api/'.length).split('/').filter(Boolean)

    const handled =
      (await handleToko(method, segments, req, res)) ||
      (await handleBarang(method, segments, req, res)) ||
      (await handleFlow(method, segments, req, res)) ||
      (await handleChecklist(method, segments, req, res)) ||
      (await handleChat(method, segments, req, res))

    if (!handled) {
      throw new HttpError(404, `Rute ${method} ${url.pathname} tidak ditemukan`)
    }
  } catch (err) {
    sendError(res, err)
  }
})

server.listen(port, () => {
  console.log(`Sultaf Inventory API listening on http://localhost:${port}`)
})
