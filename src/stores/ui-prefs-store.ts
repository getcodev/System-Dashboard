import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ThemeMode = 'light' | 'dark' | 'auto'
export type MenuTone = 'light' | 'dark'
export type TableDensity = 'compact' | 'default' | 'comfortable'
export type ContainerWidth = 'full' | 'boxed'
export type BoxSurface = 'border' | 'shadow'

export const PRIMARY_PRESETS = [
  '#377DFF',
  '#5D87FF',
  '#7C4DFF',
  '#0EA5E9',
  '#00B98B',
  '#F59E0B',
  '#EF4444',
] as const

export interface UiPrefsValues {
  theme: ThemeMode
  menu: MenuTone
  primary: string
  density: TableDensity
  container: ContainerWidth
  box: BoxSurface
  transition: boolean
  collapsed: boolean
}

export const DEFAULT_UI_PREFS: UiPrefsValues = {
  theme: 'light',
  menu: 'light',
  primary: '#377DFF',
  density: 'default',
  container: 'full',
  box: 'border',
  transition: true,
  collapsed: false,
}

export function withoutTransitions(fn: () => void) {
  if (typeof document === 'undefined') {
    fn()
    return
  }
  const root = document.documentElement
  root.classList.add('theme-switching')
  fn()
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      root.classList.remove('theme-switching')
    })
  })
}

export function resolveIsDark(theme: ThemeMode): boolean {
  if (theme === 'dark') return true
  if (theme === 'light') return false
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

export function applyPrefsToDom(prefs: UiPrefsValues, instant = false) {
  if (typeof document === 'undefined') return
  const run = () => {
    const root = document.documentElement
    delete root.dataset.toastTheme
    const dark = resolveIsDark(prefs.theme)
    root.dataset.theme = dark ? 'dark' : 'light'
    root.classList.toggle('dark', dark)
    root.classList.toggle('light', !dark)
    root.dataset.menu = prefs.menu
    root.dataset.density = prefs.density
    root.dataset.container = prefs.container
    root.dataset.box = prefs.box
    root.dataset.motion = prefs.transition === false ? 'off' : 'on'
    root.style.setProperty('--primary', prefs.primary)
    document
      .querySelector("meta[name='theme-color']")
      ?.setAttribute('content', dark ? '#090b10' : '#f2f4f8')
  }
  if (instant) {
    withoutTransitions(run)
  } else {
    run()
  }
}

export interface UiPrefsStore extends UiPrefsValues {
  configDrawerOpen: boolean
  setConfigDrawerOpen: (open: boolean) => void
  setTheme: (theme: ThemeMode) => void
  toggleTheme: () => void
  setMenu: (menu: MenuTone) => void
  setPrimary: (primary: string) => void
  setDensity: (density: TableDensity) => void
  setContainer: (container: ContainerWidth) => void
  setBox: (box: BoxSurface) => void
  setTransition: (transition: boolean) => void
  setCollapsed: (collapsed: boolean) => void
  resetPrefs: () => void
}

export const useUiPrefsStore = create<UiPrefsStore>()(
  persist(
    (set, get) => ({
      ...DEFAULT_UI_PREFS,
      configDrawerOpen: false,
      setConfigDrawerOpen: (configDrawerOpen) => set({ configDrawerOpen }),
      setTheme: (theme) => {
        set({ theme })
        applyPrefsToDom(get(), true)
      },
      toggleTheme: () => {
        const next: ThemeMode = resolveIsDark(get().theme) ? 'light' : 'dark'
        set({ theme: next })
        applyPrefsToDom(get(), true)
      },
      setMenu: (menu) => {
        set({ menu })
        applyPrefsToDom(get(), true)
      },
      setPrimary: (primary) => {
        set({ primary })
        applyPrefsToDom(get(), true)
      },
      setDensity: (density) => {
        set({ density })
        applyPrefsToDom(get(), false)
      },
      setContainer: (container) => {
        set({ container })
        applyPrefsToDom(get(), false)
      },
      setBox: (box) => {
        set({ box })
        applyPrefsToDom(get(), false)
      },
      setTransition: (transition) => {
        set({ transition })
        applyPrefsToDom(get(), false)
      },
      setCollapsed: (collapsed) => {
        set({ collapsed })
      },
      resetPrefs: () => {
        set({ ...DEFAULT_UI_PREFS })
        applyPrefsToDom(get(), true)
      },
    }),
    {
      name: 'gf_admin_v2_prefs_d3',
      partialize: (state) => ({
        theme: state.theme,
        menu: state.menu,
        primary: state.primary,
        density: state.density,
        container: state.container,
        box: state.box,
        transition: state.transition,
        collapsed: state.collapsed,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          applyPrefsToDom(state, true)
        }
      },
    }
  )
)
