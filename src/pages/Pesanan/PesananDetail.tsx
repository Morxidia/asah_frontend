import type { Pesanan } from '../../types'
import { angka, qty, tgl } from '../../utils/Format'
import { linkTelegram, linkWhatsApp } from '../../utils/Kontak'
import { kelompokPerToko, pesanBelanja } from '../../utils/PesanBelanja'

import '../Koki/Koki.css'
import './PesananDetail.css'

type Props = {
  order: Pesanan
  /** Tombol WhatsApp / Telegram hanya untuk Manajemen. */
  bolehKirim: boolean
  onBack: () => void
}

export default function PesananDetail({
  order,
  bolehKirim,
  onBack,
}: Props) {
  const kelompok = kelompokPerToko(order)
  const total = kelompok.reduce((sum, k) => sum + k.estimasi, 0)
  const pesan = pesanBelanja(order)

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

      <div className="card pdp-kepala">
        <div className="pdp-judul">
          <b>Pesanan #{order.id}</b>
          <span className="listrow-tag warn">{order.status}</span>
        </div>

        <dl className="pdp-info">
          <div>
            <dt>Tanggal</dt>
            <dd>{tgl(order.tanggal)}</dd>
          </div>
          <div>
            <dt>Jumlah toko</dt>
            <dd>{kelompok.length}</dd>
          </div>
          <div>
            <dt>Jumlah barang</dt>
            <dd>{order.items.length}</dd>
          </div>
          {total > 0 && (
            <div>
              <dt>Estimasi total</dt>
              <dd>Rp {angka(total)}</dd>
            </div>
          )}
          {order.catatan && (
            <div>
              <dt>Catatan</dt>
              <dd>{order.catatan}</dd>
            </div>
          )}
        </dl>
      </div>

      {kelompok.map(k => (
        <div key={k.nama}>
          <h2>
            {k.nama} ({k.items.length})
          </h2>

          <div className="card">
            {k.items.map(i => (
              <div className="pdp-baris" key={`${k.nama}-${i.id_barang}`}>
                <b>{i.nama_barang}</b>
                <span>{qty(i.jumlah, i.satuan)}</span>
              </div>
            ))}

            {k.estimasi > 0 && (
              <div className="pdp-total">
                <span>Estimasi toko ini</span>
                <b>Rp {angka(k.estimasi)}</b>
              </div>
            )}
          </div>
        </div>
      ))}

      {bolehKirim && (
        <>
          <h2>Kirim pesan belanja ke Logistik</h2>

          <div className="card">
            <p className="koki-hint" style={{ marginTop: 0 }}>
              Pesan berisi daftar belanja per toko sudah terisi otomatis.
            </p>

            <div className="pdp-aksi">
              <a
                className="pdp-btn wa"
                href={linkWhatsApp(pesan)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Buka WhatsApp
              </a>

              <a
                className="pdp-btn tg"
                href={linkTelegram(pesan)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Buka Telegram
              </a>
            </div>
          </div>
        </>
      )}

    </>
  )
}