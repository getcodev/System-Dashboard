import { useEffect, useRef } from 'react'
import { useRouterState } from '@tanstack/react-router'
import LoadingBar, { type LoadingBarRef } from 'react-top-loading-bar'
import { useUiPrefsStore } from '@/stores/ui-prefs-store'

const TOP_PROGRESS_EVENT = 'gf:top-progress'

export function triggerNavigationProgress() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(TOP_PROGRESS_EVENT))
  }
}

export function NavigationProgress() {
  const ref = useRef<LoadingBarRef>(null)
  const state = useRouterState()
  const transition = useUiPrefsStore((s) => s.transition)

  useEffect(() => {
    if (!transition) return
    if (state.status === 'pending') {
      ref.current?.continuousStart()
    } else {
      ref.current?.complete()
    }
  }, [state.status, transition])

  useEffect(() => {
    const onManual = () => {
      ref.current?.continuousStart(20, 120)
      window.setTimeout(() => {
        ref.current?.complete()
      }, 320)
    }
    window.addEventListener(TOP_PROGRESS_EVENT, onManual)
    return () => window.removeEventListener(TOP_PROGRESS_EVENT, onManual)
  }, [])

  return (
    <LoadingBar
      color='var(--primary)'
      ref={ref}
      shadow={true}
      height={2}
    />
  )
}
