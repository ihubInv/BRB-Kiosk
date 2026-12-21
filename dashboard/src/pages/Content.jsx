// Content editor: change what the kiosks say and show, then publish a new version.
// Editors work on one shared draft; publishing validates it and creates a numbered
// version that kiosks download the next time they are online.
import { useEffect, useMemo, useState } from 'react'
import { validatePack } from '@pack/validate.mjs'
import { api, canEdit, isAdmin, when } from '@/lib/api'

export default function Content({ user }) {
  const [pack, setPack] = useState(null)
  const [meta, setMeta] = useState(null)
  const [dirty, setDirty] = useState(false)
  const [section, setSection] = useState('strings')
  const [status, setStatus] = useState(null)
  const editable = canEdit(user)

  async function load() {
    const d = await api('/api/content/draft')
    setPack(d.pack)
    setMeta(d)
    setDirty(false)
  }
  useEffect(() => {
    load()
  }, [])

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    const on = (e) => {
      if (dirty) e.preventDefault()
    }
    window.addEventListener('beforeunload', on)
    return () => window.removeEventListener('beforeunload', on)
  }, [dirty])

  const edit = (fn) => {
    const p = structuredClone(pack)
    fn(p)
    setPack(p)
    setDirty(true)
  }

  async function save() {
    setStatus({ text: 'Saving…' })
    try {
      const res = await api('/api/content/draft', { method: 'PUT', body: { pack } })
      setDirty(false)
      setStatus({ ok: true, text: res.problems.length ? `Saved, with ${res.problems.length} problem(s) to fix before publishing.` : 'Draft saved.' })
    } catch (err) {
      setStatus({ ok: false, text: err.message })
    }
  }

  const problems = useMemo(() => (pack ? validatePack({ ...pack, format: 1, version: 1 }) : []), [pack])
  if (!pack) return <p className="muted">Loading…</p>

  const langs = pack.languages
  const sections = [
    { id: 'strings', label: 'App text' },
    ...pack.modules.map((m) => ({ id: `module:${m.id}`, label: `${m.emoji} ${m.title.en}` })),
    { id: 'publish', label: `Publish${problems.length ? ` (${problems.length} problems)` : ''}` }
  ]

  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-0 z-10 -mx-8 flex items-center gap-4 border-b px-8 py-3" style={{ background: 'var(--surface-0)', borderColor: 'var(--border)' }}>
        <h1 className="text-2xl font-bold">Content</h1>
        <span className="muted text-sm">
          Draft last saved {when(meta?.updated_at)}
          {meta?.updated_by ? ` by ${meta.updated_by}` : ''}
        </span>
        <div className="flex-1" />
        {status ? <span className="text-sm" style={{ color: status.ok === false ? 'var(--critical)' : 'var(--text-secondary)' }}>{status.text}</span> : null}
        {dirty ? <span className="text-sm font-semibold" style={{ color: 'var(--series-2)' }}>Unsaved changes</span> : null}
        {editable ? (
          <>
            <button type="button" className="btn" disabled={!dirty} onClick={load}>
              Discard
            </button>
            <button type="button" className="btn btn-primary" disabled={!dirty} onClick={save}>
              Save draft
            </button>
          </>
        ) : (
          <span className="muted text-sm">Read only: ask an admin for editor access</span>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-[220px_1fr]">
        <nav className="flex flex-col gap-1 self-start lg:sticky lg:top-20">
          {sections.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSection(s.id)}
              className="rounded-lg px-3 py-2 text-left text-sm"
              style={section === s.id ? { background: 'var(--surface-1)', color: 'var(--accent)', fontWeight: 600 } : {}}
            >
              {s.label}
            </button>
          ))}
          <p className="muted mt-4 px-3 text-xs">
            Every text has a Hindi and an English version. Children hear these lines read aloud, so keep them short and simple.
          </p>
        </nav>

        <fieldset disabled={!editable} className="min-w-0">
          {section === 'strings' ? <StringsEditor pack={pack} langs={langs} edit={edit} /> : null}
          {section.startsWith('module:') ? (
            <ModuleEditor key={section} pack={pack} langs={langs} edit={edit} moduleId={section.slice(7)} />
          ) : null}
          {section === 'publish' ? (
            <Publish user={user} problems={problems} dirty={dirty} onRestored={load} />
          ) : null}
        </fieldset>
      </div>
    </div>
  )
}

