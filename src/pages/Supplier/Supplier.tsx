import { qty, statusStok } from '../../utils/Format'
import { useState } from 'react'

import ListRow from '../../components/ListRow/ListRow'
import BahanForm from '../../components/BahanForm/BahanForm'
import SupplierForm from '../../components/SupplierForm/SupplierForm'
import SupplierDetail from '../../components/SupplierDetail/SupplierDetail'

import type { Role } from '../../auth/role'

import type {
  Barang,
  BarangBaru,
  BarangMasuk,
  Pesanan,
  Supplier as SupplierTipe,
  SupplierBaru,
} from '../../types'

import '../Koki/Koki.css'
import './Supplier.css'

type SubTab = 'bahan' | 'toko'

type Props = {
  role: Role
  suppliers: SupplierTipe[]
  bahan: Barang[]
  pesanan: Pesanan[]
  barangMasuk: BarangMasuk[]
  onTambah: (s: SupplierBaru) => Promise<void> | void
  onUbah: (id: number, s: SupplierBaru) => Promise<void> | void
  onTambahBarang: (b: BarangBaru) => Promise<void>
  onLinkBarang: (idToko: number, idBarang: number) => Promise<void>
  onUnlinkBarang: (idToko: number, idBarang: number) => Promise<void>
}

type FormTokoState = 'tambah' | SupplierTipe | null

export default function Supplier({
  role,
  suppliers,
  bahan,
  pesanan,
  barangMasuk,
  onTambah,
  onUbah,
  onTambahBarang,
  onLinkBarang,
  onUnlinkBarang,
}: Props) {
  const bolehKelola = role === 'MANAJEMEN'

  const [sub, setSub] = useState<SubTab>('bahan')
  const [q, setQ] = useState('')
  const [formToko, setFormToko] = useState<FormTokoState>(null)
  const [formBahan, setFormBahan] = useState(false)
  const [terpilihId, setTerpilihId] = useState<number | null>(null)

  const terpilih = suppliers.find(s => s.id === terpilihId)

  if (formBahan && bolehKelola) {
    return (
      <BahanForm
        suppliers={suppliers}
        namaAda={bahan.map(b => b.nama)}
        onBatal={() => setFormBahan(false)}
        onSimpan={async b => {
          await onTambahBarang(b)
          setFormBahan(false)
        }}
      />
    )
  }

  if (formToko && bolehKelola) {
    const sedangEdit = formToko !== 'tambah'

    return (
      <SupplierForm
        awal={sedangEdit ? formToko : undefined}
        onBatal={() => setFormToko(null)}
        onSimpan={async s => {
          if (sedangEdit) {
            await onUbah(formToko.id, s)
          } else {
            await onTambah(s)
          }

          setFormToko(null)
        }}
      />
    )
  }

  if (terpilih) {
    return (
      <SupplierDetail
        role={role}
        supplier={terpilih}
        bahan={bahan}
        pesanan={pesanan}
        barangMasuk={barangMasuk}
        onLinkBarang={onLinkBarang}
        onUnlinkBarang={onUnlinkBarang}
        onKembali={() => setTerpilihId(null)}
        onEdit={() => {
          if (bolehKelola) setFormToko(terpilih)
        }}
      />
    )
  }

  const ql = q.toLowerCase()

  const hasilToko = suppliers.filter(s =>
    `${s.nama} ${s.alamat ?? ''} ${s.kategori ?? ''}`
      .toLowerCase()
      .includes(ql)
  )

  const hasilBahan = bahan.filter(b =>
    `${b.nama} ${b.jenis}`.toLowerCase().includes(ql)
  )

  return (
    <>
      <div
        className="koki-tabs"
        role="tablist"
        aria-label="Master bahan dan toko"
      >
        <button
          className={sub === 'bahan' ? 'act' : ''}
          onClick={() => setSub('bahan')}
        >
          Bahan ({bahan.length})
        </button>

        <button
          className={sub === 'toko' ? 'act' : ''}
          onClick={() => setSub('toko')}
        >
          Toko ({suppliers.length})
        </button>
      </div>

      <div className="sup-bar">
        <input
          className="sup-cari"
          type="search"
          placeholder={
            sub === 'bahan'
              ? 'Cari bahan atau jenis…'
              : 'Cari toko atau alamat…'
          }
          value={q}
          onChange={e => setQ(e.target.value)}
        />

        {bolehKelola && (
          <button
            onClick={() =>
              sub === 'bahan'
                ? setFormBahan(true)
                : setFormToko('tambah')
            }
          >
            Tambah {sub === 'bahan' ? 'bahan' : 'toko'}
          </button>
        )}
      </div>

      {!bolehKelola && (
        <p className="koki-hint">
          Hanya Manajemen yang bisa mengubah bahan dan toko.
        </p>
      )}

      {sub === 'bahan' ? (
        <div className="card">
          {hasilBahan.length === 0 && (
            <div className="sup-kosong">Belum ada bahan.</div>
          )}

          {hasilBahan.map(b => (
            <ListRow
              key={b.id}
              judul={b.nama}
              sub={`Tersedia ${qty(b.stock, b.satuan)} · Minimum ${qty(b.min_stok, b.satuan)}\n${b.jenis} · ${b.toko.map(t => t.nama).join(', ') || 'Belum ada toko'}`}
              tag={statusStok(b.stock, b.min_stok).teks}
              tipe={statusStok(b.stock, b.min_stok).tipe}
            />
          ))}
        </div>
      ) : (
        <div className="card">
          {hasilToko.length === 0 && (
            <div className="sup-kosong">Tidak ditemukan.</div>
          )}

          {hasilToko.map(s => (
            <ListRow
              key={s.id}
              judul={s.nama}
              sub={s.alamat || s.kategori || s.linkToko || 'Alamat belum diisi'}
              tag={s.aktif !== false ? 'Aktif' : 'Nonaktif'}
              tipe={s.aktif !== false ? 'ok' : 'warn'}
              onClick={() => setTerpilihId(s.id)}
            />
          ))}
        </div>
      )}
    </>
  )
}