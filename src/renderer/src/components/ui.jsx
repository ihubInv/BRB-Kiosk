import { useEffect } from 'react'
import { speak } from '@/lib/voice'

// Speaks `text` when a screen opens, and shows a big speaker button to hear it again.
export function useSpeakOnEnter(text, lang, audio) {
  useEffect(() => {
    const t = setTimeout(() => speak(text, lang, audio), 250)
    return () => clearTimeout(t)
  }, [text, lang, audio])
}

export function SpeakerButton({ text, lang, audio }) {
  return (
    <button
      type="button"
      aria-label="Listen again"
      onClick={() => speak(text, lang, audio)}
      className="tap grid h-24 w-24 place-items-center rounded-full bg-white text-5xl shadow-lg"
    >
      🔊
    </button>
  )
}

export function HomeButton({ onClick }) {
  return (
    <button
      type="button"
      aria-label="Back to missions"
      onClick={onClick}
      className="tap grid h-24 w-24 place-items-center rounded-full bg-white text-5xl shadow-lg"
    >
      🏠
    </button>
  )
}

// Standard frame for in-session screens: home on the left, speaker on the right.
export function Screen({ onHome, speakText, lang, audio, children }) {
  return (
    <div className="flex h-full flex-col px-12 py-8">
      <div className="flex items-center justify-between">
        {onHome ? <HomeButton onClick={onHome} /> : <div className="h-24 w-24" />}
        {speakText ? <SpeakerButton text={speakText} lang={lang} audio={audio} /> : null}
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-10">{children}</div>
    </div>
  )
}

export function BigButton({ children, onClick, className = 'bg-leaf text-white' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`tap min-h-28 min-w-72 rounded-[2.5rem] px-14 text-5xl font-bold shadow-xl ${className}`}
    >
      {children}
    </button>
  )
}

export function Title({ children }) {
  return <h1 className="animate-pop text-center text-7xl leading-tight font-extrabold">{children}</h1>
}
