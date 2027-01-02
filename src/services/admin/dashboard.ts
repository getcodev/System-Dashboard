import {
  type DashboardOverviewResponse,
  type DashboardTrendRange,
} from '@/contracts/admin-dto'
import { useGetfaAdminStore } from '@/mocks/getfa-admin-store'
import { ADMIN_API_MODE, requestAdminHttp, simulateLatency } from './client'

export const dashboardAdminService = {
  async getOverview(
    trendRange: DashboardTrendRange = '7d'
  ): Promise<DashboardOverviewResponse> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<DashboardOverviewResponse>(
        '/system/dashboard/overview',
        { params: { trendRange } }
      )
    }
    await simulateLatency(60)
    return useGetfaAdminStore.getState().getDashboardOverview(trendRange)
  },
}
