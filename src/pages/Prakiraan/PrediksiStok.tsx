import { useEffect, useState } from 'react'
import { api } from '../../services/api'
import type { StockForecastPage, StockForecastProjection } from '../../types/stockForecast'
import './PrediksiStok.css'

const number = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 })
const modelNames: Record<string, string> = {
  linear_regression: 'Regresi linear',
  moving_average: 'Rata-rata bergerak',
}

function quantity(value: number, unit: string) {
  return number.format(value) + ' ' + unit
}

function Projection({ simulation }: { simulation: StockForecastProjection }) {
  const { unit, startingStock, projectedStock, daysUntilEmpty, suggestedPurchase, dailyStock } = simulation
  const runway = daysUntilEmpty === null ? 'Tidak habis selama periode simulasi'
    : daysUntilEmpty === 0 ? 'Kosong sejak awal simulasi' : 'Habis pada hari ke-' + daysUntilEmpty
  return (
    <div className="stok-skenario">
      <b>Proyeksi simulasi</b>
      <dl>
        <div><dt>Stok awal simulasi</dt><dd>{quantity(startingStock, unit)}</dd></div>
        <div><dt>Stok akhir simulasi</dt><dd>{quantity(projectedStock, unit)}</dd></div>
        <div><dt>Perkiraan habis</dt><dd>{runway}</dd></div>
        <div><dt>Saran restock simulasi</dt><dd>{quantity(suggestedPurchase, unit)}</dd></div>
      </dl>
      <details>
        <summary>Lihat proyeksi harian</summary>
        <ol>
          {dailyStock.map((value, index) => <li key={index}>Hari {index + 1} · {quantity(value, unit)}</li>)}
        </ol>
      </details>
    </div>
  )
}

export default function PrediksiStok() {
  const [data, setData] = useState<StockForecastPage | null>(null)
  const [error, setError] = useState('')
  const [value, setValue] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [retry, setRetry] = useState(0)
  const [demo, setDemo] = useState(false)
  const [demoEnabled, setDemoEnabled] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    api.stockForecast(search, page, demo, controller.signal).then(result => {
      if (controller.signal.aborted) return
      if (!Array.isArray(result?.items)) throw new Error('Format hasil prediksi tidak dikenali.')
      setDemoEnabled(result.demoEnabled)
      setData(result)
    }).catch(cause => {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Prediksi gagal dimuat.')
    })
    return () => controller.abort()
  }, [search, page, retry, demo])

  const reload = () => {
    setError('')
    setData(null)
    setRetry(count => count + 1)
  }

  return (
    <section aria-label="Prediksi stok 7 hari">
      <div className="card prakiraan-catatan">
        {demo ? <>
          <b className="prakiraan-sim">Demo · proyeksi dan saran restock simulasi</b>
          <p>Skenario restoran latihan selama 7 hari, dengan asumsi tanpa restock.</p>
          {data?.model && <small>Model · {modelNames[data.model] ?? data.model}. Sumber · histori sintetis.</small>}
        </> : <>
          <b>{import.meta.env.VITE_LOCAL_DEMO === '1' ? 'Stok database latihan lokal' : 'Stok aktual'}</b>
          <p>Riwayat pemakaian terverifikasi belum cukup untuk memprediksi kebutuhan belanja.</p>
        </>}
        {demoEnabled && <div className="prakiraan-pilihan">
          <button type="button" className="ghost" onClick={() => {
            setDemo(!demo)
            reload()
          }}>{demo ? 'Kembali ke stok aktual' : 'Lihat demo prediksi'}</button>
        </div>}
      </div>
      <form className="stok-pencarian" onSubmit={event => {
        event.preventDefault()
        setSearch(value.trim())
        setPage(1)
        reload()
      }}>
        <input type="search" aria-label="Cari bahan untuk prediksi" placeholder="Cari bahan" maxLength={100}
          value={value} onChange={event => setValue(event.target.value)} />
        <button type="submit">Cari</button>
      </form>
      {error && (
        <div className="card prakiraan-catatan">
          <p role="alert">{error}</p>
          <button type="button" onClick={reload}>Coba lagi</button>
        </div>
      )}
      {!error && !data && <p role="status">Memuat prediksi stok…</p>}
      {data && (
        <>
          {data.forecastStatus === 'unavailable' && (
            <div className="card prakiraan-catatan">
              <p role="status">Model demo sedang tidak tersedia. Stok aktual bisa dilihat di tampilan sebelumnya.</p>
              <button type="button" onClick={reload}>Muat ulang prediksi</button>
            </div>
          )}
          {data.items.length === 0 && <p role="status">Tidak ada bahan yang cocok.</p>}
          <div className="stok-kartu">
            {data.items.map(item => (
              <article key={item.id} className="card">
                <h2>{item.name}</h2>
                {!demo && <div className="stok-aktual">
                  <b>Stok tercatat</b>
                  <p>{quantity(item.stock, item.unit)} · Minimum {quantity(item.minimum, item.unit)}</p>
                </div>}
                {demo && (item.projection ? <Projection simulation={item.projection} />
                  : <p className="stok-kosong">{data.forecastStatus === 'unavailable'
                    ? 'Prediksi demo belum tersedia.' : 'Tidak ada skenario demo untuk bahan ini.'}</p>)}
              </article>
            ))}
          </div>
          {(page > 1 || data.total > data.pageSize) && (
            <nav className="stok-halaman" aria-label="Halaman prediksi stok">
              <button type="button" className="ghost" disabled={page === 1}
                onClick={() => { setData(null); setPage(page - 1) }}>Sebelumnya</button>
              <span>Halaman {page}</span>
              <button type="button" className="ghost" disabled={page * data.pageSize >= data.total}
                onClick={() => { setData(null); setPage(page + 1) }}>Berikutnya</button>
            </nav>
          )}
        </>
      )}
    </section>
  )
}