// --- Small building blocks ---

function Field({ label, children, hint }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">{label}</span>
      {children}
      {hint ? <span className="muted text-xs">{hint}</span> : null}
    </label>
  )
}

// One text in every language, side by side.
function MultiText({ label, value = {}, langs, onChange, long }) {
  return (
    <div className="flex flex-col gap-1 text-sm">
      {label ? <span className="font-medium">{label}</span> : null}
      <div className="grid gap-2 md:grid-cols-2">
        {langs.map((l) => (
          <div key={l.id} className="flex items-start gap-2">
            <span className="muted w-14 shrink-0 pt-1.5 text-xs">{l.label}</span>
            {long ? (
              <textarea className="input" rows={2} value={value[l.id] ?? ''} onChange={(e) => onChange({ ...value, [l.id]: e.target.value })} />
            ) : (
              <input className="input" value={value[l.id] ?? ''} onChange={(e) => onChange({ ...value, [l.id]: e.target.value })} />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function EmojiInput({ value, onChange, title = 'Picture' }) {
  return (
    <input
      className="input w-16 text-center text-2xl"
      title={title}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      maxLength={8}
    />
  )
}

function Card({ title, children, actions }) {
  return (
    <section className="card mb-4 p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-semibold">{title}</h2>
        <div className="flex gap-2">{actions}</div>
      </div>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  )
}

const STRING_LABELS = {
  welcomeTitle: 'Welcome screen title',
  tapToStart: 'Welcome button',
  chooseLanguage: 'Language screen title',
  pickMission: 'Module menu title',
  findOut: "\"Let's find out\" heading",
  great: 'Praise after a right answer',
  tryAgain: 'Gentle retry message',
  tryAgainBtn: 'Retry button',
  next: 'Next button',
  challengeTitle: 'Home challenge title',
  iWillTry: 'Accept challenge button',
  youEarned: 'Star reward message',
  youGotBadge: 'Badge reward message',
  myBadges: 'Badges heading',
  playAgain: 'Play again button',
  finish: 'Finish button',
  stillThere: 'Idle warning',
  bye: 'Goodbye message'
}

function StringsEditor({ pack, langs, edit }) {
  const keys = Object.keys(pack.strings[langs[0].id])
  return (
    <Card title="App text (buttons and headings used on every screen)">
      {keys.map((k) => (
        <MultiText
          key={k}
          label={STRING_LABELS[k] ?? k}
          langs={langs}
          value={Object.fromEntries(langs.map((l) => [l.id, pack.strings[l.id]?.[k]]))}
          onChange={(v) =>
            edit((p) => {
              for (const l of langs) p.strings[l.id][k] = v[l.id]
            })
          }
        />
      ))}
    </Card>
  )
}

function ModuleEditor({ pack, langs, edit, moduleId }) {
  const idx = pack.modules.findIndex((m) => m.id === moduleId)
  const m = pack.modules[idx]
  const set = (fn) => edit((p) => fn(p.modules[idx], p))

  return (
    <div>
      <Card title="Module">
        <div className="flex items-end gap-3">
          <Field label="Menu picture">
            <EmojiInput value={m.emoji} onChange={(v) => set((x) => (x.emoji = v))} />
          </Field>
          <div className="flex-1">
            <MultiText label="Title" value={m.title} langs={langs} onChange={(v) => set((x) => (x.title = v))} />
          </div>
        </div>
        <div className="flex items-end gap-3">
          <Field label="Badge">
            <EmojiInput value={m.badge.emoji} onChange={(v) => set((x) => (x.badge.emoji = v))} />
          </Field>
          <div className="flex-1">
            <MultiText label="Badge name" value={m.badge.name} langs={langs} onChange={(v) => set((x) => (x.badge.name = v))} />
          </div>
        </div>
        {m.intro ? <MultiText label="Opening line" value={m.intro} langs={langs} onChange={(v) => set((x) => (x.intro = v))} /> : null}
        <MultiText label="Home challenge (one small action to try offline)" long value={m.challenge} langs={langs} onChange={(v) => set((x) => (x.challenge = v))} />
      </Card>

      {m.game === 'thali' ? <ThaliEditor pack={pack} langs={langs} edit={edit} /> : null}
      {m.game === 'rounds' && Array.isArray(m.rounds) ? (
        <RoundsEditor rounds={m.rounds} langs={langs} onChange={(fn) => set((x) => fn(x.rounds))} />
      ) : null}
      {m.rounds === 'quiz' ? <QuizEditor pack={pack} langs={langs} edit={edit} /> : null}
    </div>
  )
}

let counter = 0
const newId = (prefix) => `${prefix}-${Date.now().toString(36)}${(counter++).toString(36)}`

function blankRound(langs) {
  const t = () => Object.fromEntries(langs.map((l) => [l.id, '']))
  return {
    id: newId('round'),
    prompt: t(),
    options: [
      { id: newId('opt'), emoji: '', label: t(), correct: true },
      { id: newId('opt'), emoji: '', label: t() }
    ],
    praise: t(),
    hint: t(),
    collect: '⭐'
  }
}

function RoundsEditor({ rounds, langs, onChange, title = 'Questions' }) {
  return (
    <div>
      <h2 className="mb-3 font-semibold">
        {title} <span className="muted text-sm font-normal">({rounds.length}, played in this order; picture order is shuffled)</span>
      </h2>
      {rounds.map((r, i) => (
        <RoundEditor
          key={r.id}
          n={i + 1}
          round={r}
          langs={langs}
          last={i === rounds.length - 1}
          onChange={(fn) => onChange((rs) => fn(rs[i]))}
          onMove={(d) =>
            onChange((rs) => {
              const [x] = rs.splice(i, 1)
              rs.splice(i + d, 0, x)
            })
          }
          onDelete={() => window.confirm('Delete this question?') && onChange((rs) => rs.splice(i, 1))}
        />
      ))}
      <button type="button" className="btn" onClick={() => onChange((rs) => rs.push(blankRound(langs)))}>
        + Add a question
      </button>
    </div>
  )
}

function RoundEditor({ n, round: r, langs, onChange, onMove, onDelete, last }) {
  const setOpt = (j, fn) => onChange((x) => fn(x.options[j], x))
  return (
    <Card
      title={`${n}. ${r.prompt.en || 'New question'}`}
      actions={
        <>
          <button type="button" className="btn text-xs" disabled={n === 1} onClick={() => onMove(-1)}>
            ↑
          </button>
          <button type="button" className="btn text-xs" disabled={last} onClick={() => onMove(1)}>
            ↓
          </button>
          <button type="button" className="btn btn-danger text-xs" onClick={onDelete}>
            Delete
          </button>
        </>
      }
    >
      <MultiText label="Question" value={r.prompt} langs={langs} onChange={(v) => onChange((x) => (x.prompt = v))} />
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">Picture choices (mark the one right answer)</span>
        {r.options.map((o, j) => (
          <div key={o.id} className="flex items-center gap-3 rounded-lg p-2" style={{ background: o.correct ? 'var(--surface-0)' : undefined }}>
            <label className="flex items-center gap-1 text-xs">
              <input
                type="radio"
                name={`correct-${r.id}`}
                checked={!!o.correct}
                onChange={() =>
                  onChange((x) => {
                    x.options.forEach((opt, k) => (opt.correct = k === j))
                  })
                }
              />
              Right
            </label>
            <EmojiInput value={o.emoji} onChange={(v) => setOpt(j, (opt) => (opt.emoji = v))} />
            <div className="flex-1">
              <MultiText value={o.label} langs={langs} onChange={(v) => setOpt(j, (opt) => (opt.label = v))} />
            </div>
            {r.reveal ? (
              <input
                className="input w-20"
                type="number"
                min={0}
                max={20}
                title={`How many ${r.reveal.emoji} to show`}
                value={r.reveal.counts?.[o.id] ?? 0}
                onChange={(e) => onChange((x) => (x.reveal.counts = { ...x.reveal.counts, [o.id]: Number(e.target.value) }))}
              />
            ) : null}
            <button type="button" className="btn btn-danger text-xs" disabled={r.options.length <= 2} onClick={() => onChange((x) => x.options.splice(j, 1))}>
              ✕
            </button>
          </div>
        ))}
        {r.options.length < 3 ? (
          <button
            type="button"
            className="btn self-start text-xs"
            onClick={() => onChange((x) => x.options.push({ id: newId('opt'), emoji: '', label: Object.fromEntries(langs.map((l) => [l.id, ''])) }))}
          >
            + Add a choice
          </button>
        ) : null}
      </div>
      <MultiText label="Said after the right answer (why it's right)" long value={r.praise} langs={langs} onChange={(v) => onChange((x) => (x.praise = v))} />
      <MultiText label="Gentle hint after another pick (never say 'wrong')" long value={r.hint} langs={langs} onChange={(v) => onChange((x) => (x.hint = v))} />
      <div className="flex flex-wrap items-end gap-4">
        <Field label="Goes into the basket">
          <EmojiInput value={r.collect} onChange={(v) => onChange((x) => (x.collect = v))} />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={!!r.reveal}
            onChange={(e) => onChange((x) => (e.target.checked ? (x.reveal = { emoji: '🥄', counts: {} }) : delete x.reveal))}
          />
          Show a count after answering (e.g. spoons of sugar)
        </label>
        {r.reveal ? (
          <Field label="Count picture">
            <EmojiInput value={r.reveal.emoji} onChange={(v) => onChange((x) => (x.reveal.emoji = v))} />
          </Field>
        ) : null}
      </div>
    </Card>
  )
}

const LINE_LABELS = {
  intro: 'Opening line',
  added: 'Food placed ({food}, {group})',
  sameGroup: 'Bowl already filled ({group})',
  treat: 'Sometimes food sent back ({food})',
  allDone: 'All five bowls filled',
  partDone: 'Finished with some bowls empty',
  ready: '"My thali is ready" button',
  next: 'Next button'
}

function ThaliEditor({ pack, langs, edit }) {
  const t = pack.thali
  const set = (fn) => edit((p) => fn(p.thali))
  return (
    <div>
      <Card title="Food groups (the five bowls)">
        {t.groups.map((g, i) => (
          <div key={g.id} className="flex items-center gap-3">
            <EmojiInput value={g.emoji} onChange={(v) => set((x) => (x.groups[i].emoji = v))} />
            <div className="flex-1">
              <MultiText value={g.name} langs={langs} onChange={(v) => set((x) => (x.groups[i].name = v))} />
            </div>
          </div>
        ))}
      </Card>
      <Card
        title={`Foods on the tray (${t.foods.length})`}
        actions={
          <button
            type="button"
            className="btn text-xs"
            onClick={() => set((x) => x.foods.push({ id: newId('food'), emoji: '', group: t.groups[0].id, name: Object.fromEntries(langs.map((l) => [l.id, ''])) }))}
          >
            + Add a food
          </button>
        }
      >
        <p className="muted -mt-2 text-xs">A "sometimes food" is sent back with a hint to swap it for something healthier. Up to 16 foods fit on the tray.</p>
        {t.foods.map((f, i) => (
          <div key={f.id} className="flex items-center gap-3">
            <EmojiInput value={f.emoji} onChange={(v) => set((x) => (x.foods[i].emoji = v))} />
            <div className="flex-1">
              <MultiText value={f.name} langs={langs} onChange={(v) => set((x) => (x.foods[i].name = v))} />
            </div>
            <select className="input w-44" value={f.group ?? ''} onChange={(e) => set((x) => (x.foods[i].group = e.target.value || null))}>
              {t.groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.emoji} {g.name.en}
                </option>
              ))}
              <option value="">🍬 Sometimes food</option>
            </select>
            <button type="button" className="btn btn-danger text-xs" onClick={() => set((x) => x.foods.splice(i, 1))}>
              ✕
            </button>
          </div>
        ))}
      </Card>
      <Card title="Spoken lines">
        <Field label="Bowls needed before the child can finish">
          <input
            className="input w-24"
            type="number"
            min={1}
            max={t.groups.length}
            value={t.minGroupsToFinish}
            onChange={(e) => set((x) => (x.minGroupsToFinish = Number(e.target.value)))}
          />
        </Field>
        {Object.keys(t.lines[langs[0].id]).map((k) => (
          <MultiText
            key={k}
            label={LINE_LABELS[k] ?? k}
            langs={langs}
            value={Object.fromEntries(langs.map((l) => [l.id, t.lines[l.id]?.[k]]))}
            onChange={(v) =>
              set((x) => {
                for (const l of langs) x.lines[l.id][k] = v[l.id]
              })
            }
          />
        ))}
      </Card>
    </div>
  )
}

function QuizEditor({ pack, langs, edit }) {
  const q = pack.quiz
  const sources = pack.modules.filter((m) => Array.isArray(m.rounds))
  return (
    <div>
      <Card title="Quiz settings">
        <Field label="Questions per quiz">
          <input className="input w-24" type="number" min={1} max={15} value={q.length} onChange={(e) => edit((p) => (p.quiz.length = Number(e.target.value)))} />
        </Field>
        <div className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Also draw questions from</span>
          {sources.map((m) => (
            <label key={m.id} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={q.poolFrom.includes(m.id)}
                onChange={(e) =>
                  edit((p) => {
                    p.quiz.poolFrom = e.target.checked ? [...p.quiz.poolFrom, m.id] : p.quiz.poolFrom.filter((x) => x !== m.id)
                  })
                }
              />
              {m.emoji} {m.title.en}
            </label>
          ))}
        </div>
      </Card>
      <RoundsEditor title="Quiz-only questions" rounds={q.extraRounds} langs={langs} onChange={(fn) => edit((p) => fn(p.quiz.extraRounds))} />
    </div>
  )
}

function Publish({ user, problems, dirty, onRestored }) {
  const [versions, setVersions] = useState([])
  const [note, setNote] = useState('')
  const [msg, setMsg] = useState(null)
  const refresh = () => api('/api/content/versions').then(setVersions)
  useEffect(() => {
    refresh()
  }, [])

  async function publish() {
    setMsg(null)
    try {
      const { version } = await api('/api/content/publish', { method: 'POST', body: { note } })
      setNote('')
      setMsg({ ok: true, text: `Published version ${version}. Kiosks pick it up the next time they are online, between children.` })
      refresh()
    } catch (err) {
      setMsg({ ok: false, text: err.body?.problems ? `${err.message}: ${err.body.problems.join('; ')}` : err.message })
    }
  }

  async function restore(v) {
    if (!window.confirm(`Replace the current draft with version ${v}? Unsaved edits are lost. Publish afterwards to send it to kiosks.`)) return
    await api(`/api/content/versions/${v}/restore`, { method: 'POST' })
    onRestored()
    setMsg({ ok: true, text: `Version ${v} copied into the draft. Check it, then publish.` })
  }

  return (
    <div>
      <Card title="Publish to kiosks">
        {problems.length ? (
          <div className="rounded-lg p-3 text-sm" style={{ background: 'var(--surface-0)' }}>
            <div className="font-semibold" style={{ color: 'var(--critical)' }}>
              Fix these before publishing:
            </div>
            <ul className="mt-1 list-disc pl-5">
              {problems.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-sm" style={{ color: 'var(--good)' }}>
            ✓ The draft is complete and ready to publish.
          </p>
        )}
        {dirty ? <p className="text-sm font-semibold" style={{ color: 'var(--series-2)' }}>Save the draft first: unsaved edits are not published.</p> : null}
        <Field label="What changed (for the history)">
          <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Nutrition team's reviewed Hindi text" />
        </Field>
        <button type="button" className="btn btn-primary self-start" disabled={!!problems.length || dirty || !canEdit(user)} onClick={publish}>
          Publish new version
        </button>
        {msg ? <p className="text-sm" style={{ color: msg.ok ? 'var(--good)' : 'var(--critical)' }}>{msg.text}</p> : null}
      </Card>
      <Card title="History">
        <table className="data">
          <thead>
            <tr>
              <th>Version</th>
              <th>Note</th>
              <th>Published</th>
              <th className="num">Kiosks on it</th>
              {isAdmin(user) ? <th /> : null}
            </tr>
          </thead>
          <tbody>
            {versions.map((v) => (
              <tr key={v.version}>
                <td>v{v.version}</td>
                <td>{v.note}</td>
                <td>
                  {when(v.published_at)}
                  <div className="muted text-xs">{v.published_by}</div>
                </td>
                <td className="num">{v.kiosks_on_it}</td>
                {isAdmin(user) ? (
                  <td className="text-right">
                    <button type="button" className="btn text-xs" onClick={() => restore(v.version)}>
                      Restore to draft
                    </button>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
        {!versions.length ? <p className="muted text-sm">Nothing published yet: kiosks use their built-in content.</p> : null}
      </Card>
    </div>
  )
}
