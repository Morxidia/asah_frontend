import { useState } from 'react'

import DailyStockPanel from './DailyStockPanel'

import type {
  Barang,
  BarangBaru,
  BarangDigunakan,
  BarangDigunakanBaru,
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
  barangDigunakan: BarangDigunakan[]
  onTambahBarang: (b: BarangBaru) => Promise<void>
  onBuatPesanan: (p: PesananBaru) => Promise<void>
  onCatatDipakai: (d: BarangDigunakanBaru) => Promise<void>
}

export default function Koki({
  role,
  bahan,
  suppliers,
  pesanan,
  barangDigunakan,
  onTambahBarang,
  onBuatPesanan,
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
        barangDigunakan={barangDigunakan}
        busy={busy}
        onBusy={setBusy}
        onError={setError}
        onTambahBarang={onTambahBarang}
        onBuatPesanan={onBuatPesanan}
        onCatatDipakai={onCatatDipakai}
      />
    </>
  )
}