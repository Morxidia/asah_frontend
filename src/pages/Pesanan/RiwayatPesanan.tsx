import { useState } from 'react'

import ListRow from '../../components/ListRow/ListRow'

import type { Pesanan as PesananTipe } from '../../types'
import { qty, tgl } from '../../utils/Format'
import { normalisasiStatus, TIPE_STATUS } from '../../utils/StatusPesanan'
import { namaTokoPesanan } from '../../utils/PesanBelanja'

import '../Koki/Koki.css'
import './Pesanan.css'

const PER_HALAMAN = 10

type Props = {
  riwayat: PesananTipe[]
  onBack: () => void
}

export default function RiwayatPesanan({ riwayat, onBack }: Props) {
  const [cari, setCari] = useState('')
  const [halaman, setHalaman] = useState(0)

  const kata = cari.trim().toLowerCase()

  const hasil = kata
    ? riwayat.filter(p =>
        `${p.id} ${namaTokoPesanan(p)} ${p.tanggal} ${p.items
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
        Kembali ke daftar pesanan
      </button>

      <h2>Semua riwayat pesanan ({riwayat.length})</h2>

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

        {tampil.map(p => (
          <ListRow
            key={p.id}
            judul={`Pesanan #${p.id} · ${namaTokoPesanan(p)}`}
            sub={`${tgl(p.tanggal)} · ${p.items
              .map(i => `${i.nama_barang} ${qty(i.jumlah, i.satuan)}`)
              .join(', ')}`}
            tag={normalisasiStatus(p.status)}
            tipe={TIPE_STATUS[normalisasiStatus(p.status)]}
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