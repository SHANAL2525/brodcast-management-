import { useEffect, useState } from 'react'

export function useCurrentInstant() {
  const [now, setNow] = useState(() => new Date().toISOString())
  useEffect(() => {
    const update = () => setNow(new Date().toISOString())
    const timer = window.setInterval(update, 60_000)
    window.addEventListener('focus', update)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', update)
    }
  }, [])
  return now
}
