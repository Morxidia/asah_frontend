import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

import type { Role } from '../../auth/role'
import { api } from '../../services/api'
import { angka, tgl } from '../../utils/Format'
import { namaTokoPesanan } from '../../utils/PesanBelanja'

import type {
  BarangMasuk,
  BarangMasukBaru,
  Pesanan,
  Supplier,
} from '../../types'

type SumberHarga = 'toko' | 'riwayat' | 'estimasi' | null

type ActualLine = {
  id_barang: number
  id_toko: number | null
  nama_barang: string
  nama_toko: string
  satuan: string
  jumlah: number
  /** Harga untuk 1 satuan barang. */
  harga_dibayar: number
  /** Harga otomatis terbaik (selalu > 0), atau null bila belum pernah tercatat. */
  harga_acuan: number | null
  sumber: SumberHarga
  /** true jika harga diketik sendiri, sehingga tidak ditimpa harga otomatis. */
  harga_manual: boolean
  memuat_harga: boolean
}

type Props = {
  role: Role
  order: Pesanan
  suppliers: Supplier[]
  /** Riwayat penerimaan, dipakai sebagai cadangan harga satuan. */
  riwayatMasuk: BarangMasuk[]
  busy: boolean
  onBack: () => void
  onConfirm: (payload: BarangMasukBaru) => Promise<void>
}

/** Harga yang masuk akal hanya angka > 0. Angka 0 berarti "belum pernah diisi". */
const hargaValid = (n: unknown): n is number =>
  typeof n === 'number' && Number.isFinite(n) && n > 0

/**
 * Harga satuan terakhir yang pernah dibayar untuk barang ini, dari riwayat penerimaan.
 * Harga 0 diabaikan. Toko yang sama didahulukan; jika tidak ada, pakai toko lain.
 */
function hargaDariRiwayat(
  riwayat: BarangMasuk[],
  idBarang: number,
  idToko: number | null
): number | null {
  const terbaruDulu = [...riwayat].sort((a, b) => b.id - a.id)
  let cadangan: number | null = null

  for (const m of terbaruDulu) {
    for (const it of m.items) {
      const harga = it.harga_dibayar
      if (it.id_barang !== idBarang || !hargaValid(harga)) continue
      if ((it.id_toko ?? m.id_toko) === idToko) return harga
      cadangan ??= harga
    }
  }

  return cadangan
}

