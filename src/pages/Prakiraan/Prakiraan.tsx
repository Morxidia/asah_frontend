import { useEffect, useMemo, useState } from 'react'
import ListRow from '../../components/ListRow/ListRow'
import PrediksiStok from './PrediksiStok'
import { NAMA_METODE, NAMA_STATUS, sahPaket, teksEstimasi, type Paket } from './prakiraanData'
import './Prakiraan.css'

const URL_DATA = `${import.meta.env.BASE_URL}data/prakiraan_belanja_ds.json`


export default function Prakiraan() {
  const [lihat, setLihat] = useState<'stok' | 'belanja'>('stok')
  return (
    <>
      <div className="prakiraan-pilihan" aria-label="Jenis prakiraan">
        <button type="button" className={lihat === 'stok' ? '' : 'ghost'}
          aria-pressed={lihat === 'stok'} onClick={() => setLihat('stok')}>Prediksi Stok 7 Hari</button>
        <button type="button" className={lihat === 'belanja' ? '' : 'ghost'}
          aria-pressed={lihat === 'belanja'} onClick={() => setLihat('belanja')}>Estimasi Belanja DS</button>
      </div>
      {lihat === 'stok' ? <PrediksiStok /> : <PrakiraanBelanja />}
    </>
  )
}

function PrakiraanBelanja() {
  const [paket, setPaket] = useState<Paket | null>(null)
  const [galat, setGalat] = useState('')
  const [cari, setCari] = useState('')

  useEffect(() => {
    let aktif = true
    fetch(URL_DATA)
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then(j => {
        if (!aktif) return
        if (sahPaket(j)) setPaket(j)
        else setGalat('Format berkas prakiraan tidak dikenali.')
      })
      .catch(e => aktif && setGalat(`Berkas prakiraan belum bisa dimuat (${e instanceof Error ? e.message : 'galat'}).`))
    return () => {
      aktif = false
    }
  }, [])

  const baris = useMemo(() => {
    const k = cari.trim().toLowerCase()
    return (paket?.data ?? []).filter(r => !k || r.nama_bahan.toLowerCase().includes(k))
  }, [paket, cari])

  if (galat) return <div className="card" style={{ borderColor: 'var(--bad)', color: 'var(--bad)' }}>{galat}</div>
  if (!paket) return <div className="card" style={{ color: 'var(--mut)' }}>Memuat prakiraan…</div>

  const ada = paket.data.filter(r => r.status === 'OK').length
  return (
    <>
      <div className="card prakiraan-catatan">
        {paket.is_simulasi && <b className="prakiraan-sim">{paket.label_data}</b>}
        <p>
          Perkiraan <b>kebutuhan belanja</b> per bahan untuk satu minggu ke depan. Ini bukan prediksi stok habis.
          Metode: {NAMA_METODE[paket.data[0]?.metode] ?? paket.metode}; metode statistik sederhana, bukan model machine learning.
        </p>
        <small>
          Sumber: {paket.sumber_data} (tim Data Science). {ada} dari {paket.data.length} bahan punya estimasi; sisanya belum
          punya riwayat belanja yang cukup, sehingga tidak ditebak.
        </small>
      </div>
      <input
        className="prakiraan-cari"
        type="search"
        value={cari}
        onChange={e => setCari(e.target.value)}
        placeholder="Cari bahan"
        aria-label="Cari bahan"
      />
      <div className="card">
        {baris.length === 0 && <p style={{ color: 'var(--mut)' }}>Tidak ada bahan yang cocok.</p>}
        {baris.map(r => (
          <ListRow
            key={r.id_bahan}
            judul={r.nama_bahan}
            sub={teksEstimasi(r)}
            tag={NAMA_STATUS[r.status] ?? r.status}
            tipe={r.status === 'OK' ? 'ok' : 'warn'}
          />
        ))}
      </div>
    </>
  )
}
