import type { Barang, FlowItemInput } from '../../types'
import { qty } from '../../utils/Format'

type Props = {
  barang: Barang[]
  items: FlowItemInput[]
  onChange: (next: FlowItemInput[]) => void
  showAvailable?: boolean
}

export default function FlowItemsEditor({ barang, items, onChange, showAvailable }: Props) {
  const updateRow = (index: number, patch: Partial<FlowItemInput>) => {
    onChange(items.map((row, idx) => (idx === index ? { ...row, ...patch } : row)))
  }

  const removeRow = (index: number) => {
    onChange(items.filter((_, idx) => idx !== index))
  }

  const addRow = () => {
    const usedIds = new Set(items.map(i => i.id_barang))
    const candidate = barang.find(b => !usedIds.has(b.id)) ?? barang[0]
    if (!candidate) return
    onChange([...items, { id_barang: candidate.id, jumlah: 1 }])
  }

  return (
    <div className="flow-items">
      {items.map((item, idx) => {
        const selected = barang.find(b => b.id === item.id_barang)
        return (
          <div className="flow-item" key={`${idx}-${item.id_barang}`}>
          <div className="flow-item-row">
            <select
              value={item.id_barang}
              onChange={e => updateRow(idx, { id_barang: Number(e.target.value) })}
            >
              {barang.map(b => (
                <option key={b.id} value={b.id}>
                  {b.nama}
                </option>
              ))}
            </select>
            <input
              type="number"
              inputMode="decimal"
              min="0.01"
              step="any"
              value={item.jumlah}
              onChange={e => updateRow(idx, { jumlah: Number(e.target.value) })}
              aria-label={`Jumlah ${selected?.nama ?? 'barang'}`}
            />
            <span className="flow-unit">{selected?.satuan}</span>
            {items.length > 1 && (
              <button
                type="button"
                className="ghost flow-del"
                onClick={() => removeRow(idx)}
                aria-label="Hapus baris"
              >
                ×
              </button>
            )}
          </div>
          {showAvailable && selected && (
            <small className="flow-avail">Tersedia {qty(selected.stock, selected.satuan)}</small>
          )}
          </div>
        )
      })}
      <button type="button" className="ghost flow-add-line" onClick={addRow}>
        Tambah baris barang
      </button>
    </div>
  )
}