import { useState } from 'react'

import { dariToko } from '../../utils/Penerimaan'
import ListRow from '../ListRow/ListRow'
import { normalisasiStatus, TIPE_STATUS } from '../../utils/StatusPesanan'

import type { Role } from '../../auth/role'
import type {
  Barang,
  BarangMasuk,
  Pesanan,
  Supplier,
} from '../../types'

import './SupplierDetail.css'

type Props = {
  role: Role
  supplier: Supplier
  bahan: Barang[]
  pesanan: Pesanan[]
  barangMasuk: BarangMasuk[]
  onLinkBarang: (idToko: number, idBarang: number) => Promise<void>
  onUnlinkBarang: (idToko: number, idBarang: number) => Promise<void>
  onKembali: () => void
  onEdit: () => void
}

const formatLink = (raw?: string | null) => {
  if (!raw) return null

  if (/^https?:\/\//i.test(raw)) {
    return raw
  }

  const angka = raw.replace(/\D/g, '')

  if (!angka) return null

  const nomor = angka.startsWith('0')
    ? `62${angka.slice(1)}`
    : angka

  return `https://wa.me/${nomor}`
}

export default function SupplierDetail({
  role,
  supplier,
  bahan: semuaBarang,
  pesanan: semuaPesanan,
  barangMasuk: semuaMasuk,
  onLinkBarang,
  onUnlinkBarang,
  onKembali,
  onEdit,
}: Props) {
  const bolehKelola = role === 'MANAJEMEN'

  const terhubung = semuaBarang.filter(b =>
    b.toko.some(t => t.id === supplier.id)
  )

  const belumTerhubung = semuaBarang.filter(b =>
    !b.toko.some(t => t.id === supplier.id)
  )

  const pesananToko = semuaPesanan.filter(
    p => p.id_toko === supplier.id
  )

  const masukToko = semuaMasuk.filter(
    m => dariToko(m, supplier.id)
  )

  const [pilihBarangId, setPilihBarangId] = useState<number>(
    belumTerhubung[0]?.id ?? 0
  )

  const [sibuk, setSibuk] = useState(false)
  const [error, setError] = useState('')

  const handleLink = async () => {
    if (!bolehKelola || sibuk) return

    const targetId = pilihBarangId || belumTerhubung[0]?.id

    if (!targetId) return

    setError('')
    setSibuk(true)

    try {
      await onLinkBarang(supplier.id, targetId)
      setPilihBarangId(0)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal menghubungkan bahan.'
      )
    } finally {
      setSibuk(false)
    }
  }

  const handleUnlink = async (idBarang: number) => {
    if (!bolehKelola || sibuk) return

    setError('')
    setSibuk(true)

    try {
      await onUnlinkBarang(supplier.id, idBarang)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal melepas hubungan bahan.'
      )
    } finally {
      setSibuk(false)
    }
  }

  return (
    <>
      <button
        className="ghost detail-kembali"
        onClick={onKembali}
      >
        Kembali ke daftar toko
      </button>

      <div className="card">
        <div className="detail-atas">
          <div>
            <div className="detail-nama">{supplier.nama}</div>

            <div className="detail-sub">
              {supplier.alamat || supplier.kategori || 'Alamat belum diisi'}
            </div>
          </div>

          <span
            className={`detail-tag ${supplier.aktif !== false ? 'ok' : 'warn'}`}
          >
            {supplier.aktif !== false ? 'Aktif' : 'Nonaktif'}
          </span>
        </div>

        <div className="detail-aksi">
          {formatLink(supplier.linkToko ?? supplier.telp) && (
            <a
              className="detail-btn wa"
              href={formatLink(supplier.linkToko ?? supplier.telp)!}
              target="_blank"
              rel="noreferrer"
            >
              Buka Kontak / Link
            </a>
          )}

          {bolehKelola && (
            <button
              className="detail-btn detail-edit"
              onClick={onEdit}
            >
              Edit
            </button>
          )}
        </div>
      </div>

      <h2>Bahan dari toko ini</h2>

      <div className="card">
        {terhubung.length === 0 && (
          <div className="detail-kosong">
            Belum ada barang terhubung.
          </div>
        )}

        {terhubung.map(b => (
          <ListRow
            key={b.id}
            judul={b.nama}
            sub={`Stok ${b.stock}/${b.min_stok} ${b.satuan}`}
            tag={b.stock < b.min_stok ? 'Menipis' : 'Aman'}
            tipe={b.stock < b.min_stok ? 'bad' : 'ok'}
          >
            {bolehKelola && (
              <button
                type="button"
                className="ghost detail-unlink"
                disabled={sibuk}
                onClick={() => void handleUnlink(b.id)}
              >
                Lepas
              </button>
            )}
          </ListRow>
        ))}

        {bolehKelola && belumTerhubung.length > 0 && (
          <div className="detail-link-bar">
            <select
              value={pilihBarangId || belumTerhubung[0]?.id || ''}
              onChange={e => setPilihBarangId(Number(e.target.value))}
              disabled={sibuk}
            >
              {belumTerhubung.map(b => (
                <option key={b.id} value={b.id}>
                  {b.nama}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => void handleLink()}
              disabled={sibuk}
            >
              + Hubungkan
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="flow-error" style={{ marginBottom: 10 }}>
          {error}
        </div>
      )}

      <h2>Pesanan ke toko ini</h2>

      <div className="card">
        {pesananToko.length === 0 && (
          <div className="detail-kosong">Belum ada pesanan.</div>
        )}

        {pesananToko.map(p => (
          <ListRow
            key={p.id}
            judul={`Pesanan #${p.id} · ${p.tanggal}`}
            sub={p.items.map(i =>
              `${i.nama_barang} (${i.jumlah} ${i.satuan})`
            ).join(', ')}
            tag={normalisasiStatus(p.status)}
            tipe={TIPE_STATUS[normalisasiStatus(p.status)]}
          />
        ))}
      </div>

      <h2>Riwayat barang masuk</h2>

      <div className="card">
        {masukToko.length === 0 && (
          <div className="detail-kosong">
            Belum ada barang masuk.
          </div>
        )}

        {masukToko.map(m => (
          <ListRow
            key={m.id}
            judul={`Masuk #${m.id} · ${m.tanggal}`}
            sub={m.items.map(i =>
              `${i.nama_barang} (+${i.jumlah} ${i.satuan})`
            ).join(', ')}
            tag="Diterima"
            tipe="ok"
          />
        ))}
      </div>

      {!bolehKelola && (
        <p className="koki-hint">
          Mode lihat saja. Perubahan data supplier dan hubungan bahan hanya dapat dilakukan oleh MANAJEMEN.
        </p>
      )}
    </>
  )
}