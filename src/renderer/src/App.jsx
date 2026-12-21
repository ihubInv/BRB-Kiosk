import { useCallback, useEffect, useRef, useState } from 'react'
import { getModule } from '@/content/modules'
import { STRINGS } from '@/content/strings'
import { kiosk } from '@/lib/kiosk'
import { stopVoice } from '@/lib/voice'
import { useIdle } from '@/lib/useIdle'
import {
  Challenge,
  ChooseLanguage,
  Conclude,
  Feedback,
  Goodbye,
  Mission,
  ModuleMenu,
  Welcome
} from '@/screens/screens'
import ThaliGame from '@/screens/ThaliGame'

// After this much inactivity a "still there?" prompt shows; after RESET_MS the session
// ends and the kiosk returns to Welcome for the next child.
const WARN_MS = 45_000
const RESET_MS = 60_000
const GOODBYE_MS = 4_000

const FRESH = {
  step: 'welcome',
  lang: 'hi',
  sessionId: null,
  moduleId: null,
  choice: null,
  stars: 0,
  completed: []
}

export default function App() {
  const [s, setS] = useState(FRESH)
  const sessionRef = useRef(null)
  sessionRef.current = s

  const log = useCallback((type, extra = {}) => {
    const { sessionId } = sessionRef.current
    if (sessionId) kiosk.logEvent({ sessionId, type, ...extra })
  }, [])

  // Record each screen a child reaches, for completion and drop-off analysis.
  useEffect(() => {
    if (s.sessionId) log('screen', { data: { step: s.step }, module: s.moduleId })
  }, [s.step, s.sessionId, s.moduleId, log])

  const endSession = useCallback((reason) => {
    const { sessionId, completed } = sessionRef.current
    if (sessionId) {
      kiosk.endSession({ sessionId, completed: completed.length > 0, reason })
    }
  }, [])

  const resetToWelcome = useCallback(() => {
    stopVoice()
    setS(FRESH)
  }, [])

  const idle = useIdle({
    enabled: s.step !== 'welcome' && s.step !== 'goodbye',
    warnMs: WARN_MS,
    resetMs: RESET_MS,
    onTimeout: () => {
      endSession('idle')
      resetToWelcome()
    }
  })

  // The goodbye screen returns to Welcome on its own.
  useEffect(() => {
    if (s.step !== 'goodbye') return
    const t = setTimeout(resetToWelcome, GOODBYE_MS)
    return () => clearTimeout(t)
  }, [s.step, resetToWelcome])

  const go = (patch) => setS((prev) => ({ ...prev, ...patch }))
  const toMenu = () => go({ step: 'menu', moduleId: null, choice: null })
  const mod = s.moduleId ? getModule(s.moduleId) : null

  let screen
  switch (s.step) {
    case 'welcome':
      screen = <Welcome onStart={() => go({ step: 'language' })} />
      break
    case 'language':
      screen = (
        <ChooseLanguage
          onChoose={async (lang) => {
            const sessionId = await kiosk.startSession(lang)
            go({ lang, sessionId, step: 'menu' })
          }}
        />
      )
      break
    case 'menu':
      screen = (
        <ModuleMenu
          lang={s.lang}
          stars={s.stars}
          completed={s.completed}
          onHome={() => go({ step: 'language' })}
          onPick={(moduleId) => {
            const step = getModule(moduleId).game === 'thali' ? 'thali' : 'mission'
            go({ moduleId, step, choice: null })
            log('module_start', { module: moduleId })
          }}
        />
      )
      break
    case 'thali':
      screen = (
        <ThaliGame
          lang={s.lang}
          onHome={toMenu}
          onLog={(type, data) => log(type, { module: mod.id, data })}
          onFinish={(summary) => {
            log('module_complete', { module: mod.id, data: summary })
            log('challenge_shown', { module: mod.id })
            go({
              step: 'challenge',
              completed: s.completed.includes(mod.id) ? s.completed : [...s.completed, mod.id]
            })
          }}
        />
      )
      break
    case 'mission':
      screen = (
        <Mission
          lang={s.lang}
          module={mod}
          onHome={toMenu}
          onChoose={(option) => {
            log('answer', { module: mod.id, data: { option: option.id, healthy: !!option.healthy } })
            go({ choice: option, step: 'feedback' })
          }}
        />
      )
      break
    case 'feedback':
      screen = (
        <Feedback
          lang={s.lang}
          module={mod}
          choice={s.choice}
          onHome={toMenu}
          onRetry={() => {
            log('retry', { module: mod.id })
            go({ step: 'mission', choice: null })
          }}
          onNext={() => {
            log('module_complete', { module: mod.id })
            log('challenge_shown', { module: mod.id })
            go({
              step: 'challenge',
              completed: s.completed.includes(mod.id) ? s.completed : [...s.completed, mod.id]
            })
          }}
        />
      )
      break
    case 'challenge':
      screen = (
        <Challenge
          lang={s.lang}
          module={mod}
          onHome={toMenu}
          onAccept={() => {
            log('reward', { module: mod.id })
            go({ step: 'conclude', stars: s.stars + 1 })
          }}
        />
      )
      break
    case 'conclude':
      screen = (
        <Conclude
          lang={s.lang}
          stars={s.stars}
          onPlayAgain={toMenu}
          onFinish={() => {
            endSession('finished')
            go({ step: 'goodbye' })
          }}
        />
      )
      break
    case 'goodbye':
      screen = <Goodbye lang={s.lang} />
      break
    default:
      screen = null
  }

  return (
    <main className="relative h-full w-full">
      {screen}
      {idle === 'warn' ? (
        <div className="absolute inset-0 grid place-items-center bg-ink/60">
          <div className="animate-pop rounded-[3rem] bg-white px-20 py-14 text-center text-6xl font-bold shadow-2xl">
            <div className="mb-6 text-9xl">👋</div>
            {STRINGS[s.lang].stillThere}
          </div>
        </div>
      ) : null}
    </main>
  )
}
