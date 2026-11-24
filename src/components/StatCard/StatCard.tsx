import './StatCard.css'

type Props = { nilai: string | number; label: string }

export default function StatCard({ nilai, label }: Props) {
  return (
    <div className="card statcard">
      <b>{nilai}</b>
      <span>{label}</span>
    </div>
  )
}