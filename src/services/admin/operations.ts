import {
  type ArticleDrilldownQuery,
  type ArticleDrilldownResponse,
  type ArticlePreviewResponse,
  type ArticleStatsOverviewResponse,
  type ModelStatsOverviewResponse,
  type ModelStatsScope,
  type ResetFailuresDto,
  type ResetFailuresResponse,
  type StatsRangeKey,
} from '@/contracts/admin-dto'
import { useGetfaAdminStore } from '@/mocks/getfa-admin-store'
import { ADMIN_API_MODE, requestAdminHttp, simulateLatency } from './client'

export const operationsAdminService = {
  async getArticleStats(
    range: StatsRangeKey = '7d'
  ): Promise<ArticleStatsOverviewResponse> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<ArticleStatsOverviewResponse>(
        '/system/operations/article-stats',
        { params: { range } }
      )
    }
    await simulateLatency(70)
    return useGetfaAdminStore.getState().getArticleStatsOverview(range)
  },

  async getArticleDrilldown(
    query: ArticleDrilldownQuery
  ): Promise<ArticleDrilldownResponse> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<ArticleDrilldownResponse>(
        '/system/operations/article-stats/drilldown',
        { params: query as Record<string, unknown> }
      )
    }
    await simulateLatency(60)
    return useGetfaAdminStore.getState().getArticleDrilldown(query)
  },

  async resetFailures(dto: ResetFailuresDto): Promise<ResetFailuresResponse> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<ResetFailuresResponse>(
        '/system/operations/article-stats/reset-failures',
        { method: 'POST', body: JSON.stringify(dto) }
      )
    }
    await simulateLatency(110)
    return useGetfaAdminStore.getState().resetArticleFailures(dto)
  },

  async getArticlePreview(
    bizType: 'website' | 'self_media',
    refUid: string
  ): Promise<ArticlePreviewResponse> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<ArticlePreviewResponse>(
        `/system/operations/article-stats/preview/${bizType}/${encodeURIComponent(refUid)}`
      )
    }
    await simulateLatency(60)
    return useGetfaAdminStore.getState().getArticlePreview(bizType, refUid)
  },

  async getModelStats(
    range: StatsRangeKey = '7d',
    scope: ModelStatsScope = 'platform'
  ): Promise<ModelStatsOverviewResponse> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<ModelStatsOverviewResponse>(
        '/system/operations/model-stats',
        { params: { range, scope } }
      )
    }
    await simulateLatency(70)
    return useGetfaAdminStore.getState().getModelStatsOverview(range, scope)
  },
}
