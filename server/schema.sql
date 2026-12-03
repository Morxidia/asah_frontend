PRAGMA foreign_keys = ON;

-- 1. Master Toko (Supplier / Store)
CREATE TABLE IF NOT EXISTS toko (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nama TEXT NOT NULL UNIQUE,
  jenis TEXT NOT NULL,
  telp TEXT NOT NULL,
  aktif INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 2. Master Barang (Ingredients / Goods)
CREATE TABLE IF NOT EXISTS barang (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nama TEXT NOT NULL UNIQUE,
  jenis TEXT NOT NULL,
  stock REAL NOT NULL DEFAULT 0 CHECK (stock >= 0),
  min_stok REAL NOT NULL DEFAULT 1 CHECK (min_stok > 0),
  satuan TEXT NOT NULL DEFAULT 'kg',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 3. Junction: Barang dan Toko (Many-to-Many)
CREATE TABLE IF NOT EXISTS barang_dan_toko (
  id_barang INTEGER NOT NULL,
  id_toko INTEGER NOT NULL,
  PRIMARY KEY (id_barang, id_toko),
  FOREIGN KEY (id_barang) REFERENCES barang(id) ON DELETE CASCADE,
  FOREIGN KEY (id_toko) REFERENCES toko(id) ON DELETE CASCADE
);

-- 4. Pesanan (Purchase / Restock Order Header)
CREATE TABLE IF NOT EXISTS pesanan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  id_toko INTEGER NOT NULL,
  tanggal TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Menunggu' CHECK (status IN ('Menunggu', 'Selesai')),
  catatan TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (id_toko) REFERENCES toko(id) ON DELETE RESTRICT
);

-- 5. List barang Pesanan (Order Line Items)
CREATE TABLE IF NOT EXISTS list_barang_pesanan (
  id_pesanan INTEGER NOT NULL,
  id_barang INTEGER NOT NULL,
  jumlah REAL NOT NULL CHECK (jumlah > 0),
  PRIMARY KEY (id_pesanan, id_barang),
  FOREIGN KEY (id_pesanan) REFERENCES pesanan(id) ON DELETE CASCADE,
  FOREIGN KEY (id_barang) REFERENCES barang(id) ON DELETE RESTRICT
);

-- 6. Barang Masuk (Incoming Goods Header)
CREATE TABLE IF NOT EXISTS barang_masuk (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  id_pesanan INTEGER,
  id_toko INTEGER NOT NULL,
  tanggal TEXT NOT NULL,
  catatan TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (id_pesanan) REFERENCES pesanan(id) ON DELETE SET NULL,
  FOREIGN KEY (id_toko) REFERENCES toko(id) ON DELETE RESTRICT
);

-- 7. List barang Masuk (Incoming Goods Line Items)
CREATE TABLE IF NOT EXISTS list_barang_masuk (
  id_barang_masuk INTEGER NOT NULL,
  id_barang INTEGER NOT NULL,
  jumlah REAL NOT NULL CHECK (jumlah > 0),
  PRIMARY KEY (id_barang_masuk, id_barang),
  FOREIGN KEY (id_barang_masuk) REFERENCES barang_masuk(id) ON DELETE CASCADE,
  FOREIGN KEY (id_barang) REFERENCES barang(id) ON DELETE RESTRICT
);

-- 8. Barang Digunakan (Stock Usage / Consumption Header)
CREATE TABLE IF NOT EXISTS barang_digunakan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  id_pesanan INTEGER,
  tanggal TEXT NOT NULL,
  catatan TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (id_pesanan) REFERENCES pesanan(id) ON DELETE SET NULL
);

-- 9. List Barang Digunakan (Stock Usage Line Items)
CREATE TABLE IF NOT EXISTS list_barang_digunakan (
  id_barang_digunakan INTEGER NOT NULL,
  id_barang INTEGER NOT NULL,
  jumlah REAL NOT NULL CHECK (jumlah > 0),
  PRIMARY KEY (id_barang_digunakan, id_barang),
  FOREIGN KEY (id_barang_digunakan) REFERENCES barang_digunakan(id) ON DELETE CASCADE,
  FOREIGN KEY (id_barang) REFERENCES barang(id) ON DELETE RESTRICT
);

-- 10. Checklist Penerimaan Barang
CREATE TABLE IF NOT EXISTS checklist_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  teks TEXT NOT NULL UNIQUE,
  selesai INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
