import { useState } from 'react'

import ListRow from '../../components/ListRow/ListRow'
import { tgl } from '../../utils/Format'
import { namaTokoPenerimaan, ringkasBarang } from '../../utils/Penerimaan'
import PenerimaanDetail from './PenerimaanDetail'
import RiwayatPenerimaan from './RiwayatPenerimaan'

import type { Role } from '../../auth/role'
import type { BarangMasuk } from '../../types'

import '../Koki/Koki.css'

const BATAS_RIWAYAT = 5

type Props = {
  role: Role
  barangMasuk: BarangMasuk[]
}

export default function PenerimaanBarang({
  role,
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
            Belum ada penerimaan. Pesanan yang sudah dikonfirmasi penerimaannya
            di halaman Pesanan akan muncul di sini.
          </div>
        )}

        {barangMasuk.slice(0, BATAS_RIWAYAT).map(m => (
          <ListRow
            key={m.id}
            judul={`Penerimaan #${m.id} · ${namaTokoPenerimaan(m)}`}
            sub={`${tgl(m.tanggal)} · ${ringkasBarang(m)}`}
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