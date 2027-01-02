import { useEffect, useState } from 'react'
import { useUiPrefsStore } from '@/stores/ui-prefs-store'

export function useCountTo(
  target: number,
  options?: { decimals?: number; duration?: number; prefix?: string }
): string {
  const decimals = options?.decimals ?? 0
  const duration = options?.duration ?? 420
  const prefix = options?.prefix ?? ''
  const transition = useUiPrefsStore((s) => s.transition)

  const formatVal = (v: number) =>
    prefix +
    (decimals > 0
      ? v.toFixed(decimals)
      : Math.round(v).toLocaleString('zh-CN'))

  const [display, setDisplay] = useState(() => formatVal(target))

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (!transition || reduced || duration <= 0) {
      setDisplay(formatVal(target))
      return
    }

    let rafId = 0
    const t0 = performance.now()

    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / duration)
      const eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p)
      setDisplay(formatVal(target * eased))
      if (p < 1) {
        rafId = requestAnimationFrame(step)
      }
    }

    rafId = requestAnimationFrame(step)
    return () => cancelAnimationFrame(rafId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, decimals, duration, prefix, transition])

  return display
}
