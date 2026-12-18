import type { Role } from '../../auth/role'
import type { BarangMasuk } from '../../types'
import { angka, qty, tgl } from '../../utils/Format'
import { linkTelegram, linkWhatsApp } from '../../utils/Kontak'
import {
  kelompokPenerimaan,
  pesanPenerimaan,
  totalPenerimaan,
} from '../../utils/Penerimaan'

import '../Koki/Koki.css'
import './PenerimaanDetail.css'

type Props = {
  role: Role
  penerimaan: BarangMasuk
  onBack: () => void
}

export default function PenerimaanDetail({
  role,
  penerimaan: m,
  onBack,
}: Props) {
  // Logistik dan Manajemen sama-sama melihat isi penerimaan.
  // Kirim WhatsApp / Telegram tetap hanya untuk Manajemen.
  const bolehKirim = role === 'MANAJEMEN'

  const kelompok = kelompokPenerimaan(m)
  const total = totalPenerimaan(m)
  const pesan = pesanPenerimaan(m)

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

      <div className="card pd-kepala">
        <div className="pd-judul">
          <b>Penerimaan #{m.id}</b>
          <span className="listrow-tag ok">Diterima</span>
        </div>

        <dl className="pd-info">
          <div>
            <dt>Tanggal</dt>
            <dd>{tgl(m.tanggal)}</dd>
          </div>
          {m.id_pesanan != null && (
            <div>
              <dt>Dari pesanan</dt>
              <dd>#{m.id_pesanan}</dd>
            </div>
          )}
          <div>
            <dt>Jumlah toko</dt>
            <dd>{kelompok.length}</dd>
          </div>
          <div>
            <dt>Jumlah barang</dt>
            <dd>{m.items.length}</dd>
          </div>
          {total > 0 && (
            <div>
              <dt>Total biaya</dt>
              <dd>Rp {angka(total)}</dd>
            </div>
          )}
          {m.catatan && (
            <div>
              <dt>Catatan</dt>
              <dd>{m.catatan}</dd>
            </div>
          )}
        </dl>
      </div>

      {m.items.length === 0 && (
        <div className="card">
          <div className="flow-kosong">Tidak ada bahan tercatat.</div>
        </div>
      )}

      {kelompok.map(k => (
        <div key={k.nama}>
          <h2>
            {k.nama} ({k.items.length})
          </h2>

          <div className="card">
            {k.items.map(i => (
              <div className="pd-baris" key={`${i.id_barang}-${i.id_toko ?? 0}`}>
                <div>
                  <b>{i.nama_barang}</b>
                  {i.harga_dibayar != null && (
                    <small>
                      Rp {angka(i.harga_dibayar)} / {i.satuan}
                    </small>
                  )}
                </div>
                <div className="pd-jumlah">
                  <b>{qty(i.jumlah, i.satuan)}</b>
                  {i.harga_dibayar != null && (
                    <small>Rp {angka(i.jumlah * i.harga_dibayar)}</small>
                  )}
                </div>
              </div>
            ))}

            {k.subtotal > 0 && (
              <div className="pd-total">
                <span>Subtotal toko ini</span>
                <b>Rp {angka(k.subtotal)}</b>
              </div>
            )}
          </div>
        </div>
      ))}

      {total > 0 && (
        <div className="card pd-total" style={{ marginTop: 12 }}>
          <span>Total biaya</span>
          <b>Rp {angka(total)}</b>
        </div>
      )}

      {bolehKirim && (
        <>
          <h2>Hubungi / bagikan</h2>

          <div className="card">
            <p className="koki-hint" style={{ marginTop: 0 }}>
              Pesan berisi ringkasan penerimaan per toko sudah terisi otomatis.
            </p>

            <div className="pd-aksi">
              <a
                className="pd-btn wa"
                href={linkWhatsApp(pesan)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Buka WhatsApp
              </a>

              <a
                className="pd-btn tg"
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