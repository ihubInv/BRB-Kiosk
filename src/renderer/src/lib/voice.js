import { LANGUAGES } from '@/content/strings'

// Speaks a line. Uses a recorded clip when one is given (preferred for the pilot),
// otherwise the system's text-to-speech voice, if the machine has one installed.
let currentAudio = null

export function stopVoice() {
  if (currentAudio) {
    currentAudio.pause()
    currentAudio = null
  }
  window.speechSynthesis?.cancel()
}

export function speak(text, lang, audioSrc) {
  stopVoice()
  if (audioSrc) {
    currentAudio = new Audio(audioSrc)
    currentAudio.play().catch(() => {})
    return
  }
  const synth = window.speechSynthesis
  if (!synth || !text) return
  const speechLang = LANGUAGES.find((l) => l.id === lang)?.speechLang ?? 'en-IN'
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = speechLang
  utterance.rate = 0.9
  utterance.pitch = 1.1
  const voice =
    synth.getVoices().find((v) => v.lang === speechLang) ??
    synth.getVoices().find((v) => v.lang.startsWith(speechLang.slice(0, 2)))
  if (voice) utterance.voice = voice
  synth.speak(utterance)
}
