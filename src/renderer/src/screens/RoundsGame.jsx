// A series of picture questions, used by Know Your Food, Smart Snacking and the Quiz.
// One tap answers. A less healthy or mistaken pick fades out with a gentle hint and the
// child tries again, so every round ends on the right answer (practice, never failure).
import { useEffect, useMemo, useRef, useState } from 'react'
import { roundsFor } from '@/content/modules'
import { STRINGS } from '@/content/strings'
import { BigButton, HomeButton, SpeakerButton } from '@/components/ui'
import { speak } from '@/lib/voice'

export default function RoundsGame({ lang, module, onFinish, onHome, onLog }) {
  const rounds = useMemo(() => roundsFor(module), [module])
  const t = STRINGS[lang]
  const [index, setIndex] = useState(-1) // -1 = intro, rounds.length = summary
  const [faded, setFaded] = useState([]) // option ids already tried this round
  const [solved, setSolved] = useState(false)
  const [message, setMessage] = useState(module.intro[lang])
  const [wiggle, setWiggle] = useState(null)
  const [collected, setCollected] = useState([])
  const firstTry = useRef(0)

  const round = rounds[index]
  const say = (text) => {
    setMessage(text)
    speak(text, lang)
  }

  // Speak the intro, then each new question.
  useEffect(() => {
    const text = index === -1 ? module.intro[lang] : round ? round.prompt[lang] : null
    if (!text) return
    setMessage(text)
    const timer = setTimeout(() => speak(text, lang), 250)
    return () => clearTimeout(timer)
  }, [index]) // eslint-disable-line react-hooks/exhaustive-deps

  function choose(option) {
    if (solved || faded.includes(option.id)) return
    const attempt = faded.length + 1
    onLog('answer', { round: round.id, option: option.id, correct: !!option.correct, attempt })
    if (option.correct) {
      if (attempt === 1) firstTry.current += 1
      setSolved(true)
      setCollected((c) => [...c, round.collect])
      say(`${t.great} ${round.praise[lang]}`)
    } else {
      setFaded((f) => [...f, option.id])
      setWiggle(option.id)
      say(round.hint[lang])
    }
  }

  function next() {
    setFaded([])
    setSolved(false)
    setWiggle(null)
    if (index + 1 >= rounds.length) {
      setIndex(rounds.length)
      say(`${t.youGotBadge} ${module.badge.name[lang]}!`)
    } else {
      setIndex(index + 1)
    }
  }

  function finish() {
    onFinish({
      rounds: rounds.length,
      firstTry: firstTry.current,
      roundIds: rounds.map((r) => r.id)
    })
  }

  const progress = (
    <div className="flex gap-4">
      {rounds.map((r, i) => (
        <div
          key={r.id}
          className="h-8 w-8 rounded-full border-4 border-ink/30 transition-all duration-300"
          style={{
            background: i < index || (i === index && solved) ? '#3FA34D' : i === index ? '#FFB627' : 'white'
          }}
        />
      ))}
    </div>
  )

  let body
  if (index === -1) {
    body = (
      <>
        <div className="animate-float text-[12rem] leading-none">{module.emoji}</div>
        <h1 className="animate-pop text-center text-7xl font-extrabold">{module.intro[lang]}</h1>
        <BigButton onClick={() => setIndex(0)}>▶ {t.next}</BigButton>
      </>
    )
  } else if (round) {
    body = (
      <>
        <h1 key={round.id} className="animate-pop max-w-[1500px] text-center text-7xl leading-tight font-extrabold">
          {round.prompt[lang]}
        </h1>
        <div className="flex gap-12">
          {round.options.map((o, i) => {
            const isFaded = faded.includes(o.id)
            const isAnswer = solved && o.correct
            const dim = isFaded || (solved && !o.correct)
            const count = round.reveal?.counts?.[o.id]
            return (
              <div key={`${round.id}-${o.id}`} className="flex flex-col items-center gap-4">
                <button
                  type="button"
                  onClick={() => choose(o)}
                  style={{ animationDelay: `${i * 120}ms` }}
                  className={`tap flex h-80 w-80 flex-col items-center justify-center gap-3 rounded-[3rem] bg-white shadow-xl transition-all duration-300 ${
                    wiggle === o.id ? 'animate-wiggle' : 'animate-pop'
                  }`}
                  onAnimationEnd={() => wiggle === o.id && setWiggle(null)}
                  data-option={o.id}
                >
                  <span
                    className="text-[9rem] leading-none transition-all duration-300"
                    style={{ opacity: dim ? 0.3 : 1, transform: isAnswer ? 'scale(1.15)' : 'none' }}
                  >
                    {o.emoji}
                  </span>
                  <span className="text-4xl font-bold" style={{ opacity: dim ? 0.4 : 1 }}>
                    {o.label[lang]}
                  </span>
                </button>
                {/* Reveal: e.g. how many spoons of sugar, shown once the round is solved */}
                {solved && round.reveal ? (
                  <div className="animate-pop flex min-h-16 max-w-80 flex-wrap justify-center gap-1 text-5xl">
                    {count > 0 ? round.reveal.emoji.repeat(count) : <span className="text-4xl font-bold">0 ✨</span>}
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
        <div className="h-28">{solved ? <BigButton onClick={next}>{t.next} ➜</BigButton> : null}</div>
      </>
    )
  } else {
    body = (
      <>
        <div className="animate-pop grid h-72 w-72 place-items-center rounded-full bg-mango text-[10rem] leading-none shadow-2xl">
          {module.badge.emoji}
        </div>
        <h1 className="text-center text-7xl font-extrabold">
          {t.youGotBadge} <span className="text-leaf">{module.badge.name[lang]}</span>
        </h1>
        <div className="text-6xl">
          {'⭐'.repeat(firstTry.current)}
          <span className="opacity-25">{'⭐'.repeat(rounds.length - firstTry.current)}</span>
        </div>
        <BigButton onClick={finish}>{t.next} ➜</BigButton>
      </>
    )
  }

  return (
    <div className="flex h-full flex-col px-10 py-6">
      <div className="flex items-center justify-between">
        <HomeButton onClick={onHome} />
        {index >= 0 && index < rounds.length ? progress : <div />}
        <SpeakerButton text={message} lang={lang} />
      </div>
      {index >= 0 && round ? (
        <div className="mt-3 min-h-16 text-center text-4xl leading-snug font-bold text-ink/80">
          {solved || faded.length ? (
            <span key={message} className="animate-pop inline-block">
              {message}
            </span>
          ) : null}
        </div>
      ) : null}
      <div className="flex flex-1 flex-col items-center justify-center gap-10">{body}</div>
      {/* Collection tray: what the child has gathered in this module */}
      <div className="flex h-28 items-center justify-center gap-3 rounded-[2rem] bg-white/70 px-8 text-6xl">
        <span className="mr-4">🧺</span>
        {collected.map((c, i) => (
          <span key={`${c}-${i}`} className="animate-pop">
            {c}
          </span>
        ))}
      </div>
    </div>
  )
}
