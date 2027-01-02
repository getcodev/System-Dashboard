import {
  type AdjustMembershipDto,
  type AdminUserListItem,
  type AdminUserSummary,
  type CreateUserDto,
  type ImpersonateTicketResponse,
  type ListUsersQuery,
  type MembershipLogItem,
  type PageParams,
  type PageResult,
  type PlatformLimitsDetailResponse,
  type RenewMembershipDto,
  type UpdateUserDto,
} from '@/contracts/admin-dto'
import { useGetfaAdminStore } from '@/mocks/getfa-admin-store'
import { ADMIN_API_MODE, requestAdminHttp, simulateLatency } from './client'

export const usersAdminService = {
  async getSummary(): Promise<AdminUserSummary> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminUserSummary>('/system/users/summary')
    }
    return useGetfaAdminStore.getState().getUsersSummary()
  },

  async list(query: ListUsersQuery = {}): Promise<PageResult<AdminUserListItem>> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<PageResult<AdminUserListItem>>('/system/users', {
        params: query as Record<string, unknown>,
      })
    }
    await simulateLatency(50)
    return useGetfaAdminStore.getState().listUsers(query)
  },

  async create(dto: CreateUserDto): Promise<AdminUserListItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminUserListItem>('/system/users', {
        method: 'POST',
        body: JSON.stringify(dto),
      })
    }
    await simulateLatency(100)
    return useGetfaAdminStore.getState().createUser(dto)
  },

  async update(id: number, dto: UpdateUserDto): Promise<AdminUserListItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminUserListItem>(`/system/users/${id}`, {
        method: 'PUT',
        body: JSON.stringify(dto),
      })
    }
    await simulateLatency(90)
    return useGetfaAdminStore.getState().updateUser(id, dto)
  },

  async remove(id: number): Promise<{ deleted: true }> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<{ deleted: true }>(`/system/users/${id}`, {
        method: 'DELETE',
      })
    }
    await simulateLatency(90)
    return useGetfaAdminStore.getState().deleteUser(id)
  },

  async impersonate(id: number): Promise<ImpersonateTicketResponse> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<ImpersonateTicketResponse>(
        `/system/users/${id}/impersonate`,
        { method: 'POST' }
      )
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().impersonateUser(id)
  },

  async getPlatformLimits(id: number): Promise<PlatformLimitsDetailResponse> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<PlatformLimitsDetailResponse>(
        `/system/users/${id}/platform-limits`
      )
    }
    return useGetfaAdminStore.getState().getUserPlatformLimits(id)
  },

  async updatePlatformLimits(
    id: number,
    limits: Record<string, number>
  ): Promise<PlatformLimitsDetailResponse> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<PlatformLimitsDetailResponse>(
        `/system/users/${id}/platform-limits`,
        { method: 'PUT', body: JSON.stringify({ limits }) }
      )
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().updateUserPlatformLimits(id, limits)
  },

  async renewMembership(
    userId: number,
    dto: RenewMembershipDto
  ): Promise<AdminUserListItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminUserListItem>(
        `/system/users/${userId}/membership/renew`,
        { method: 'POST', body: JSON.stringify(dto) }
      )
    }
    await simulateLatency(110)
    return useGetfaAdminStore.getState().renewMembership(userId, dto)
  },

  /**
   * 修正 6 精确单字段乐观锁契约：PATCH /api/system/users/:id/membership
   * Body: { updatedAt, reason, field, [field]: value }
   */
  async adjustMembershipField(
    userId: number,
    dto: AdjustMembershipDto
  ): Promise<AdminUserListItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminUserListItem>(
        `/system/users/${userId}/membership`,
        { method: 'PATCH', body: JSON.stringify(dto) }
      )
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().adjustMembership(userId, dto)
  },

  /**
   * 多字段变更链式串行提交：自动将上一次响应返回的最新 updatedAt 传递给下一字段
   */
  async adjustMembershipBatch(
    userId: number,
    initialUpdatedAt: string,
    reason: string,
    patches: Array<Omit<AdjustMembershipDto, 'updatedAt' | 'reason'>>
  ): Promise<AdminUserListItem> {
    let cursorUpdatedAt = initialUpdatedAt
    let latestUser: AdminUserListItem | null = null
    for (const patch of patches) {
      latestUser = await this.adjustMembershipField(userId, {
        ...patch,
        updatedAt: cursorUpdatedAt,
        reason,
      })
      cursorUpdatedAt = latestUser.membership?.updatedAt || cursorUpdatedAt
    }
    if (!latestUser) {
      const res = await this.list({ page: 1, pageSize: 200 })
      return res.list.find((u) => u.id === userId)!
    }
    return latestUser
  },

  async listMembershipLogs(
    userId: number,
    params?: PageParams
  ): Promise<PageResult<MembershipLogItem>> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<PageResult<MembershipLogItem>>(
        `/system/users/${userId}/membership/logs`,
        { params: params as Record<string, unknown> }
      )
    }
    return useGetfaAdminStore.getState().listMembershipLogs(userId, params)
  },
}
