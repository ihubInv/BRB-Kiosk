// The seven steps of a session, from the proposal's session flow:
// 1 Welcome, 2 Choose language, 3 Choose & play, 4 Let's find out, 5 Feedback,
// 6 Real-world challenge, 7 Conclude.
import { LANGUAGES, STRINGS } from '@/content/strings'
import { MODULES } from '@/content/modules'
import { BigButton, Screen, Title, useSpeakOnEnter } from '@/components/ui'

// 1. Welcome: one tap anywhere starts. No login.
export function Welcome({ onStart }) {
  return (
    <button
      type="button"
      onClick={onStart}
      className="flex h-full w-full flex-col items-center justify-center gap-12 bg-cream"
    >
      <div className="animate-float text-[14rem] leading-none">🍎🥕🍌</div>
      <h1 className="text-8xl font-extrabold">
        {STRINGS.hi.welcomeTitle}
        <br />
        <span className="text-7xl text-leaf">{STRINGS.en.welcomeTitle}</span>
      </h1>
      <div className="animate-pulse-ring rounded-full bg-mango px-16 py-6 text-5xl font-bold text-ink">
        👆 {STRINGS.hi.tapToStart} · {STRINGS.en.tapToStart}
      </div>
    </button>
  )
}

// 2. Choose language. Both languages are always shown, since the child may not read yet.
export function ChooseLanguage({ onChoose }) {
  return (
    <Screen>
      <Title>
        {STRINGS.hi.chooseLanguage} · {STRINGS.en.chooseLanguage}
      </Title>
      <div className="flex gap-16">
        {LANGUAGES.map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={() => onChoose(l.id)}
            className="tap animate-pop flex h-80 w-96 flex-col items-center justify-center gap-4 rounded-[3rem] bg-white text-7xl font-extrabold shadow-xl"
          >
            <span className="text-8xl">{l.id === 'hi' ? 'अ' : 'A'}</span>
            {l.label}
          </button>
        ))}
      </div>
    </Screen>
  )
}

// 3. Choose & play: pick one of the four food missions.
export function ModuleMenu({ lang, stars, completed, onPick, onHome }) {
  const t = STRINGS[lang]
  useSpeakOnEnter(t.pickMission, lang)
  return (
    <Screen onHome={onHome} speakText={t.pickMission} lang={lang}>
      <Title>{t.pickMission}</Title>
      <div className="grid grid-cols-4 gap-10">
        {MODULES.map((m, i) => (
          <button
            key={m.id}
            type="button"
            onClick={() => onPick(m.id)}
            style={{ animationDelay: `${i * 90}ms` }}
            className={`tap animate-pop relative flex h-96 w-80 flex-col items-center justify-center gap-6 rounded-[3rem] text-white shadow-xl ${m.color}`}
          >
            <span className="text-9xl">{m.emoji}</span>
            <span className="px-4 text-center text-5xl leading-tight font-bold">{m.title[lang]}</span>
            {completed.includes(m.id) ? (
              <span className="absolute -top-5 -right-5 grid h-20 w-20 place-items-center rounded-full bg-white text-5xl shadow">
                ⭐
              </span>
            ) : null}
          </button>
        ))}
      </div>
      <div className="text-5xl font-bold">{'⭐'.repeat(stars) || ' '}</div>
    </Screen>
  )
}

// 4. Let's find out: decide by touch, at the child's own pace.
export function Mission({ lang, module, onChoose, onHome }) {
  const { mission } = module
  const prompt = mission.prompt[lang]
  useSpeakOnEnter(prompt, lang)
  return (
    <Screen onHome={onHome} speakText={prompt} lang={lang}>
      <div className="text-5xl font-bold text-leaf">{STRINGS[lang].findOut}</div>
      <Title>{prompt}</Title>
      <div className="flex gap-12">
        {mission.options.map((o, i) => (
          <button
            key={o.id}
            type="button"
            onClick={() => onChoose(o)}
            style={{ animationDelay: `${i * 120}ms` }}
            className="tap animate-pop flex h-96 w-80 flex-col items-center justify-center gap-4 rounded-[3rem] bg-white shadow-xl"
          >
            <span className="text-[10rem] leading-none">{o.emoji}</span>
            <span className="text-5xl font-bold">{o.label[lang]}</span>
          </button>
        ))}
      </div>
    </Screen>
  )
}

// 5. Feedback: gentle and encouraging. A less healthy pick gets a hint and another go.
export function Feedback({ lang, module, choice, onNext, onRetry, onHome }) {
  const t = STRINGS[lang]
  const good = Boolean(choice.healthy)
  const line = good ? module.mission.praise[lang] : module.mission.hint[lang]
  const spoken = `${good ? t.great : t.tryAgain} ${line}`
  useSpeakOnEnter(spoken, lang)
  return (
    <Screen onHome={onHome} speakText={spoken} lang={lang}>
      <div className={`text-[12rem] leading-none ${good ? 'animate-float' : 'animate-wiggle'}`}>
        {choice.emoji}
        {good ? '😄' : '🤔'}
      </div>
      <Title>{good ? t.great : t.tryAgain}</Title>
      <p className="max-w-6xl text-center text-5xl leading-snug">{line}</p>
      {good ? (
        <BigButton onClick={onNext}>{t.next} ➜</BigButton>
      ) : (
        <BigButton onClick={onRetry} className="bg-mango text-ink">
          🔁 {t.tryAgainBtn}
        </BigButton>
      )}
    </Screen>
  )
}

// 6. Real-world challenge: one small action to try offline.
export function Challenge({ lang, module, onAccept, onHome }) {
  const t = STRINGS[lang]
  const text = module.mission.challenge[lang]
  useSpeakOnEnter(`${t.challengeTitle}. ${text}`, lang)
  return (
    <Screen onHome={onHome} speakText={`${t.challengeTitle}. ${text}`} lang={lang}>
      <div className="animate-float text-[11rem] leading-none">🏡</div>
      <Title>{t.challengeTitle}</Title>
      <p className="max-w-6xl rounded-[3rem] bg-white p-12 text-center text-6xl leading-snug font-bold shadow-xl">
        {text}
      </p>
      <BigButton onClick={onAccept}>👍 {t.iWillTry}</BigButton>
    </Screen>
  )
}

// 7. Conclude: reward, then play another mission or finish.
export function Conclude({ lang, stars, onPlayAgain, onFinish }) {
  const t = STRINGS[lang]
  useSpeakOnEnter(t.youEarned, lang)
  return (
    <Screen speakText={t.youEarned} lang={lang}>
      <div className="animate-pop text-[14rem] leading-none">🌟</div>
      <Title>{t.youEarned}</Title>
      <div className="text-7xl">{'⭐'.repeat(stars)}</div>
      <div className="flex gap-12">
        <BigButton onClick={onPlayAgain}>🔁 {t.playAgain}</BigButton>
        <BigButton onClick={onFinish} className="bg-sky text-white">
          👋 {t.finish}
        </BigButton>
      </div>
    </Screen>
  )
}

export function Goodbye({ lang }) {
  const t = STRINGS[lang]
  useSpeakOnEnter(t.bye, lang)
  return (
    <div className="flex h-full flex-col items-center justify-center gap-10">
      <div className="animate-float text-[14rem] leading-none">👋</div>
      <Title>{t.bye}</Title>
    </div>
  )
}
