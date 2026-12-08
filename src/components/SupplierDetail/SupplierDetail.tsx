import { useState } from 'react'
import ListRow from '../ListRow/ListRow'
import type { Barang, BarangMasuk, Pesanan, Supplier } from '../../types'
import './SupplierDetail.css'

type Props = {
  supplier: Supplier
  bahan: Barang[]
  pesanan: Pesanan[]
  barangMasuk: BarangMasuk[]
  onLinkBarang: (idToko: number, idBarang: number) => Promise<void>
  onUnlinkBarang: (idToko: number, idBarang: number) => Promise<void>
  onKembali: () => void
  onEdit: () => void
}

const nomorWa = (telp: string) => {
  const angka = telp.replace(/\D/g, '')
  return angka.startsWith('0') ? '62' + angka.slice(1) : angka
}

export default function SupplierDetail({
  supplier,
  bahan: semuaBarang,
  pesanan: semuaPesanan,
  barangMasuk: semuaMasuk,
  onLinkBarang,
  onUnlinkBarang,
  onKembali,
  onEdit,
}: Props) {
  const terhubung = semuaBarang.filter(b => b.toko.some(t => t.id === supplier.id))
  const belumTerhubung = semuaBarang.filter(b => !b.toko.some(t => t.id === supplier.id))
  const pesananToko = semuaPesanan.filter(p => p.id_toko === supplier.id)
  const masukToko = semuaMasuk.filter(m => m.id_toko === supplier.id)

  const [pilihBarangId, setPilihBarangId] = useState<number>(belumTerhubung[0]?.id ?? 0)
  const [sibuk, setSibuk] = useState(false)

  const handleLink = async () => {
    const targetId = pilihBarangId || belumTerhubung[0]?.id
    if (!targetId) return
    setSibuk(true)
    try {
      await onLinkBarang(supplier.id, targetId)
      setPilihBarangId(0)
    } finally {
      setSibuk(false)
    }
  }

  return (
    <>
      <button className="ghost detail-kembali" onClick={onKembali}>← Kembali</button>

      <div className="card">
        <div className="detail-atas">
          <div>
            <div className="detail-nama">{supplier.nama}</div>
            <div className="detail-sub">{supplier.kategori} · {supplier.telp}</div>
          </div>
          <span className={`detail-tag ${supplier.aktif ? 'ok' : 'warn'}`}>
            {supplier.aktif ? 'Aktif' : 'Nonaktif'}
          </span>
        </div>

        <div className="detail-aksi">
          <a className="detail-btn" href={`tel:${supplier.telp}`}>Telepon</a>
          <a
            className="detail-btn wa"
            href={`https://wa.me/${nomorWa(supplier.telp)}`}
            target="_blank"
            rel="noreferrer"
          >
            WhatsApp
          </a>
          <button className="detail-btn detail-edit" onClick={onEdit}>Edit</button>
        </div>
      </div>

      <h2>Barang dari toko ini (Barang dan Toko)</h2>
      <div className="card">
        {terhubung.length === 0 && <div className="detail-kosong">Belum ada barang terhubung.</div>}
        {terhubung.map(b => (
          <ListRow
            key={b.id}
            judul={b.nama}
            sub={`Stok ${b.stock}/${b.min_stok} ${b.satuan}`}
            tag={b.stock < b.min_stok ? 'Menipis' : 'Aman'}
            tipe={b.stock < b.min_stok ? 'bad' : 'ok'}
          >
            <button
              type="button"
              className="ghost detail-unlink"
              disabled={sibuk}
              onClick={() => onUnlinkBarang(supplier.id, b.id)}
            >
              Lepas
            </button>
          </ListRow>
        ))}

        {belumTerhubung.length > 0 && (
          <div className="detail-link-bar">
            <select
              value={pilihBarangId || belumTerhubung[0]?.id || ''}
              onChange={e => setPilihBarangId(Number(e.target.value))}
            >
              {belumTerhubung.map(b => (
                <option key={b.id} value={b.id}>{b.nama}</option>
              ))}
            </select>
            <button type="button" onClick={handleLink} disabled={sibuk}>+ Hubungkan</button>
          </div>
        )}
      </div>

      <h2>Pesanan ke toko ini</h2>
      <div className="card">
        {pesananToko.length === 0 && <div className="detail-kosong">Belum ada pesanan.</div>}
        {pesananToko.map(p => (
          <ListRow
            key={p.id}
            judul={`Pesanan #${p.id} · ${p.tanggal}`}
            sub={p.items.map(i => `${i.nama_barang} (${i.jumlah} ${i.satuan})`).join(', ')}
            tag={p.status === 'completed' ? 'Selesai' : 'Menunggu'}
            tipe={p.status === 'completed' ? 'ok' : 'warn'}
          />
        ))}
      </div>

      <h2>Riwayat barang masuk</h2>
      <div className="card">
        {masukToko.length === 0 && <div className="detail-kosong">Belum ada barang masuk.</div>}
        {masukToko.map(m => (
          <ListRow
            key={m.id}
            judul={`Masuk #${m.id} · ${m.tanggal}`}
            sub={m.items.map(i => `${i.nama_barang} (+${i.jumlah} ${i.satuan})`).join(', ')}
            tag="Diterima"
            tipe="ok"
          />
        ))}
      </div>
    </>
  )
}
