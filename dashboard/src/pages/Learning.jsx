// Learning and behaviour: the proposal's decision indicators. Engagement alone is not
// evidence of impact, so this page focuses on choices: accuracy, swaps and plate diversity.
import { useState } from 'react'
import { fmt, pct, query } from '@/lib/api'
import { useData } from '@/lib/useData'
import { foodName, moduleName, roundName } from '@/lib/names'
import Filters, { defaultFilters } from '@/components/Filters'
import { BarList, ChartCard, ColumnChart, DataTable, LegendItem, StatTile } from '@/components/charts'

export default function Learning() {
  const [f, setF] = useState(defaultFilters)
  const q = query(f)
  const { data, error, loading } = useData([`/api/stats/modules${q}`, `/api/stats/thali${q}`, `/api/stats/rounds${q}`], [q])
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Learning &amp; behaviour</h1>
      <Filters value={f} onChange={setF} />
      {error ? <p style={{ color: 'var(--critical)' }}>{error.message}</p> : null}
      {loading && !data ? <p className="muted">Loading…</p> : null}
      {data ? <Body modules={data[0]} thali={data[1]} rounds={data[2]} /> : null}
    </div>
  )
}

function Body({ modules, thali, rounds }) {
  const t = thali.summary
  const diversity = [1, 2, 3, 4, 5].map((g) => ({
    groups: g,
    plates: thali.diversity.find((d) => d.groups === g)?.plates ?? 0
  }))
  const roundRows = rounds
    .map((r) => ({ ...r, rate: r.first_attempts ? r.first_correct / r.first_attempts : 0 }))
    .sort((a, b) => a.rate - b.rate)

  return (
    <div className="flex flex-col gap-5">
      <ChartCard
        title="Modules"
        subtitle="First-try accuracy = picked the healthy / right answer before any hint"
        table={null}
      >
        <DataTable
          columns={[
            { key: 'module', label: 'Module', render: (r) => moduleName(r.module) },
            { key: 'started', label: 'Started', num: true },
            { key: 'completed', label: 'Completed', num: true },
            { key: 'rate', label: 'Completion', num: true, render: (r) => pct(r.completed, r.started) },
            {
              key: 'acc',
              label: 'First-try accuracy',
              num: true,
              render: (r) => (r.module === 'thali' ? pct(r.thali_accepted, r.thali_placements) : pct(r.first_correct, r.first_attempts))
            },
            { key: 'challenges_accepted', label: 'Home challenges accepted', num: true }
          ]}
          rows={modules}
        />
        <p className="muted mt-2 text-xs">
          For Build My Thali, accuracy is the share of foods placed that were accepted (not a sometimes food or a repeat group).
        </p>
      </ChartCard>

      <h2 className="mt-2 text-lg font-semibold">🍛 Build My Thali: plate diversity</h2>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label="Thalis built" value={fmt(t.plates)} />
        <StatTile label="Average food groups per plate" value={t.avg_groups ?? '–'} note="Out of 5" />
        <StatTile label="Full plates (all 5 groups)" value={pct(diversity[4].plates, t.plates)} />
        <StatTile
          label="Tried a sometimes food, then swapped"
          value={pct(t.plates_with_swap, t.plates)}
          note="Picked a treat, got a hint, finished with a healthy plate"
        />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <ChartCard
          title="Food groups on each plate"
          subtitle="Number of thalis by how many of the 5 groups they had"
          table={<DataTable columns={[{ key: 'groups', label: 'Food groups' }, { key: 'plates', label: 'Thalis', num: true }]} rows={diversity} />}
        >
          <ColumnChart valueLabel="Thalis" data={diversity.map((d) => ({ label: `${d.groups} group${d.groups > 1 ? 's' : ''}`, short: `${d.groups}`, value: d.plates }))} height={200} />
        </ChartCard>
        <ChartCard
          title="Foods children reach for"
          legend={
            <>
              <LegendItem color="var(--series-1)" label="Placed on the plate" />
              <LegendItem color="var(--series-2)" label="Tried, sent back" />
            </>
          }
          table={
            <DataTable
              columns={[
                { key: 'food', label: 'Food', render: (r) => foodName(r.food) },
                { key: 'placed', label: 'Placed', num: true },
                { key: 'treat_tries', label: 'Sent back (sometimes food)', num: true },
                { key: 'same_group_tries', label: 'Sent back (repeat group)', num: true }
              ]}
              rows={thali.foods}
            />
          }
        >
          <BarList
            rows={thali.foods.slice(0, 10).map((r) => ({
              label: foodName(r.food),
              a: r.placed,
              b: r.treat_tries + r.same_group_tries,
              tip: `${fmt(r.placed)} placed · ${fmt(r.treat_tries)} sometimes-food tries · ${fmt(r.same_group_tries)} repeat-group tries`
            }))}
          />
        </ChartCard>
      </div>

      <h2 className="mt-2 text-lg font-semibold">Questions children find hardest</h2>
      <ChartCard title="First-try accuracy per question" subtitle="Lowest first. A low score may mean the question or pictures need changing." table={null}>
        <DataTable
          columns={[
            { key: 'round', label: 'Question', render: (r) => roundName(r.round) },
            { key: 'module', label: 'Module', render: (r) => moduleName(r.module) },
            { key: 'first_attempts', label: 'Answered', num: true },
            { key: 'rate', label: 'Right first time', num: true, render: (r) => pct(r.first_correct, r.first_attempts) }
          ]}
          rows={roundRows}
        />
      </ChartCard>
    </div>
  )
}
