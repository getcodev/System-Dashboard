import {
  type PlatformStorageConfigItem,
  type SavePlatformStorageDto,
} from '@/contracts/admin-dto'
import { useGetfaAdminStore } from '@/mocks/getfa-admin-store'
import { ADMIN_API_MODE, requestAdminHttp, simulateLatency } from './client'

export const storageAdminService = {
  async getConfig(): Promise<PlatformStorageConfigItem | null> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<PlatformStorageConfigItem | null>(
        '/system/platform-storage'
      )
    }
    return useGetfaAdminStore.getState().getGlobalStorage()
  },

  async upsert(
    dto: SavePlatformStorageDto
  ): Promise<PlatformStorageConfigItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<PlatformStorageConfigItem>(
        '/system/platform-storage',
        { method: 'PUT', body: JSON.stringify(dto) }
      )
    }
    await simulateLatency(100)
    return useGetfaAdminStore.getState().upsertGlobalStorage(dto)
  },

  async clear(): Promise<{ cleared: true }> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<{ cleared: true }>('/system/platform-storage', {
        method: 'DELETE',
      })
    }
    await simulateLatency(90)
    return useGetfaAdminStore.getState().clearGlobalStorage()
  },

  async testConnection(): Promise<{
    ok: boolean
    latencyMs: number
    endpoint: string
    bucket: string
    writeReadVerified: boolean
  }> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp('/system/platform-storage/test', {
        method: 'POST',
      })
    }
    await simulateLatency(210)
    return useGetfaAdminStore.getState().testGlobalStorage()
  },
}
