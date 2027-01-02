import { useMemo } from 'react'
import {
  type AdminLoginDto,
  type AdminLoginResponse,
  type AdminSessionProfile,
} from '@/contracts/admin-dto'
import { useGetfaAdminStore } from '@/mocks/getfa-admin-store'
import {
  ADMIN_API_MODE,
  requestAdminHttp,
  setStoredAdminToken,
  simulateLatency,
} from './client'

export function checkAdminPermission(
  session: AdminSessionProfile,
  required?: string | string[]
): boolean {
  if (!required) return true
  if (session.isSuperAdmin || session.permissions.includes('*')) return true
  const list = Array.isArray(required) ? required : [required]
  if (list.length === 0) return true
  return list.some((code) => session.permissions.includes(code))
}

export function useAdminSession(): AdminSessionProfile {
  return useGetfaAdminStore((s) => s.currentAdmin)
}

export function useHasAdminPerm(required?: string | string[]): boolean {
  const session = useAdminSession()
  return useMemo(
    () => checkAdminPermission(session, required),
    [session, required]
  )
}

export function useAdminLiveBadges() {
  const session = useGetfaAdminStore((s) => s.currentAdmin)
  const pendingAuthCount = useGetfaAdminStore(
    (s) => s.authRecords.filter((r) => r.status === 'pending').length
  )
  const coolingChannelCount = useGetfaAdminStore(
    (s) => s.modelChannels.filter((c) => Boolean(c.cooldownUntil)).length
  )
  const highQuotaCredCount = useGetfaAdminStore(
    (s) =>
      s.modelCredentials.filter(
        (c) => c.dailyQuota > 0 && c.usedToday / c.dailyQuota >= 0.8
      ).length
  )
  const topCredUsagePct = useGetfaAdminStore((s) => {
    const maxPct = s.modelCredentials.reduce((mx, c) => {
      const pct = c.dailyQuota > 0 ? Math.round((c.usedToday / c.dailyQuota) * 100) : 0
      return Math.max(mx, pct)
    }, 0)
    return maxPct
  })
  const recentFailures = useGetfaAdminStore(
    (s) => s.drilldownItems.filter((d) => d.status.includes('failed')).length
  )

  const canViewAuth = checkAdminPermission(session, 'system:authentication:list')

  return {
    pendingAuthCount: canViewAuth ? pendingAuthCount : 0,
    rawPendingAuthCount: pendingAuthCount,
    canViewAuth,
    modelAlertCount: coolingChannelCount + highQuotaCredCount,
    topCredUsagePct,
    recentFailures,
  }
}

export const authAdminService = {
  async login(dto: AdminLoginDto): Promise<AdminLoginResponse> {
    if (ADMIN_API_MODE === 'http') {
      const res = await requestAdminHttp<AdminLoginResponse>(
        '/auth/admin/login',
        { method: 'POST', body: JSON.stringify(dto) }
      )
      setStoredAdminToken(res.accessToken)
      return res
    }
    await simulateLatency(140)
    const res = useGetfaAdminStore.getState().login(dto)
    setStoredAdminToken(res.accessToken)
    return res
  },

  switchDemoAdmin(username: string): AdminSessionProfile {
    return useGetfaAdminStore.getState().switchDemoAdmin(username)
  },

  logout(): void {
    setStoredAdminToken(null)
    useGetfaAdminStore.getState().logout()
  },

  resetSimulationData(): void {
    useGetfaAdminStore.getState().resetAllData()
  },
}
