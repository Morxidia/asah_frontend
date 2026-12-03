import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const serverRoot = join(here, '..')
const dataDir = process.env.DB_PATH ? dirname(process.env.DB_PATH) : join(serverRoot, 'data')
const dbPath = process.env.DB_PATH ?? join(dataDir, 'app.db')

mkdirSync(dataDir, { recursive: true })

export const db = new DatabaseSync(dbPath)
db.exec('PRAGMA journal_mode = WAL;')
db.exec('PRAGMA foreign_keys = ON;')

const schemaSql = readFileSync(join(serverRoot, 'schema.sql'), 'utf8')
db.exec(schemaSql)

/** Execute a callback inside an atomic SQLite transaction. */
export function withTransaction<T>(fn: () => T): T {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = fn()
    db.exec('COMMIT')
    return result
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }
}

function seedIfEmpty() {
  const row = db.prepare('SELECT COUNT(*) AS count FROM toko').get() as { count: number }
  if (row.count > 0) return

  withTransaction(() => {
    const insertToko = db.prepare(
      'INSERT INTO toko (nama, jenis, telp, aktif) VALUES (?, ?, ?, ?)'
    )
    const tokoSeed = [
      ['CV Tani Makmur', 'Sayur & buah', '0812-3456-7801', 1],
      ['UD Segar Laut', 'Ikan & seafood', '0813-2233-4410', 1],
      ['PT Daging Prima', 'Daging & unggas', '0821-9876-5522', 1],
      ['Toko Bumbu Nusantara', 'Bumbu & rempah', '0857-1122-3344', 1],
      ['Dairy Fresh', 'Susu & telur', '0877-4455-6677', 0],
    ] as const

    const tokoIds = new Map<string, number>()
    for (const [nama, jenis, telp, aktif] of tokoSeed) {
      const info = insertToko.run(nama, jenis, telp, aktif)
      tokoIds.set(nama, Number(info.lastInsertRowid))
    }

    const insertBarang = db.prepare(
      'INSERT INTO barang (nama, jenis, stock, min_stok, satuan) VALUES (?, ?, ?, ?, ?)'
    )
    const linkBarangToko = db.prepare(
      'INSERT INTO barang_dan_toko (id_barang, id_toko) VALUES (?, ?)'
    )

    const barangSeed = [
      ['Ayam fillet', 'Daging & unggas', 4, 10, 'kg', ['PT Daging Prima']],
      ['Udang segar', 'Ikan & seafood', 12, 8, 'kg', ['UD Segar Laut']],
      ['Tomat', 'Sayur & buah', 3, 6, 'kg', ['CV Tani Makmur']],
      ['Kunyit', 'Bumbu & rempah', 9, 4, 'kg', ['Toko Bumbu Nusantara']],
      ['Telur', 'Susu & telur', 20, 30, 'butir', ['Dairy Fresh', 'CV Tani Makmur']],
    ] as const

    const barangIds = new Map<string, number>()
    for (const [nama, jenis, stock, minStok, satuan, pemasok] of barangSeed) {
      const info = insertBarang.run(nama, jenis, stock, minStok, satuan)
      const barangId = Number(info.lastInsertRowid)
      barangIds.set(nama, barangId)
      for (const namaToko of pemasok) {
        const tokoId = tokoIds.get(namaToko)
        if (tokoId) linkBarangToko.run(barangId, tokoId)
      }
    }

    const today = new Date().toISOString().slice(0, 10)

    // Sample pending order (Pesanan)
    const order1 = db
      .prepare('INSERT INTO pesanan (id_toko, tanggal, status, catatan) VALUES (?, ?, ?, ?)')
      .run(tokoIds.get('PT Daging Prima')!, today, 'Menunggu', 'Restock daging harian')
    db.prepare('INSERT INTO list_barang_pesanan (id_pesanan, id_barang, jumlah) VALUES (?, ?, ?)').run(
      Number(order1.lastInsertRowid),
      barangIds.get('Ayam fillet')!,
      10
    )

    // Sample completed order + Barang Masuk linked to it
    const order2 = db
      .prepare('INSERT INTO pesanan (id_toko, tanggal, status, catatan) VALUES (?, ?, ?, ?)')
      .run(tokoIds.get('UD Segar Laut')!, today, 'Selesai', 'Pengiriman pagi')
    const order2Id = Number(order2.lastInsertRowid)
    db.prepare('INSERT INTO list_barang_pesanan (id_pesanan, id_barang, jumlah) VALUES (?, ?, ?)').run(
      order2Id,
      barangIds.get('Udang segar')!,
      8
    )

    const masuk1 = db
      .prepare('INSERT INTO barang_masuk (id_pesanan, id_toko, tanggal, catatan) VALUES (?, ?, ?, ?)')
      .run(order2Id, tokoIds.get('UD Segar Laut')!, today, 'Diterima kondisi segar')
    db.prepare(
      'INSERT INTO list_barang_masuk (id_barang_masuk, id_barang, jumlah) VALUES (?, ?, ?)'
    ).run(Number(masuk1.lastInsertRowid), barangIds.get('Udang segar')!, 8)

    // Sample usage (Barang Digunakan)
    const pakai1 = db
      .prepare('INSERT INTO barang_digunakan (id_pesanan, tanggal, catatan) VALUES (?, ?, ?)')
      .run(null, today, 'Persiapan masak makan siang')
    db.prepare(
      'INSERT INTO list_barang_digunakan (id_barang_digunakan, id_barang, jumlah) VALUES (?, ?, ?)'
    ).run(Number(pakai1.lastInsertRowid), barangIds.get('Tomat')!, 2)

    const insertCek = db.prepare('INSERT INTO checklist_items (teks, selesai) VALUES (?, ?)')
    const cekSeed = [
      ['Cek suhu daging & seafood saat datang', 0],
      ['Cocokkan jumlah barang dengan surat jalan', 1],
      ['Periksa kesegaran sayur & buah', 0],
      ['Cek tanggal kedaluwarsa', 0],
      ['Simpan di chiller / freezer sesuai jenis', 0],
    ] as const
    for (const [teks, selesai] of cekSeed) {
      insertCek.run(teks, selesai)
    }
  })
}

seedIfEmpty()
