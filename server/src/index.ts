
import dotenv from 'dotenv'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'node:http'

import { HttpError, sendError, sendJson } from './http.ts'
import { authenticate } from './auth.ts'

import { handleAuth } from './routes/auth.ts'
import { handleBarang } from './routes/barang.ts'
import { handleChat } from './routes/chat.ts'
import { handleChecklist } from './routes/checklist.ts'
import { handleFlow } from './routes/flow.ts'
import { handleKitchen } from './routes/kitchen.ts'
import { handleToko } from './routes/toko.ts'

// Memuat environment variable dari server/.env
dotenv.config({
  path: resolve(dirname(fileURLToPath(import.meta.url)), '../.env'),
})

const port = Number(process.env.PORT ?? 3000)

const server = createServer(async (req, res) => {
  try {
    // Menangani CORS preflight request
    if (req.method === 'OPTIONS') {
      sendJson(res, 204, {})
      return
    }

    const url = new URL(
      req.url ?? '/',
      `http://${req.headers.host ?? 'localhost'}`
    )

    const method = req.method ?? 'GET'

    // Endpoint pemeriksaan server (publik)
    if (url.pathname === '/api/health') {
      sendJson(res, 200, { ok: true })
      return
    }

    // Memastikan URL menggunakan prefix API
    if (!url.pathname.startsWith('/api/')) {
      throw new HttpError(404, 'Endpoint tidak ditemukan')
    }

    const segments = url.pathname
      .slice('/api/'.length)
      .split('/')
      .filter(Boolean)

    // Endpoint login dapat diakses tanpa token
    const isLogin =
      method === 'POST' &&
      segments.length === 2 &&
      segments[0] === 'auth' &&
      segments[1] === 'login'

    // Semua endpoint selain login wajib memiliki JWT valid
    const authUser = isLogin ? null : await authenticate(req)
    const userId = authUser?.id ?? 1

    // Meneruskan permintaan ke route yang sesuai
    const handled =
      (await handleAuth(method, segments, req, res)) ||
      (await handleToko(method, segments, req, res)) ||
      (await handleBarang(method, segments, req, res)) ||
      (await handleFlow(method, segments, req, res, userId)) ||
      (await handleKitchen(method, segments, req, res, userId)) ||
      (await handleChecklist(method, segments, req, res)) ||
      (await handleChat(method, segments, req, res))

    if (!handled) {
      throw new HttpError(
        404,
        `Rute ${method} ${url.pathname} tidak ditemukan`
      )
    }
  } catch (err) {
    sendError(res, err)
  }
})

server.listen(port, () => {
  console.log(
    `Sultaf Inventory API listening on http://localhost:${port}`
  )
})
