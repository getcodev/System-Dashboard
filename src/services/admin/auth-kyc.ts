import {
  type AdminAuthDetailResponse,
  type AdminAuthListItem,
  type AdminAuthRecord,
  type AdminAuthSummary,
  type ListAuthenticationsQuery,
  type PageResult,
} from '@/contracts/admin-dto'
import { useGetfaAdminStore } from '@/mocks/getfa-admin-store'
import {
  ADMIN_API_MODE,
  getStoredAdminToken,
  requestAdminHttp,
  simulateLatency,
} from './client'

export const authKycAdminService = {
  async getSummary(): Promise<AdminAuthSummary> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminAuthSummary>(
        '/system/authentications/summary'
      )
    }
    return useGetfaAdminStore.getState().getAuthSummary()
  },

  async list(
    query: ListAuthenticationsQuery = {}
  ): Promise<PageResult<AdminAuthListItem>> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<PageResult<AdminAuthListItem>>(
        '/system/authentications',
        { params: query as Record<string, unknown> }
      )
    }
    await simulateLatency(50)
    return useGetfaAdminStore.getState().listAuthentications(query)
  },

  async getDetail(
    id: number,
    historyPage = 1
  ): Promise<AdminAuthDetailResponse> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminAuthDetailResponse>(
        `/system/authentications/${id}`,
        { params: { historyPage } }
      )
    }
    await simulateLatency(60)
    return useGetfaAdminStore.getState().getAuthenticationDetail(id, historyPage)
  },

  async fetchDocumentBlob(id: number, docId: string): Promise<Blob> {
    if (ADMIN_API_MODE === 'http') {
      const baseUrl = (import.meta.env.VITE_ADMIN_API_BASE as string) || '/api'
      const token = getStoredAdminToken()
      const res = await fetch(
        `${baseUrl}/system/authentications/${id}/documents/${encodeURIComponent(docId)}`,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        }
      )
      return res.blob()
    }
    await simulateLatency(50)
    return useGetfaAdminStore.getState().getAuthenticationDocBlob(id, docId)
  },

  async review(
    id: number,
    dto: {
      action: 'approve' | 'reject'
      reason?: string
      expectedVersion: number
    }
  ): Promise<AdminAuthRecord> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminAuthRecord>(
        `/system/authentications/${id}/review`,
        { method: 'POST', body: JSON.stringify(dto) }
      )
    }
    await simulateLatency(110)
    return useGetfaAdminStore.getState().reviewAuthentication(id, dto)
  },

  async returnForResubmit(
    id: number,
    dto: { reason: string; expectedVersion: number }
  ): Promise<AdminAuthRecord> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminAuthRecord>(
        `/system/authentications/${id}/return`,
        { method: 'POST', body: JSON.stringify(dto) }
      )
    }
    await simulateLatency(110)
    return useGetfaAdminStore.getState().returnAuthentication(id, dto)
  },
}
