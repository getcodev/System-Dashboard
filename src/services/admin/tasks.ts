import {
  type AdminPlatformAccountItem,
  type AdminSelfMediaTaskDetail,
  type AdminSelfMediaTaskItem,
  type AdminWebsiteTaskDetail,
  type AdminWebsiteTaskItem,
  type ArticleTaskSummary,
  type PageParams,
  type PageResult,
  type TaskModelPoolOption,
} from '@/contracts/admin-dto'
import { useGetfaAdminStore } from '@/mocks/getfa-admin-store'
import { ADMIN_API_MODE, requestAdminHttp, simulateLatency } from './client'

export const tasksAdminService = {
  async listModelPools(): Promise<TaskModelPoolOption[]> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<TaskModelPoolOption[]>(
        '/system/article-tasks/model-pools'
      )
    }
    return useGetfaAdminStore.getState().getTaskModelPools()
  },

  async listSelfMedia(
    query: PageParams & {
      keyword?: string
      status?: string
      platform?: string
    } = {}
  ): Promise<PageResult<AdminSelfMediaTaskItem> & { summary: ArticleTaskSummary }> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp('/system/article-tasks/self-media', {
        params: query as Record<string, unknown>,
      })
    }
    await simulateLatency(50)
    return useGetfaAdminStore.getState().listSelfMediaTasks(query)
  },

  async getSelfMediaDetail(id: number): Promise<AdminSelfMediaTaskDetail> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminSelfMediaTaskDetail>(
        `/system/article-tasks/self-media/${id}`
      )
    }
    await simulateLatency(60)
    return useGetfaAdminStore.getState().getSelfMediaTaskDetail(id)
  },

  async controlSelfMedia(
    id: number,
    action: 'pause' | 'stop'
  ): Promise<AdminSelfMediaTaskItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminSelfMediaTaskItem>(
        `/system/article-tasks/self-media/${id}/${action}`,
        { method: 'POST' }
      )
    }
    await simulateLatency(90)
    return useGetfaAdminStore.getState().controlSelfMediaTask(id, action)
  },

  async listWebsite(
    query: PageParams & {
      keyword?: string
      status?: string
      channel?: string
    } = {}
  ): Promise<PageResult<AdminWebsiteTaskItem> & { summary: ArticleTaskSummary }> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp('/system/article-tasks/website', {
        params: query as Record<string, unknown>,
      })
    }
    await simulateLatency(50)
    return useGetfaAdminStore.getState().listWebsiteTasks(query)
  },

  async getWebsiteDetail(id: number): Promise<AdminWebsiteTaskDetail> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminWebsiteTaskDetail>(
        `/system/article-tasks/website/${id}`
      )
    }
    await simulateLatency(60)
    return useGetfaAdminStore.getState().getWebsiteTaskDetail(id)
  },

  async controlWebsite(
    id: number,
    action: 'pause' | 'stop'
  ): Promise<AdminWebsiteTaskItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminWebsiteTaskItem>(
        `/system/article-tasks/website/${id}/${action}`,
        { method: 'POST' }
      )
    }
    await simulateLatency(90)
    return useGetfaAdminStore.getState().controlWebsiteTask(id, action)
  },

  async listAccounts(
    query: PageParams & {
      keyword?: string
      platform?: string
      authStatus?: string
      adminEnabled?: string
    } = {}
  ): Promise<PageResult<AdminPlatformAccountItem>> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp('/system/article-tasks/accounts', {
        params: query as Record<string, unknown>,
      })
    }
    await simulateLatency(50)
    return useGetfaAdminStore.getState().listPlatformAccounts(query)
  },

  async updateAccount(
    id: number,
    dto: { dailyLimit?: number; adminEnabled?: boolean; notes?: string }
  ): Promise<AdminPlatformAccountItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminPlatformAccountItem>(
        `/system/article-tasks/accounts/${id}`,
        { method: 'PATCH', body: JSON.stringify(dto) }
      )
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().updatePlatformAccount(id, dto)
  },
}
