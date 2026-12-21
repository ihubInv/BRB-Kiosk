import { useState } from 'react'
import { duration, fmt, pct, query, session } from '@/lib/api'
import { useData } from '@/lib/useData'
import { stepName } from '@/lib/names'
import Filters, { defaultFilters } from '@/components/Filters'
import { BarList, ChartCard, ColumnChart, DataTable, StatTile } from '@/components/charts'

// Every day in the range, so days with no sessions show as zero, not as gaps.
function fillDays(rows, from, to) {
  const map = Object.fromEntries(rows.map((r) => [r.day, r]))
  const out = []
  for (let d = new Date(`${from}T00:00:00Z`); d <= new Date(`${to}T00:00:00Z`); d = new Date(d.getTime() + 86400_000)) {
    const day = d.toISOString().slice(0, 10)
    out.push(map[day] ?? { day, sessions: 0, completed: 0 })
  }
  return out
}

export default function Overview() {
  const [f, setF] = useState(defaultFilters)
  const q = query(f)
  const { data, error, loading } = useData(
    [`/api/stats/overview${q}`, `/api/stats/daily${q}`, `/api/stats/hours${q}`, `/api/stats/dropoff${q}`],
    [q]
  )

  return (
    <div>
      <div className="mb-4 flex items-baseline justify-between">
        <h1 className="text-2xl font-bold">Overview</h1>
        <a className="btn text-sm" href={`/api/stats/export.csv${q}`} onClick={(e) => downloadCsv(e, q)}>
          Download sessions (CSV)
        </a>
      </div>
      <Filters value={f} onChange={setF} />
      {error ? <p style={{ color: 'var(--critical)' }}>{error.message}</p> : null}
      {loading && !data ? <p className="muted">Loading…</p> : null}
      {data ? <Body f={f} overview={data[0]} daily={data[1]} hours={data[2]} dropoff={data[3]} /> : null}
    </div>
  )
}

// The CSV needs the login token, so fetch it rather than following the link.
async function downloadCsv(e, q) {
  e.preventDefault()
  const res = await fetch(`/api/stats/export.csv${q}`, { headers: { authorization: `Bearer ${session.token}` } })
  const blob = await res.blob()
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'brb-kiosk-sessions.csv'
  a.click()
  URL.revokeObjectURL(a.href)
}

function Body({ f, overview, daily, hours, dropoff }) {
  const s = overview.sessions
  const days = fillDays(daily, f.from, f.to)
  const hourRows = Array.from({ length: 24 }, (_, h) => ({
    hour: h,
    sessions: hours.find((r) => r.hour === h)?.sessions ?? 0
  })).filter((r, i, all) => r.sessions || (i >= 7 && i <= 19) || all.some((x) => x.hour === i && x.sessions))

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        <StatTile label="Sessions" value={fmt(s.total)} note="One child's visit, start to finish" />
        <StatTile label="Completed" value={pct(s.completed, s.total)} note={`${fmt(s.completed)} finished at least one module`} />
        <StatTile label="Average visit" value={duration(s.avg_seconds)} />
        <StatTile label="Modules completed" value={fmt(overview.activity.modules_completed)} />
        <StatTile label="Home challenges accepted" value={fmt(overview.activity.challenges_accepted)} />
        <StatTile label="Kiosks online (24 h)" value={`${fmt(overview.kiosks.seen_24h)} / ${fmt(overview.kiosks.total)}`} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ChartCard
            title="Sessions per day"
            subtitle="India time"
            table={
              <DataTable
                columns={[
                  { key: 'day', label: 'Day' },
                  { key: 'sessions', label: 'Sessions', num: true },
                  { key: 'completed', label: 'Completed', num: true }
                ]}
                rows={days}
              />
            }
          >
            <ColumnChart
              data={days.map((d) => ({
                label: d.day,
                short: d.day.slice(5),
                value: d.sessions,
                tip: `${fmt(d.completed)} completed`
              }))}
            />
          </ChartCard>
        </div>
        <ChartCard title="Language chosen" subtitle="Share of sessions">
          <div className="flex flex-col gap-4 py-4">
            <StatTile label="हिन्दी Hindi" value={pct(s.hindi, s.total)} note={`${fmt(s.hindi)} sessions`} />
            <StatTile label="English" value={pct(s.english, s.total)} note={`${fmt(s.english)} sessions`} />
          </div>
        </ChartCard>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <ChartCard
          title="Busy hours"
          subtitle="Sessions started, by hour of day (India time)"
          table={<DataTable columns={[{ key: 'hour', label: 'Hour' }, { key: 'sessions', label: 'Sessions', num: true }]} rows={hourRows} />}
        >
          <ColumnChart data={hourRows.map((r) => ({ label: `${r.hour}:00`, short: `${r.hour}`, value: r.sessions }))} height={200} />
        </ChartCard>
        <ChartCard
          title="Where unfinished visits stopped"
          subtitle={`Last screen reached. ${fmt(s.idle)} visits ended because the child walked away (idle reset).`}
          table={
            <DataTable
              columns={[
                { key: 'step', label: 'Last screen', render: (r) => stepName(r.step) },
                { key: 'sessions', label: 'Sessions', num: true }
              ]}
              rows={dropoff}
            />
          }
        >
          <BarList rows={dropoff.map((r) => ({ label: stepName(r.step), a: r.sessions }))} />
        </ChartCard>
      </div>
    </div>
  )
}
