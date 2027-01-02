import { createContext, useContext, useEffect, useState } from 'react'
import {
  applyPrefsToDom,
  resolveIsDark,
  type ThemeMode,
  useUiPrefsStore,
} from '@/stores/ui-prefs-store'

export type Theme = 'dark' | 'light' | 'system' | 'auto'
export type AccentPreset = string
type ResolvedTheme = 'light' | 'dark'

const DARK_SCHEME_QUERY = '(prefers-color-scheme: dark)'

type ThemeProviderProps = {
  children: React.ReactNode
}

type ThemeProviderState = {
  defaultTheme: Theme
  resolvedTheme: ResolvedTheme
  theme: Theme
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
  accent: string
  setAccent: (accent: string) => void
  resetTheme: () => void
}

const ThemeContext = createContext<ThemeProviderState | null>(null)

export function ThemeProvider({ children }: ThemeProviderProps) {
  const storeTheme = useUiPrefsStore((s) => s.theme)
  const primary = useUiPrefsStore((s) => s.primary)
  const setStoreTheme = useUiPrefsStore((s) => s.setTheme)
  const toggleTheme = useUiPrefsStore((s) => s.toggleTheme)
  const setPrimary = useUiPrefsStore((s) => s.setPrimary)
  const resetPrefs = useUiPrefsStore((s) => s.resetPrefs)

  const [, setSystemTick] = useState(0)
  const resolvedTheme: ResolvedTheme = resolveIsDark(storeTheme)
    ? 'dark'
    : 'light'

  useEffect(() => {
    applyPrefsToDom(useUiPrefsStore.getState(), true)
    const mq = window.matchMedia(DARK_SCHEME_QUERY)
    const onChange = () => {
      setSystemTick((n) => n + 1)
      if (useUiPrefsStore.getState().theme === 'auto') {
        applyPrefsToDom(useUiPrefsStore.getState(), true)
      }
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const setTheme = (next: Theme) => {
    const normalized: ThemeMode = next === 'system' ? 'auto' : next
    setStoreTheme(normalized)
  }

  return (
    <ThemeContext
      value={{
        defaultTheme: 'light',
        resolvedTheme,
        theme: storeTheme === 'auto' ? 'system' : storeTheme,
        setTheme,
        toggleTheme,
        accent: primary,
        setAccent: setPrimary,
        resetTheme: resetPrefs,
      }}
    >
      {children}
    </ThemeContext>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = () => {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used within a ThemeProvider')
  return context
}
