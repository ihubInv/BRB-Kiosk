// Minimal SVG charts following the dataviz rules: thin bars (<=24px) with 4px rounded
// data-ends, hairline recessive grid, text in text colors, hover tooltips, and a table
// view for every chart so no value is reachable by hover alone.
import { useLayoutEffect, useRef, useState } from 'react'
import { fmt } from '@/lib/api'

function useWidth() {
  const ref = useRef(null)
  const [w, setW] = useState(600)
  useLayoutEffect(() => {
    if (!ref.current) return
    const ro = new ResizeObserver(([e]) => setW(Math.max(240, e.contentRect.width)))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return [ref, w]
}

function niceMax(v) {
  if (v <= 5) return 5
  const p = 10 ** Math.floor(Math.log10(v))
  const n = v / p
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p
}

// Path for a bar with rounded top corners and a square base.
function barPath(x, y, w, h, r = 4) {
  if (h <= 0) return ''
  const rr = Math.min(r, w / 2, h)
  return `M${x},${y + h} V${y + rr} Q${x},${y} ${x + rr},${y} H${x + w - rr} Q${x + w},${y} ${x + w},${y + rr} V${y + h} Z`
}
export function ChartCard({ title, subtitle, table, children, legend }) {
  const [showTable, setShowTable] = useState(false)
  return (
    <section className="card p-5">
      <div className="mb-3 flex items-start justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold">{title}</h3>
          {subtitle ? <p className="muted text-sm">{subtitle}</p> : null}
        </div>
        {table ? (
          <button type="button" className="muted text-sm underline" onClick={() => setShowTable(!showTable)}>
            {showTable ? 'Show chart' : 'Show table'}
          </button>
        ) : null}
      </div>
      {legend ? <div className="mb-2 flex gap-4 text-sm">{legend}</div> : null}
      {showTable ? table : children}
    </section>
  )
}

export function LegendItem({ color, label }) {
  return (
    <span className="flex items-center gap-2">
      <span className="inline-block h-[3px] w-4 rounded" style={{ background: color }} />
      <span className="muted">{label}</span>
    </span>
  )
}

export function Empty({ children = 'No data for this period yet.' }) {
  return <p className="muted py-10 text-center text-sm">{children}</p>
}

// Vertical columns, one series. data: [{ label, value, tip }]
export function ColumnChart({ data, height = 220, color = 'var(--series-1)', valueLabel = 'Sessions' }) {
  const [ref, width] = useWidth()
  const [hover, setHover] = useState(null)
  if (!data.length) return <Empty />
  const pad = { l: 40, r: 8, t: 10, b: 26 }
  const plotW = width - pad.l - pad.r
  const plotH = height - pad.t - pad.b
  const max = niceMax(Math.max(1, ...data.map((d) => d.value)))
  const band = plotW / data.length
  const bw = Math.min(24, Math.max(2, band - 2))
  const ticks = [0, max / 2, max]
  const labelEvery = Math.ceil(data.length / Math.max(1, Math.floor(plotW / 56)))
  return (
    <div ref={ref} className="relative">
      <svg width={width} height={height} role="img" aria-label={valueLabel}>
        {ticks.map((t) => {
          const y = pad.t + plotH - (t / max) * plotH
          return (
            <g key={t}>
              <line x1={pad.l} x2={width - pad.r} y1={y} y2={y} stroke="var(--grid)" strokeWidth="1" />
              <text x={pad.l - 6} y={y + 4} textAnchor="end" fontSize="11" fill="var(--text-secondary)">
                {fmt(t)}
              </text>
            </g>
          )
        })}
        {data.map((d, i) => {
          const h = (d.value / max) * plotH
          const x = pad.l + i * band + (band - bw) / 2
          return (
            <g key={d.label}>
              <path d={barPath(x, pad.t + plotH - h, bw, h)} fill={color} opacity={hover == null || hover === i ? 1 : 0.55} />
              {i % labelEvery === 0 ? (
                <text x={x + bw / 2} y={height - 8} textAnchor="middle" fontSize="11" fill="var(--text-secondary)">
                  {d.short ?? d.label}
                </text>
              ) : null}
              {/* Hit target: the whole band, taller than the bar. */}
              <rect
                x={pad.l + i * band}
                y={pad.t}
                width={band}
                height={plotH}
                fill="transparent"
                tabIndex={0}
                onPointerEnter={() => setHover(i)}
                onPointerLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
              />
            </g>
          )
        })}
      </svg>
      {hover != null ? (
        <div
          className="card pointer-events-none absolute px-3 py-2 text-sm shadow-lg"
          style={{
            left: Math.min(width - 160, Math.max(0, pad.l + hover * band + band / 2 - 70)),
            top: 0
          }}
        >
          <div className="font-semibold">{fmt(data[hover].value)}</div>
          <div className="muted">
            {valueLabel} · {data[hover].label}
          </div>
          {data[hover].tip ? <div className="muted">{data[hover].tip}</div> : null}
        </div>
      ) : null}
    </div>
  )
}

// Horizontal bars, one or two series. rows: [{ label, a, b? }]; value at the bar tip.
export function BarList({ rows, aLabel, bLabel, format = fmt }) {
  const [hover, setHover] = useState(null)
  if (!rows.length) return <Empty />
  const two = rows.some((r) => r.b != null)
  const max = Math.max(1, ...rows.flatMap((r) => [r.a ?? 0, r.b ?? 0]))
  const barH = 14
  return (
    <div className="flex flex-col gap-3">
      {rows.map((r, i) => (
        <div
          key={r.label}
          className="relative grid grid-cols-[minmax(90px,160px)_1fr] items-center gap-3"
          onPointerEnter={() => setHover(i)}
          onPointerLeave={() => setHover(null)}
        >
          <div className="truncate text-sm" title={r.label}>
            {r.label}
          </div>
          <div className="flex flex-col gap-[2px]">
            {[
              ['a', 'var(--series-1)'],
              ...(two ? [['b', 'var(--series-2)']] : [])
            ].map(([k, color]) => {
              const v = r[k] ?? 0
              return (
                <div key={k} className="flex items-center gap-2">
                  <div
                    style={{
                      width: `${Math.max(0.5, (v / max) * 85)}%`,
                      height: barH,
                      background: color,
                      borderRadius: '0 4px 4px 0'
                    }}
                  />
                  <span className="text-xs tabular-nums">{format(v)}</span>
                </div>
              )
            })}
          </div>
          {hover === i && r.tip ? (
            <div className="card pointer-events-none absolute top-full left-40 z-10 px-3 py-2 text-sm shadow-lg">
              {r.tip}
            </div>
          ) : null}
        </div>
      ))}
      {two ? null : <span className="sr-only">{aLabel}</span>}
      {bLabel ? <span className="sr-only">{bLabel}</span> : null}
    </div>
  )
}

export function DataTable({ columns, rows }) {
  return (
    <div className="overflow-x-auto">
      <table className="data">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} className={c.num ? 'num' : ''}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {columns.map((c) => (
                <td key={c.key} className={c.num ? 'num' : ''}>
                  {c.render ? c.render(r) : c.num ? fmt(r[c.key]) : r[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function StatTile({ label, value, note }) {
  return (
    <div className="card p-4">
      <div className="muted text-sm">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
      {note ? <div className="muted mt-1 text-xs">{note}</div> : null}
    </div>
  )
}
