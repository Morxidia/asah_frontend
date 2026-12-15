import { useState } from 'react'

import ListRow from '../../components/ListRow/ListRow'

import type { BarangMasuk } from '../../types'
import { qty, tgl } from '../../utils/Format'

import '../Koki/Koki.css'

const PER_HALAMAN = 10

type Props = {
  riwayat: BarangMasuk[]
  onPilih: (id: number) => void
  onBack: () => void
}

export default function RiwayatPenerimaan({ riwayat, onPilih, onBack }: Props) {
  const [cari, setCari] = useState('')
  const [halaman, setHalaman] = useState(0)

  const kata = cari.trim().toLowerCase()

  const hasil = kata
    ? riwayat.filter(m =>
        `${m.id} ${m.nama_toko} ${m.tanggal} ${m.items
          .map(i => i.nama_barang)
          .join(' ')}`
          .toLowerCase()
          .includes(kata)
      )
    : riwayat

  const totalHalaman = Math.max(1, Math.ceil(hasil.length / PER_HALAMAN))
  const halamanAktif = Math.min(halaman, totalHalaman - 1)
  const tampil = hasil.slice(
    halamanAktif * PER_HALAMAN,
    (halamanAktif + 1) * PER_HALAMAN
  )

  return (
    <>
      <button
        type="button"
        className="ghost"
        style={{ marginBottom: 10 }}
        onClick={onBack}
      >
        Kembali ke penerimaan barang
      </button>

      <h2>Semua riwayat penerimaan ({riwayat.length})</h2>

      <label className="flow-field" style={{ marginBottom: 12 }}>
        Cari riwayat
        <input
          type="search"
          placeholder="Nomor, toko, barang, atau tanggal"
          className="riwayat-cari"
          value={cari}
          onChange={e => {
            setCari(e.target.value)
            setHalaman(0)
          }}
        />
      </label>

      <div className="card">
        {tampil.length === 0 && (
          <p className="koki-hint">Tidak ada riwayat yang cocok.</p>
        )}

        {tampil.map(m => (
          <ListRow
            key={m.id}
            judul={`Penerimaan #${m.id} · ${m.nama_toko}`}
            sub={`${tgl(m.tanggal)} · ${m.items
              .map(i => `${i.nama_barang} ${qty(i.jumlah, i.satuan)}`)
              .join(', ')}`}
            tag="Diterima"
            tipe="ok"
            onClick={() => onPilih(m.id)}
          />
        ))}
      </div>

      {totalHalaman > 1 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            marginTop: 12,
          }}
        >
          <button
            type="button"
            className="ghost"
            disabled={halamanAktif === 0}
            onClick={() => setHalaman(halamanAktif - 1)}
          >
            Sebelumnya
          </button>

          <span className="koki-hint">
            Halaman {halamanAktif + 1} dari {totalHalaman}
          </span>

          <button
            type="button"
            className="ghost"
            disabled={halamanAktif >= totalHalaman - 1}
            onClick={() => setHalaman(halamanAktif + 1)}
          >
            Berikutnya
          </button>
        </div>
      )}
    </>
  )
}