export default function KonfirmasiBelanja({
  role,
  order,
  suppliers,
  riwayatMasuk,
  busy,
  onBack,
  onConfirm,
}: Props) {
  const bolehTerima = role === 'MANAJEMEN' || role === 'LOGISTIK'

  const [lines, setLines] = useState<ActualLine[]>(() =>
    order.items.map(it => {
      const idToko = it.id_toko ?? order.id_toko ?? suppliers[0]?.id ?? null
      const riwayat = hargaDariRiwayat(riwayatMasuk, it.id_barang, idToko)
      const estimasi = hargaValid(it.estimasi_harga_satuan)
        ? it.estimasi_harga_satuan
        : null
      const acuan = estimasi ?? riwayat

      return {
        id_barang: it.id_barang,
        id_toko: idToko,
        nama_barang: it.nama_barang,
        nama_toko: it.nama_toko ?? order.nama_toko,
        satuan: it.satuan,
        jumlah: it.jumlah,
        harga_dibayar: acuan ?? 0,
        harga_acuan: acuan,
        sumber: estimasi != null ? 'estimasi' : riwayat != null ? 'riwayat' : null,
        harga_manual: false,
        memuat_harga: idToko != null,
      }
    })
  )

  // Pasangan barang-toko yang harganya diambil; dibuat sekali saat form dibuka.
  const [pasangan] = useState(() =>
    lines.flatMap(l =>
      l.id_toko != null ? [{ id_barang: l.id_barang, id_toko: l.id_toko }] : []
    )
  )

  const [catatan, setCatatan] = useState(
    order.catatan || `Konfirmasi Pesanan #${order.id}`
  )

  const [error, setError] = useState('')

  // Isi otomatis harga satuan dari harga pembelian terakhir di toko.
  // Jika server mengembalikan 0 / kosong, harga dari riwayat tetap dipakai.
  useEffect(() => {
    let aktif = true

    pasangan.forEach(({ id_barang, id_toko }) => {
      const selesai = (harga: number | null) => {
        if (!aktif) return

        setLines(prev =>
          prev.map(l => {
            if (l.id_barang !== id_barang) return l

            const dariToko = hargaValid(harga) ? harga : null
            const acuan = dariToko ?? l.harga_acuan

            return {
              ...l,
              memuat_harga: false,
              harga_acuan: acuan,
              sumber: dariToko != null ? 'toko' : l.sumber,
              harga_dibayar:
                acuan != null && !l.harga_manual ? acuan : l.harga_dibayar,
            }
          })
        )
      }

      api.getHargaBarangToko(id_barang, id_toko).then(selesai, () => selesai(null))
    })

    return () => {
      aktif = false
    }
  }, [pasangan])

  const updateLine = (idBarang: number, patch: Partial<ActualLine>) => {
    setLines(prev =>
      prev.map(l => (l.id_barang === idBarang ? { ...l, ...patch } : l))
    )
  }

  const masihMemuat = lines.some(l => l.memuat_harga)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()

    if (!bolehTerima) {
      setError('Hanya akun Manajemen atau Logistik yang dapat mengonfirmasi penerimaan barang.')
      return
    }

    if (lines.length === 0) {
      setError('Pesanan tidak memiliki barang untuk diterima.')
      return
    }

    if (masihMemuat) {
      setError('Harga satuan masih dimuat, tunggu sebentar.')
      return
    }

    if (lines.some(l => Number.isNaN(l.jumlah) || l.jumlah <= 0)) {
      setError('Jumlah aktual setiap barang harus lebih dari 0.')
      return
    }

    if (lines.some(l => !hargaValid(l.harga_dibayar))) {
      setError('Isi harga satuan (lebih dari 0) untuk setiap barang.')
      return
    }

    if (
      !window.confirm(
        `Konfirmasi penerimaan pesanan #${order.id}? Stok akan bertambah dan pesanan pindah ke halaman Penerimaan.`
      )
    ) {
      return
    }

    setError('')

    try {
      await onConfirm({
        id_pesanan: order.id,
        id_toko: order.id_toko,
        tanggal: new Date().toISOString().slice(0, 10),
        catatan,
        items: lines.map(l => ({
          id_barang: l.id_barang,
          id_toko: l.id_toko,
          jumlah: l.jumlah,
          harga_dibayar: l.harga_dibayar,
        })),
      })
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan konfirmasi belanja.'
      )
    }
  }

  const subtotal = (l: ActualLine) => l.jumlah * l.harga_dibayar

  const totalAktual = lines.reduce((sum, l) => sum + subtotal(l), 0)

  const keterangan = (l: ActualLine) => {
    if (l.memuat_harga) return 'Mengambil harga…'
    if (l.harga_manual) return 'Harga diubah manual.'

    switch (l.sumber) {
      case 'toko':
        return `Harga pembelian terakhir di toko ini, untuk 1 ${l.satuan}.`
      case 'riwayat':
        return `Harga pembelian terakhir, untuk 1 ${l.satuan}.`
      case 'estimasi':
        return `Estimasi dari pesanan, untuk 1 ${l.satuan}.`
      default:
        return 'Harga belum pernah tercatat. Isi sekali di sini, pembelian berikutnya terisi otomatis.'
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <button
        type="button"
        className="ghost"
        style={{ marginBottom: 10 }}
        onClick={onBack}
      >
        Kembali ke daftar pesanan
      </button>

      <div className="card" style={{ marginBottom: 12 }}>
        <b>Penerimaan pesanan #{order.id}</b>

        <div style={{ color: 'var(--mut)', fontSize: 13, marginTop: 2 }}>
          {namaTokoPesanan(order)} · dipesan {tgl(order.tanggal)}
        </div>
      </div>

      {error && (
        <div className="flow-error" style={{ marginBottom: 10 }}>
          {error}
        </div>
      )}

      {lines.map(l => (
        <div className="card conf-item" key={l.id_barang}>
          <div>
            <b>{l.nama_barang}</b>
            <div className="conf-toko">{l.nama_toko}</div>
          </div>

          <div className="conf-inputs">
            <label>
              Jumlah diterima ({l.satuan})
              <input
                type="number"
                inputMode="decimal"
                min="0.01"
                step="any"
                value={l.jumlah}
                disabled={busy}
                onChange={e =>
                  updateLine(l.id_barang, {
                    jumlah: Number(e.target.value),
                  })
                }
              />
            </label>

            <label>
              Harga satuan (Rp)
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={l.harga_dibayar === 0 ? '' : l.harga_dibayar}
                placeholder="0"
                disabled={busy}
                onChange={e =>
                  updateLine(l.id_barang, {
                    harga_dibayar: Number(e.target.value),
                    harga_manual: true,
                  })
                }
              />
            </label>
          </div>

          <div className="conf-hint">
            <span>{keterangan(l)}</span>

            {l.harga_manual && l.harga_acuan != null && (
              <button
                type="button"
                className="ghost"
                disabled={busy}
                onClick={() =>
                  updateLine(l.id_barang, {
                    harga_dibayar: l.harga_acuan ?? l.harga_dibayar,
                    harga_manual: false,
                  })
                }
              >
                Pakai harga otomatis
              </button>
            )}
          </div>

          <div className="conf-sub">
            <span>
              {angka(l.jumlah)} {l.satuan} × Rp {angka(l.harga_dibayar)}
            </span>
            <b>Rp {angka(subtotal(l))}</b>
          </div>
        </div>
      ))}

      <div className="card flow-form">
        <label className="flow-field">
          Catatan penerimaan
          <input
            value={catatan}
            onChange={e => setCatatan(e.target.value)}
            disabled={busy}
          />
        </label>

        <div className="conf-total">
          <span>Total biaya</span>
          <b>Rp {angka(totalAktual)}</b>
        </div>

        <button
          type="submit"
          disabled={busy || !bolehTerima || lines.length === 0 || masihMemuat}
        >
          {busy
            ? 'Menyimpan…'
            : masihMemuat
              ? 'Mengambil harga…'
              : 'Konfirmasi penerimaan'}
        </button>
      </div>
    </form>
  )
}