import { create } from 'zustand'

export type SystemBannerKind = 'info' | 'success' | 'warning' | 'danger'

export interface ActiveSystemBanner {
  id?: string
  kind: SystemBannerKind
  text: string
  actionText?: string
  actionUrl?: string
  onAction?: () => void
}

interface SystemBannerStore {
  banner: ActiveSystemBanner | null
  showBanner: (banner: ActiveSystemBanner) => void
  dismissBanner: () => void
}

export const useSystemBannerStore = create<SystemBannerStore>((set) => ({
  banner: null,
  showBanner: (banner) => set({ banner }),
  dismissBanner: () => set({ banner: null }),
}))
