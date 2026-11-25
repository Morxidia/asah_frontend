import type { ReactNode } from 'react'
import './ListRow.css'

type Props = {
  judul: string
  sub: string
  tag?: string
  tipe?: 'ok' | 'warn' | 'bad'
  onClick?: () => void
  children?: ReactNode
}

export default function ListRow({ judul, sub, tag, tipe = 'ok', onClick, children }: Props) {
  return (
    <div
      className={`listrow${onClick ? ' klik' : ''}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      <div className="listrow-teks">
        <b>{judul}</b>
        <small>{sub}</small>
      </div>
      {tag && <span className={`listrow-tag ${tipe}`}>{tag}</span>}
      {children}
    </div>
  )
}