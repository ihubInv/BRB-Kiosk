import { useEffect, useRef, useState } from 'react'

// Tracks touch inactivity. After `warnMs` it reports 'warn'; after `resetMs` it calls
// onTimeout so the next child starts fresh. Any touch returns it to 'active'.
export function useIdle({ enabled, warnMs, resetMs, onTimeout }) {
  const [state, setState] = useState('active')
  const lastTouch = useRef(Date.now())
  const timeoutRef = useRef(onTimeout)
  timeoutRef.current = onTimeout

  useEffect(() => {
    if (!enabled) {
      setState('active')
      return
    }
    lastTouch.current = Date.now()
    const touch = () => {
      lastTouch.current = Date.now()
      setState('active')
    }
    const events = ['pointerdown', 'keydown']
    events.forEach((e) => window.addEventListener(e, touch, true))
    const timer = setInterval(() => {
      const idle = Date.now() - lastTouch.current
      if (idle >= resetMs) {
        setState('active')
        timeoutRef.current()
      } else if (idle >= warnMs) {
        setState('warn')
      }
    }, 1000)
    return () => {
      events.forEach((e) => window.removeEventListener(e, touch, true))
      clearInterval(timer)
    }
  }, [enabled, warnMs, resetMs])

  return state
}
