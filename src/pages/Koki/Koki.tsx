import ListRow from '../../components/ListRow/ListRow'
import { daftarBahan } from '../../data/dummy'
import './Koki.css'

type Props = { diminta: string[]; onRestock: (nama: string) => void }

export default function Koki({ diminta, onRestock }: Props) {
  return (
    <>
      <p className="koki-hint">
        Tampilan koki: cek stok bahan dan kirim permintaan ke supplier.
      </p>

      <div className="card">
        {daftarBahan.map(b => {
          const menipis = b.stok < b.min
          const sudah = diminta.includes(b.nama)

          return (
            <ListRow
              key={b.nama}
              judul={b.nama}
              sub={`${b.supplier} · ${b.stok}/${b.min} ${b.satuan}`}
              tag={menipis ? 'Menipis' : 'Aman'}
              tipe={menipis ? 'bad' : 'ok'}
            >
              {menipis && (
                <button
                  className={sudah ? 'ghost' : ''}
                  disabled={sudah}
                  onClick={() => onRestock(b.nama)}
                >
                  {sudah ? 'Terkirim ✓' : 'Minta restock'}
                </button>
              )}
            </ListRow>
          )
        })}
      </div>
    </>
  )
}