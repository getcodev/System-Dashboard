import {
  type AdminHotTopicCrawlLog,
  type AdminHotTopicSettings,
  type AdminHotTopicSource,
  type AdminHotTopicTestResult,
  type AdminPluginCategory,
  type AdminPluginItem,
  type AdminPluginSubscriptionItem,
  type PageParams,
  type PageResult,
} from '@/contracts/admin-dto'
import { useGetfaAdminStore } from '@/mocks/getfa-admin-store'
import { ADMIN_API_MODE, requestAdminHttp, simulateLatency } from './client'

export const pluginsAdminService = {
  async list(query?: {
    keyword?: string
    itemType?: string
    categoryCode?: string
    status?: string
  }): Promise<AdminPluginItem[]> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminPluginItem[]>('/system/plugins', {
        params: query as Record<string, unknown>,
      })
    }
    return useGetfaAdminStore.getState().listPlugins(query)
  },

  async create(
    dto: Partial<AdminPluginItem> & { code: string; name: string }
  ): Promise<AdminPluginItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminPluginItem>('/system/plugins', {
        method: 'POST',
        body: JSON.stringify(dto),
      })
    }
    await simulateLatency(90)
    return useGetfaAdminStore.getState().savePlugin(dto, true)
  },

  async update(
    code: string,
    dto: Partial<AdminPluginItem> & { name: string }
  ): Promise<AdminPluginItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminPluginItem>(
        `/system/plugins/${encodeURIComponent(code)}`,
        { method: 'PUT', body: JSON.stringify(dto) }
      )
    }
    await simulateLatency(90)
    return useGetfaAdminStore.getState().savePlugin({ ...dto, code }, false)
  },

  async remove(code: string): Promise<{ deleted: true }> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<{ deleted: true }>(
        `/system/plugins/${encodeURIComponent(code)}`,
        { method: 'DELETE' }
      )
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().deletePlugin(code)
  },

  async listCategories(): Promise<AdminPluginCategory[]> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminPluginCategory[]>(
        '/system/plugins/categories'
      )
    }
    return useGetfaAdminStore.getState().listPluginCategories()
  },

  async saveCategory(dto: {
    id?: number
    code: string
    name: string
    icon?: string | null
    sort?: number
    enabled?: boolean
  }): Promise<AdminPluginCategory> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminPluginCategory>(
        dto.id
          ? `/system/plugins/categories/${dto.id}`
          : '/system/plugins/categories',
        {
          method: dto.id ? 'PUT' : 'POST',
          body: JSON.stringify(dto),
        }
      )
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().savePluginCategory(dto)
  },

  async deleteCategory(id: number): Promise<{ deleted: true }> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<{ deleted: true }>(
        `/system/plugins/categories/${id}`,
        { method: 'DELETE' }
      )
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().deletePluginCategory(id)
  },

  async listSubscriptions(
    query?: PageParams & {
      keyword?: string
      pluginCode?: string
      status?: string
    }
  ): Promise<PageResult<AdminPluginSubscriptionItem>> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<PageResult<AdminPluginSubscriptionItem>>(
        '/system/plugins/subscriptions',
        { params: query as Record<string, unknown> }
      )
    }
    return useGetfaAdminStore.getState().listPluginSubscriptions(query)
  },

  async grantSubscription(dto: {
    userId: number
    pluginCode: string
    durationDays?: number | null
    skuCode?: string | null
  }): Promise<AdminPluginSubscriptionItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminPluginSubscriptionItem>(
        '/system/plugins/subscriptions/grant',
        { method: 'POST', body: JSON.stringify(dto) }
      )
    }
    await simulateLatency(90)
    return useGetfaAdminStore.getState().grantPluginSubscription(dto)
  },

  async revokeSubscription(
    userId: number,
    pluginCode: string
  ): Promise<{ revoked: true }> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<{ revoked: true }>(
        '/system/plugins/subscriptions/revoke',
        { method: 'POST', body: JSON.stringify({ userId, pluginCode }) }
      )
    }
    await simulateLatency(90)
    return useGetfaAdminStore.getState().revokePluginSubscription(userId, pluginCode)
  },

  async getHotTopicWorkspace(): Promise<{
    sources: AdminHotTopicSource[]
    settings: AdminHotTopicSettings
    recentLogs: AdminHotTopicCrawlLog[]
  }> {
    if (ADMIN_API_MODE === 'http') {
      const [sources, settings] = await Promise.all([
        requestAdminHttp<AdminHotTopicSource[]>('/system/hot-topics/sources'),
        requestAdminHttp<AdminHotTopicSettings>('/system/hot-topics/settings'),
      ])
      return { sources, settings, recentLogs: [] }
    }
    return useGetfaAdminStore.getState().getHotTopicWorkspace()
  },

  async updateHotTopicSource(
    source: string,
    dto: Partial<AdminHotTopicSource>
  ): Promise<AdminHotTopicSource> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminHotTopicSource>(
        `/system/hot-topics/sources/${encodeURIComponent(source)}`,
        { method: 'PUT', body: JSON.stringify(dto) }
      )
    }
    await simulateLatency(70)
    return useGetfaAdminStore.getState().updateHotTopicSource(source, dto)
  },

  async createCustomHotTopicSource(dto: {
    source: string
    name: string
    customUrl: string
    sort?: number
    parserConfig?: AdminHotTopicSource['parserConfig']
  }): Promise<AdminHotTopicSource> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminHotTopicSource>(
        '/system/hot-topics/sources',
        { method: 'POST', body: JSON.stringify(dto) }
      )
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().createCustomHotTopicSource(dto)
  },

  async deleteCustomHotTopicSource(source: string): Promise<{ deleted: true }> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<{ deleted: true }>(
        `/system/hot-topics/sources/${encodeURIComponent(source)}`,
        { method: 'DELETE' }
      )
    }
    await simulateLatency(70)
    return useGetfaAdminStore.getState().deleteCustomHotTopicSource(source)
  },

  async testHotTopicSource(source: string): Promise<AdminHotTopicTestResult> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminHotTopicTestResult>(
        `/system/hot-topics/sources/${encodeURIComponent(source)}/test`,
        { method: 'POST' }
      )
    }
    await simulateLatency(180)
    return useGetfaAdminStore.getState().testHotTopicSource(source)
  },

  async crawlAllHotTopics(): Promise<{
    crawledSources: number
    totalItems: number
    blockedItems: number
  }> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp('/system/hot-topics/crawl', { method: 'POST' })
    }
    await simulateLatency(220)
    return useGetfaAdminStore.getState().crawlAllHotTopics()
  },

  async saveHotTopicSettings(
    dto: Partial<AdminHotTopicSettings>
  ): Promise<AdminHotTopicSettings> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminHotTopicSettings>(
        '/system/hot-topics/settings',
        { method: 'PUT', body: JSON.stringify(dto) }
      )
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().saveHotTopicSettings(dto)
  },
}
