import { useState } from 'react'

import DailyStockPanel from './DailyStockPanel'

import type {
  Barang,
  BarangBaru,
  BarangDigunakan,
  BarangDigunakanBaru,
  BarangMasuk,
  BarangMasukBaru,
  Pesanan,
  PesananBaru,
  Supplier,
} from '../../types'

import type { Role } from '../../auth/role'

import './Koki.css'

type Props = {
  role: Role
  bahan: Barang[]
  suppliers: Supplier[]
  pesanan: Pesanan[]
  barangMasuk: BarangMasuk[]
  barangDigunakan: BarangDigunakan[]
  onTambahBarang: (b: BarangBaru) => Promise<void>
  onBuatPesanan: (p: PesananBaru) => Promise<void>
  onTerimaMasuk: (m: BarangMasukBaru) => Promise<void>
  onCatatDipakai: (d: BarangDigunakanBaru) => Promise<void>
}

export default function Koki({
  role,
  bahan,
  suppliers,
  pesanan,
  barangMasuk,
  barangDigunakan,
  onTambahBarang,
  onBuatPesanan,
  onTerimaMasuk,
  onCatatDipakai,
}: Props) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  return (
    <>
      {error && (
        <div className="flow-error" style={{ marginBottom: 10 }}>
          {error}
        </div>
      )}

      <DailyStockPanel
        role={role}
        bahan={bahan}
        suppliers={suppliers}
        pesanan={pesanan}
        barangMasuk={barangMasuk}
        barangDigunakan={barangDigunakan}
        busy={busy}
        onBusy={setBusy}
        onError={setError}
        onTambahBarang={onTambahBarang}
        onBuatPesanan={onBuatPesanan}
        onTerimaMasuk={onTerimaMasuk}
        onCatatDipakai={onCatatDipakai}
      />
    </>
  )
}
