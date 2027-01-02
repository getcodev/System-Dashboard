import {
  type PageParams,
  type PageResult,
  type PlatformBillingSettingItem,
  type PlatformCredentialItem,
  type PlatformModelCallLogItem,
  type PlatformModelChannelItem,
  type PlatformModelPoolItem,
  type PlatformProviderItem,
  type PlatformWorkDetailResp,
} from '@/contracts/admin-dto'
import { useGetfaAdminStore } from '@/mocks/getfa-admin-store'
import { ADMIN_API_MODE, requestAdminHttp, simulateLatency } from './client'

export const aiModelsAdminService = {
  async getBilling(): Promise<PlatformBillingSettingItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<PlatformBillingSettingItem>(
        '/system/platform-models/billing'
      )
    }
    return useGetfaAdminStore.getState().getModelBilling()
  },

  async updateBilling(
    dto: Omit<PlatformBillingSettingItem, 'updatedAt'>
  ): Promise<PlatformBillingSettingItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<PlatformBillingSettingItem>(
        '/system/platform-models/billing',
        { method: 'PUT', body: JSON.stringify(dto) }
      )
    }
    await simulateLatency(90)
    return useGetfaAdminStore.getState().updateModelBilling(dto)
  },

  async listChannels(): Promise<PlatformModelChannelItem[]> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<PlatformModelChannelItem[]>(
        '/system/platform-models'
      )
    }
    return useGetfaAdminStore.getState().listModelChannels()
  },

  async saveChannel(
    dto: Partial<PlatformModelChannelItem> & {
      name: string
      provider: string
      modelCode: string
      apiKey?: string
    },
    id?: string
  ): Promise<PlatformModelChannelItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<PlatformModelChannelItem>(
        id ? `/system/platform-models/${id}` : '/system/platform-models',
        {
          method: id ? 'PUT' : 'POST',
          body: JSON.stringify(dto),
        }
      )
    }
    await simulateLatency(90)
    return useGetfaAdminStore.getState().saveModelChannel(dto, id)
  },

  async deleteChannel(id: string): Promise<{ deleted: true }> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<{ deleted: true }>(
        `/system/platform-models/${id}`,
        { method: 'DELETE' }
      )
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().deleteModelChannel(id)
  },

  async testChannel(
    id: string
  ): Promise<{ ok: boolean; latencyMs: number; sampleReply: string }> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp(`/system/platform-models/${id}/test-connection`, {
        method: 'POST',
      })
    }
    await simulateLatency(210)
    return useGetfaAdminStore.getState().testModelChannel(id)
  },

  async clearChannelCooldown(id: string): Promise<PlatformModelChannelItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<PlatformModelChannelItem>(
        `/system/platform-models/${id}/clear-cooldown`,
        { method: 'POST' }
      )
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().clearChannelCooldown(id)
  },

  async getWorkDetail(id: string): Promise<PlatformWorkDetailResp> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<PlatformWorkDetailResp>(
        `/system/platform-models/${id}/work-detail`
      )
    }
    await simulateLatency(60)
    return useGetfaAdminStore.getState().getChannelWorkDetail(id)
  },

  async listPools(): Promise<PlatformModelPoolItem[]> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<PlatformModelPoolItem[]>(
        '/system/platform-models/pools'
      )
    }
    return useGetfaAdminStore.getState().listModelPools()
  },

  async savePool(
    dto: Partial<PlatformModelPoolItem> & { code: string; name: string },
    id?: number
  ): Promise<PlatformModelPoolItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<PlatformModelPoolItem>(
        id
          ? `/system/platform-models/pools/${id}`
          : '/system/platform-models/pools',
        { method: id ? 'PUT' : 'POST', body: JSON.stringify(dto) }
      )
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().saveModelPool(dto, id)
  },

  async deletePool(id: number): Promise<{ deleted: true }> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<{ deleted: true }>(
        `/system/platform-models/pools/${id}`,
        { method: 'DELETE' }
      )
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().deleteModelPool(id)
  },

  async listCredentials(): Promise<PlatformCredentialItem[]> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<PlatformCredentialItem[]>(
        '/system/platform-models/credentials'
      )
    }
    return useGetfaAdminStore.getState().listModelCredentials()
  },

  async saveCredential(
    dto: Partial<PlatformCredentialItem> & {
      name: string
      providerCode: string
      apiKey?: string
    },
    id?: string
  ): Promise<PlatformCredentialItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<PlatformCredentialItem>(
        id
          ? `/system/platform-models/credentials/${id}`
          : '/system/platform-models/credentials',
        { method: id ? 'PUT' : 'POST', body: JSON.stringify(dto) }
      )
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().saveModelCredential(dto, id)
  },

  async deleteCredential(id: string): Promise<{ deleted: true }> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<{ deleted: true }>(
        `/system/platform-models/credentials/${id}`,
        { method: 'DELETE' }
      )
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().deleteModelCredential(id)
  },

  async clearCredentialCooldown(id: string): Promise<PlatformCredentialItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<PlatformCredentialItem>(
        `/system/platform-models/credentials/${id}/clear-cooldown`,
        { method: 'POST' }
      )
    }
    await simulateLatency(70)
    return useGetfaAdminStore.getState().clearCredentialCooldown(id)
  },

  async listProviders(): Promise<PlatformProviderItem[]> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<PlatformProviderItem[]>(
        '/system/platform-models/providers'
      )
    }
    return useGetfaAdminStore.getState().listModelProviders()
  },

  async saveProvider(
    dto: Partial<PlatformProviderItem> & { code: string; name: string },
    id?: string
  ): Promise<PlatformProviderItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<PlatformProviderItem>(
        id
          ? `/system/platform-models/providers/${id}`
          : '/system/platform-models/providers',
        { method: id ? 'PUT' : 'POST', body: JSON.stringify(dto) }
      )
    }
    await simulateLatency(70)
    return useGetfaAdminStore.getState().saveModelProvider(dto, id)
  },

  async deleteProvider(id: string): Promise<{ deleted: true }> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<{ deleted: true }>(
        `/system/platform-models/providers/${id}`,
        { method: 'DELETE' }
      )
    }
    await simulateLatency(70)
    return useGetfaAdminStore.getState().deleteModelProvider(id)
  },

  async listCallLogs(
    query?: PageParams & {
      keyword?: string
      providerScope?: string
      status?: string
      bizScene?: string
    }
  ): Promise<PageResult<PlatformModelCallLogItem>> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<PageResult<PlatformModelCallLogItem>>(
        '/system/platform-models/logs',
        { params: query as Record<string, unknown> }
      )
    }
    return useGetfaAdminStore.getState().listModelCallLogs(query)
  },
}
