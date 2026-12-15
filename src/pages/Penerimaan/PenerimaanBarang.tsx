import { useState } from 'react'

import ListRow from '../../components/ListRow/ListRow'
import { qty, tgl } from '../../utils/Format'
import PenerimaanDetail from './PenerimaanDetail'
import RiwayatPenerimaan from './RiwayatPenerimaan'

import type { Role } from '../../auth/role'
import type { BarangMasuk, Supplier } from '../../types'

import '../Koki/Koki.css'

const BATAS_RIWAYAT = 5

type Props = {
  role: Role
  suppliers: Supplier[]
  barangMasuk: BarangMasuk[]
}

export default function PenerimaanBarang({
  role,
  suppliers,
  barangMasuk,
}: Props) {
  const [lihatRiwayat, setLihatRiwayat] = useState(false)
  const [detailId, setDetailId] = useState<number | null>(null)

  const detail = barangMasuk.find(m => m.id === detailId)

  if (detail) {
    return (
      <PenerimaanDetail
        role={role}
        penerimaan={detail}
        suppliers={suppliers}
        onBack={() => setDetailId(null)}
      />
    )
  }

  if (lihatRiwayat) {
    return (
      <RiwayatPenerimaan
        riwayat={barangMasuk}
        onPilih={setDetailId}
        onBack={() => setLihatRiwayat(false)}
      />
    )
  }

  return (
    <>
      <h2>Riwayat penerimaan ({barangMasuk.length})</h2>

      <div className="card">
        {barangMasuk.length === 0 && (
          <div className="flow-kosong">
            Belum ada penerimaan. Pesanan yang di-Acc oleh Manajemen di halaman
            Pesanan akan muncul di sini.
          </div>
        )}

        {barangMasuk.slice(0, BATAS_RIWAYAT).map(m => (
          <ListRow
            key={m.id}
            judul={`Penerimaan #${m.id} · ${m.nama_toko}`}
            sub={`${tgl(m.tanggal)} · ${m.items
              .map(i => `${i.nama_barang} ${qty(i.jumlah, i.satuan)}`)
              .join(', ')}`}
            tag="Diterima"
            tipe="ok"
            onClick={() => setDetailId(m.id)}
          />
        ))}

        {barangMasuk.length > BATAS_RIWAYAT && (
          <button
            type="button"
            className="ghost"
            style={{ width: '100%', marginTop: 12 }}
            onClick={() => setLihatRiwayat(true)}
          >
            Lihat semua riwayat ({barangMasuk.length})
          </button>
        )}
      </div>
    </>
  )
}