import type { Role } from '../../auth/role'
import type { BarangMasuk, Supplier } from '../../types'
import { angka, qty, tgl } from '../../utils/Format'
import { linkTelegram, linkWhatsApp } from '../../utils/Kontak'

import '../Koki/Koki.css'
import './PenerimaanDetail.css'

type Props = {
  role: Role
  penerimaan: BarangMasuk
  suppliers: Supplier[]
  onBack: () => void
}

export default function PenerimaanDetail({
  role,
  penerimaan: m,
  suppliers,
  onBack,
}: Props) {
  const bolehKirim = role === 'MANAJEMEN'

  const toko =
    suppliers.find(s => s.id === m.id_toko) ??
    suppliers.find(s => s.nama === m.nama_toko)

  const total =
    m.total_biaya ??
    m.items.reduce((sum, i) => sum + i.jumlah * (i.harga_dibayar ?? 0), 0)

  const pesan = [
    `Penerimaan barang #${m.id}`,
    `Toko: ${m.nama_toko}`,
    `Tanggal: ${tgl(m.tanggal)}`,
    '',
    ...m.items.map(i => `- ${i.nama_barang}: ${qty(i.jumlah, i.satuan)}`),
    ...(total > 0 ? ['', `Total: Rp ${angka(total)}`] : []),
    ...(m.catatan ? ['', `Catatan: ${m.catatan}`] : []),
  ].join('\n')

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
            <dt>Toko</dt>
            <dd>{m.nama_toko}</dd>
          </div>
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
          {m.catatan && (
            <div>
              <dt>Catatan</dt>
              <dd>{m.catatan}</dd>
            </div>
          )}
        </dl>
      </div>

      <h2>Bahan yang diterima ({m.items.length})</h2>

      <div className="card">
        {m.items.length === 0 && (
          <div className="flow-kosong">Tidak ada bahan tercatat.</div>
        )}

        {m.items.map(i => (
          <div className="pd-baris" key={i.id_barang}>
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

        {total > 0 && (
          <div className="pd-total">
            <span>Total biaya</span>
            <b>Rp {angka(total)}</b>
          </div>
        )}
      </div>

      {bolehKirim && (
        <>
          <h2>Hubungi / bagikan</h2>

          <div className="card">
            <p className="koki-hint" style={{ marginTop: 0 }}>
              Pesan berisi ringkasan penerimaan ini sudah terisi otomatis.
            </p>

            <div className="pd-aksi">
              <a
                className="pd-btn wa"
                href={linkWhatsApp(toko?.linkToko ?? toko?.telp, pesan)}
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