// One row of filters above the charts: date range and kiosk.
import { useEffect, useState } from 'react'
import { api } from '@/lib/api'

function isoDay(d) {
  return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
}

export function defaultFilters() {
  const to = new Date()
  const from = new Date(Date.now() - 29 * 86400_000)
  return { from: isoDay(from), to: isoDay(to), kiosk: '' }
}

const PRESETS = [
  { label: '7 days', days: 7 },
  { label: '30 days', days: 30 },
  { label: '90 days', days: 90 }
]

export default function Filters({ value, onChange }) {
  const [kiosks, setKiosks] = useState([])
  useEffect(() => {
    api('/api/kiosks').then(setKiosks).catch(() => {})
  }, [])
  const set = (patch) => onChange({ ...value, ...patch })
  return (
    <div className="mb-5 flex flex-wrap items-end gap-3">
      <div className="flex gap-1">
        {PRESETS.map((p) => (
          <button
            key={p.days}
            type="button"
            className="btn text-sm"
            onClick={() => set({ from: isoDay(new Date(Date.now() - (p.days - 1) * 86400_000)), to: isoDay(new Date()) })}
          >
            {p.label}
          </button>
        ))}
      </div>
      <label className="flex flex-col text-xs">
        <span className="muted">From</span>
        <input type="date" className="input" value={value.from} onChange={(e) => set({ from: e.target.value })} />
      </label>
      <label className="flex flex-col text-xs">
        <span className="muted">To</span>
        <input type="date" className="input" value={value.to} onChange={(e) => set({ to: e.target.value })} />
      </label>
      <label className="flex flex-col text-xs">
        <span className="muted">Kiosk</span>
        <select className="input" value={value.kiosk} onChange={(e) => set({ kiosk: e.target.value })}>
          <option value="">All kiosks</option>
          {kiosks.map((k) => (
            <option key={k.id} value={k.id}>
              {k.name}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
