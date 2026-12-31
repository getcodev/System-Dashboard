import { createContext, useContext, useEffect, useState } from 'react'
import { getCookie, setCookie, removeCookie } from '@/lib/cookies'

export type Theme = 'dark' | 'light' | 'system'
export type AccentPreset = 'zinc' | 'cobalt'
type ResolvedTheme = Exclude<Theme, 'system'>

const DEFAULT_THEME: Theme = 'light'
const DEFAULT_ACCENT: AccentPreset = 'zinc'
const THEME_COOKIE_NAME = 'getfa-preview-theme'
const ACCENT_COOKIE_NAME = 'getfa-preview-accent'
const THEME_COOKIE_MAX_AGE = 60 * 60 * 24 * 365
const DARK_SCHEME_QUERY = '(prefers-color-scheme: dark)'
const THEME_COLORS: Record<ResolvedTheme, string> = {
  dark: '#14151a',
  light: '#fafafa',
}

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined') return 'light'
  return window.matchMedia(DARK_SCHEME_QUERY).matches ? 'dark' : 'light'
}

type ThemeProviderProps = {
  children: React.ReactNode
  defaultTheme?: Theme
  storageKey?: string
}

type ThemeProviderState = {
  defaultTheme: Theme
  resolvedTheme: ResolvedTheme
  theme: Theme
  setTheme: (theme: Theme) => void
  accent: AccentPreset
  setAccent: (accent: AccentPreset) => void
  resetTheme: () => void
}

const initialState: ThemeProviderState = {
  defaultTheme: DEFAULT_THEME,
  resolvedTheme: 'light',
  theme: DEFAULT_THEME,
  setTheme: () => null,
  accent: DEFAULT_ACCENT,
  setAccent: () => null,
  resetTheme: () => null,
}

const ThemeContext = createContext<ThemeProviderState>(initialState)

export function ThemeProvider({
  children,
  defaultTheme = DEFAULT_THEME,
  storageKey = THEME_COOKIE_NAME,
  ...props
}: ThemeProviderProps) {
  const [theme, _setTheme] = useState<Theme>(
    () => (getCookie(storageKey) as Theme) || defaultTheme
  )
  const [accent, _setAccent] = useState<AccentPreset>(
    () => (getCookie(ACCENT_COOKIE_NAME) as AccentPreset) || DEFAULT_ACCENT
  )

  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(getSystemTheme)
  const resolvedTheme: ResolvedTheme = theme === 'system' ? systemTheme : theme

  useEffect(() => {
    const mediaQuery = window.matchMedia(DARK_SCHEME_QUERY)
    const handleChange = (event: MediaQueryListEvent) =>
      setSystemTheme(event.matches ? 'dark' : 'light')

    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  useEffect(() => {
    const root = window.document.documentElement
    root.classList.remove('light', 'dark')
    root.classList.add(resolvedTheme)

    document
      .querySelector("meta[name='theme-color']")
      ?.setAttribute(
        'content',
        THEME_COLORS[resolvedTheme] ?? THEME_COLORS.light
      )
  }, [resolvedTheme])

  useEffect(() => {
    const root = window.document.documentElement
    if (accent === 'cobalt') {
      root.setAttribute('data-accent', 'cobalt')
    } else {
      root.removeAttribute('data-accent')
    }
  }, [accent])

  const setTheme = (nextTheme: Theme) => {
    setCookie(storageKey, nextTheme, THEME_COOKIE_MAX_AGE)
    _setTheme(nextTheme)
  }

  const setAccent = (nextAccent: AccentPreset) => {
    setCookie(ACCENT_COOKIE_NAME, nextAccent, THEME_COOKIE_MAX_AGE)
    _setAccent(nextAccent)
  }

  const resetTheme = () => {
    removeCookie(storageKey)
    removeCookie(ACCENT_COOKIE_NAME)
    _setTheme(DEFAULT_THEME)
    _setAccent(DEFAULT_ACCENT)
  }

  return (
    <ThemeContext
      value={{
        defaultTheme,
        resolvedTheme,
        resetTheme,
        theme,
        setTheme,
        accent,
        setAccent,
      }}
      {...props}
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
