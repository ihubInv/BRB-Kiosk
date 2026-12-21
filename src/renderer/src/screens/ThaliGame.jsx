// Build My Thali: the child fills the five bowls of a thali with local foods.
// Behaviour target: food-group diversity on the plate, and swapping "sometimes foods"
// for healthier ones. Works by tap (easiest for 3-year-olds) or by drag.
import { useEffect, useRef, useState } from 'react'
import { FOODS, GROUPS, MIN_GROUPS_TO_FINISH, line } from '@/content/thali'
import { BigButton, HomeButton, SpeakerButton } from '@/components/ui'
import { speak } from '@/lib/voice'

const TAP_SLOP = 14 // px a finger may wander and still count as a tap
const HINT_MS = 3500

const groupOf = (id) => GROUPS.find((g) => g.id === id)
const foodOf = (id) => FOODS.find((f) => f.id === id)

export default function ThaliGame({ lang, onFinish, onHome, onLog }) {
  const [plate, setPlate] = useState({}) // groupId -> foodId
  const [message, setMessage] = useState(() => line(lang, 'intro'))
  const [drag, setDrag] = useState(null) // { food, x, y, sx, sy, moved }
  const [bounce, setBounce] = useState(null) // foodId that was sent back
  const [hintGroups, setHintGroups] = useState([]) // groups to glow after a treat
  const [justFilled, setJustFilled] = useState(null)
  const [phase, setPhase] = useState('build') // build | celebrate
  const stats = useRef({ treats: 0, sameGroup: 0, removed: 0 })
  const plateRef = useRef(null)

  const say = (text) => {
    setMessage(text)
    speak(text, lang)
  }

  useEffect(() => {
    const t = setTimeout(() => speak(line(lang, 'intro'), lang), 250)
    return () => clearTimeout(t)
  }, [lang])

  useEffect(() => {
    if (!hintGroups.length) return
    const t = setTimeout(() => setHintGroups([]), HINT_MS)
    return () => clearTimeout(t)
  }, [hintGroups])

  const filled = Object.keys(plate).length
  const missing = GROUPS.filter((g) => !plate[g.id]).map((g) => g.id)
  const onPlate = new Set(Object.values(plate))

  function sendBack(food) {
    setBounce(null)
    requestAnimationFrame(() => setBounce(food.id))
  }

  function tryPlace(food) {
    if (onPlate.has(food.id) || phase !== 'build') return
    const foodName = food.name[lang]
    if (!food.group) {
      stats.current.treats += 1
      onLog('answer', { food: food.id, accepted: false, reason: 'treat' })
      sendBack(food)
      setHintGroups(missing)
      say(line(lang, 'treat', { food: foodName }))
      return
    }
    const group = groupOf(food.group)
    if (plate[food.group]) {
      stats.current.sameGroup += 1
      onLog('answer', { food: food.id, accepted: false, reason: 'same_group' })
      sendBack(food)
      setHintGroups(missing)
      say(line(lang, 'sameGroup', { group: group.name[lang] }))
      return
    }
    onLog('answer', { food: food.id, group: food.group, accepted: true })
    const next = { ...plate, [food.group]: food.id }
    setPlate(next)
    setJustFilled(food.group)
    setHintGroups([])
    if (Object.keys(next).length === GROUPS.length) {
      say(line(lang, 'added', { food: foodName, group: group.name[lang] }))
      setTimeout(() => celebrate(next), 1800)
    } else {
      say(line(lang, 'added', { food: foodName, group: group.name[lang] }))
    }
  }

  // Tapping a filled bowl takes the food off again, so a child can change their mind.
  function removeFromBowl(groupId) {
    if (phase !== 'build' || !plate[groupId]) return
    stats.current.removed += 1
    const next = { ...plate }
    delete next[groupId]
    setPlate(next)
  }

  function celebrate(finalPlate = plate) {
    setPhase('celebrate')
    const all = Object.keys(finalPlate).length === GROUPS.length
    say(line(lang, all ? 'allDone' : 'partDone'))
  }

  function finish() {
    onFinish({
      groups: Object.keys(plate).length,
      foods: Object.values(plate),
      treatsTried: stats.current.treats,
      sameGroupTries: stats.current.sameGroup,
      removed: stats.current.removed
    })
  }

  // --- Drag and tap handling (pointer events cover touch, mouse and pen) ---
  function onPointerDown(e, food) {
    if (onPlate.has(food.id) || phase !== 'build') return
    e.currentTarget.setPointerCapture(e.pointerId)
    setDrag({ food, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false })
  }

  function onPointerMove(e) {
    if (!drag) return
    const moved = drag.moved || Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > TAP_SLOP
    setDrag({ ...drag, x: e.clientX, y: e.clientY, moved })
  }

  function onPointerUp(e) {
    if (!drag) return
    const { food, moved } = drag
    setDrag(null)
    if (!moved) return tryPlace(food)
    if (overPlate(e.clientX, e.clientY)) tryPlace(food)
  }

  function overPlate(x, y) {
    const r = plateRef.current?.getBoundingClientRect()
    if (!r) return false
    const cx = r.left + r.width / 2
    const cy = r.top + r.height / 2
    return Math.hypot(x - cx, y - cy) <= r.width / 2 + 40
  }

  const hovering = drag?.moved && overPlate(drag.x, drag.y)

  return (
    <div className="relative flex h-full flex-col px-10 py-6">
      {/* Top bar: home, the five food groups, speaker */}
      <div className="flex items-center justify-between">
        <HomeButton onClick={onHome} />
        <div className="flex gap-5">
          {GROUPS.map((g) => (
            <div
              key={g.id}
              className="grid h-24 w-24 place-items-center rounded-full border-[6px] text-5xl transition-all duration-300"
              style={{
                borderColor: g.color,
                background: plate[g.id] ? g.color : 'white',
                transform: plate[g.id] ? 'scale(1.08)' : 'scale(1)',
                opacity: plate[g.id] ? 1 : 0.55
              }}
            >
              {g.emoji}
            </div>
          ))}
        </div>
        <SpeakerButton text={message} lang={lang} />
      </div>

      {/* What was last said, for children who are reading and for facilitators */}
      <div className="mt-4 min-h-24 text-center text-5xl leading-snug font-bold">
        <span key={message} className="animate-pop inline-block">
          {message}
        </span>
      </div>

      <div className="flex flex-1 items-center justify-center gap-16">
        {/* The thali */}
        <div
          ref={plateRef}
          className="relative shrink-0 rounded-full transition-transform duration-300"
          style={{
            width: 700,
            height: 700,
            background: 'radial-gradient(circle at 35% 30%, #ffffff 0%, #e6e9ee 45%, #b8bec8 100%)',
            boxShadow: hovering
              ? '0 0 0 18px rgb(255 182 39 / 0.6), 0 30px 60px rgb(0 0 0 / 0.25)'
              : '0 30px 60px rgb(0 0 0 / 0.25)',
            transform: phase === 'celebrate' ? 'scale(1.05)' : hovering ? 'scale(1.03)' : 'none'
          }}
        >
          <div className="absolute inset-8 rounded-full border-4 border-white/70" />
          {GROUPS.map((g, i) => {
            const angle = (i / GROUPS.length) * Math.PI * 2 - Math.PI / 2
            const r = 210
            const food = plate[g.id] ? foodOf(plate[g.id]) : null
            const glow = hintGroups.includes(g.id)
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => removeFromBowl(g.id)}
                className={`absolute grid h-52 w-52 place-items-center rounded-full ${glow ? 'animate-pulse-ring' : ''}`}
                style={{
                  left: 350 + Math.cos(angle) * r - 104,
                  top: 350 + Math.sin(angle) * r - 104,
                  background: food ? '#fff' : 'rgb(255 255 255 / 0.55)',
                  border: `8px ${food ? 'solid' : 'dashed'} ${g.color}`,
                  boxShadow: 'inset 0 -10px 20px rgb(0 0 0 / 0.12)'
                }}
              >
                {food ? (
                  <span
                    key={food.id}
                    className={`flex flex-col items-center ${justFilled === g.id ? 'animate-pop' : ''}`}
                  >
                    <span className="text-8xl leading-none">{food.emoji}</span>
                    <span className="text-3xl font-bold">{food.name[lang]}</span>
                  </span>
                ) : (
                  <span className="flex flex-col items-center opacity-60">
                    <span className="text-6xl leading-none grayscale">{g.emoji}</span>
                    <span className="text-2xl font-bold">{g.name[lang]}</span>
                  </span>
                )}
              </button>
            )
          })}
          {phase === 'celebrate' ? (
            <div className="animate-pop absolute inset-0 grid place-items-center text-9xl">🌟</div>
          ) : null}
        </div>

        {/* The food tray, or the celebration */}
        {phase === 'build' ? (
          <div className="flex flex-col items-center gap-8">
            <div className="grid grid-cols-4 gap-5">
              {FOODS.map((f) => {
                const used = onPlate.has(f.id)
                const isDragging = drag?.food.id === f.id && drag.moved
                const glow = f.group && hintGroups.includes(f.group) && !used
                return (
                  <button
                    key={f.id}
                    type="button"
                    onPointerDown={(e) => onPointerDown(e, f)}
                    onPointerMove={onPointerMove}
                    onPointerUp={onPointerUp}
                    onPointerCancel={() => setDrag(null)}
                    className={`tap flex h-40 w-40 touch-none flex-col items-center justify-center rounded-[2rem] bg-white shadow-lg ${
                      bounce === f.id ? 'animate-wiggle' : ''
                    } ${glow ? 'animate-pulse-ring' : ''}`}
                    style={{ opacity: used ? 0.25 : isDragging ? 0.4 : 1 }}
                  >
                    <span className="text-7xl leading-none">{f.emoji}</span>
                    <span className="text-2xl font-bold">{f.name[lang]}</span>
                  </button>
                )
              })}
            </div>
            {filled >= MIN_GROUPS_TO_FINISH ? (
              <BigButton onClick={() => celebrate()}>✅ {line(lang, 'ready')}</BigButton>
            ) : (
              <div className="h-28" />
            )}
          </div>
        ) : (
          <div className="flex w-[640px] flex-col items-center gap-10">
            <div className="animate-float text-[9rem] leading-none">🎉😄</div>
            <div className="text-8xl font-extrabold">
              {filled} / {GROUPS.length}
            </div>
            <BigButton onClick={finish}>{line(lang, 'next')} ➜</BigButton>
          </div>
        )}
      </div>

      {/* The food following the finger while dragging */}
      {drag?.moved ? (
        <div
          className="pointer-events-none fixed z-50 text-[8rem] leading-none drop-shadow-xl"
          style={{ left: drag.x, top: drag.y, transform: 'translate(-50%, -50%) scale(1.15)' }}
        >
          {drag.food.emoji}
        </div>
      ) : null}
    </div>
  )
}
