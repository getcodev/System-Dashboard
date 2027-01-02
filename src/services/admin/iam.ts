import {
  type AdminPermissionMenuNode,
  type AdminPermissionsDetail,
  type CmsAdapterItem,
  type CmsVendorItem,
  type OperationLogDetailItem,
  type OperationLogListItem,
  type PageParams,
  type PageResult,
  type SaveCmsAdapterDto,
  type SystemAdminItem,
  type SystemRoleItem,
} from '@/contracts/admin-dto'
import { useGetfaAdminStore } from '@/mocks/getfa-admin-store'
import { ADMIN_API_MODE, requestAdminHttp, simulateLatency } from './client'

export const cmsAdaptersAdminService = {
  async listVendors(): Promise<CmsVendorItem[]> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<CmsVendorItem[]>('/system/cms-adapters/vendors')
    }
    return useGetfaAdminStore.getState().listCmsVendors()
  },

  async updateVendorSort(cms: string, sort: number): Promise<CmsVendorItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<CmsVendorItem>(
        `/system/cms-adapters/vendors/${encodeURIComponent(cms)}`,
        { method: 'PUT', body: JSON.stringify({ sort }) }
      )
    }
    await simulateLatency(60)
    return useGetfaAdminStore.getState().updateCmsVendorSort(cms, sort)
  },

  async listAdapters(cms?: string): Promise<CmsAdapterItem[]> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<CmsAdapterItem[]>('/system/cms-adapters', {
        params: cms ? { cms } : undefined,
      })
    }
    return useGetfaAdminStore.getState().listCmsAdapters(cms)
  },

  async saveAdapter(
    dto: SaveCmsAdapterDto,
    id?: number
  ): Promise<CmsAdapterItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<CmsAdapterItem>(
        id ? `/system/cms-adapters/${id}` : '/system/cms-adapters',
        { method: id ? 'PUT' : 'POST', body: JSON.stringify(dto) }
      )
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().saveCmsAdapter(dto, id)
  },

  async setStatus(
    id: number,
    status: 'active' | 'disabled'
  ): Promise<CmsAdapterItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<CmsAdapterItem>(
        `/system/cms-adapters/${id}/status`,
        { method: 'PUT', body: JSON.stringify({ status }) }
      )
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().setCmsAdapterStatus(id, status)
  },

  async uploadPackage(
    id: number,
    fileName: string,
    fileSize: number,
    rawBlob?: Blob
  ): Promise<CmsAdapterItem> {
    if (ADMIN_API_MODE === 'http' && rawBlob) {
      const fd = new FormData()
      fd.append('file', rawBlob, fileName)
      return requestAdminHttp<CmsAdapterItem>(
        `/system/cms-adapters/${id}/package`,
        { method: 'POST', body: fd }
      )
    }
    await simulateLatency(120)
    return useGetfaAdminStore
      .getState()
      .uploadCmsAdapterPackage(id, fileName, fileSize, rawBlob)
  },

  async downloadPackage(
    id: number
  ): Promise<{ fileName: string; blob: Blob }> {
    await simulateLatency(60)
    return useGetfaAdminStore.getState().downloadCmsAdapterPackage(id)
  },
}

export const iamAdminService = {
  async listAdmins(query?: {
    keyword?: string
    status?: string
  }): Promise<SystemAdminItem[]> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<SystemAdminItem[]>('/system/admins', {
        params: query as Record<string, unknown>,
      })
    }
    return useGetfaAdminStore.getState().listAdmins(query)
  },

  async saveAdmin(
    dto: {
      username: string
      phone?: string | null
      password?: string
      status?: 'enabled' | 'disabled'
      roleIds: number[]
    },
    id?: number
  ): Promise<SystemAdminItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<SystemAdminItem>(
        id ? `/system/admins/${id}` : '/system/admins',
        { method: id ? 'PUT' : 'POST', body: JSON.stringify(dto) }
      )
    }
    await simulateLatency(90)
    return useGetfaAdminStore.getState().saveAdmin(dto, id)
  },

  async deleteAdmin(id: number): Promise<{ deleted: true }> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<{ deleted: true }>(`/system/admins/${id}`, {
        method: 'DELETE',
      })
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().deleteAdmin(id)
  },

  async getAdminPermissions(id: number): Promise<AdminPermissionsDetail> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminPermissionsDetail>(
        `/system/admins/${id}/permissions`
      )
    }
    return useGetfaAdminStore.getState().getAdminPermissions(id)
  },

  async saveAdminCustomPermissions(
    id: number,
    menuIds: number[]
  ): Promise<AdminPermissionsDetail> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminPermissionsDetail>(
        `/system/admins/${id}/permissions`,
        { method: 'PUT', body: JSON.stringify({ menuIds }) }
      )
    }
    await simulateLatency(90)
    return useGetfaAdminStore.getState().saveAdminCustomPermissions(id, menuIds)
  },

  async resetAdminPermissionsToRole(
    id: number
  ): Promise<AdminPermissionsDetail> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminPermissionsDetail>(
        `/system/admins/${id}/permissions`,
        { method: 'DELETE' }
      )
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().resetAdminPermissionsToRole(id)
  },

  async listRoles(): Promise<SystemRoleItem[]> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<SystemRoleItem[]>('/system/roles')
    }
    return useGetfaAdminStore.getState().listRoles()
  },

  async saveRole(
    dto: { name: string; code: string; remark?: string | null },
    id?: number
  ): Promise<SystemRoleItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<SystemRoleItem>(
        id ? `/system/roles/${id}` : '/system/roles',
        { method: id ? 'PUT' : 'POST', body: JSON.stringify(dto) }
      )
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().saveRole(dto, id)
  },

  async deleteRole(id: number): Promise<{ deleted: true }> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<{ deleted: true }>(`/system/roles/${id}`, {
        method: 'DELETE',
      })
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().deleteRole(id)
  },

  async getRoleMenus(roleId: number): Promise<{
    role: SystemRoleItem
    menuIds: number[]
    tree: AdminPermissionMenuNode[]
  }> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp(`/system/roles/${roleId}/menus`)
    }
    return useGetfaAdminStore.getState().getRoleMenus(roleId)
  },

  async assignRoleMenus(
    roleId: number,
    menuIds: number[]
  ): Promise<SystemRoleItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<SystemRoleItem>('/system/roles/assign', {
        method: 'POST',
        body: JSON.stringify({ roleId, menuIds }),
      })
    }
    await simulateLatency(90)
    return useGetfaAdminStore.getState().assignRoleMenus(roleId, menuIds)
  },

  async getReadOnlyMenuTree(): Promise<AdminPermissionMenuNode[]> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<AdminPermissionMenuNode[]>('/system/menus')
    }
    return useGetfaAdminStore.getState().getReadOnlyMenuTree()
  },

  async listOperationLogs(
    query?: PageParams & {
      keyword?: string
      module?: string
      operatorName?: string
    }
  ): Promise<PageResult<OperationLogListItem>> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<PageResult<OperationLogListItem>>(
        '/system/operation-logs',
        { params: query as Record<string, unknown> }
      )
    }
    return useGetfaAdminStore.getState().listOperationLogs(query)
  },

  async getOperationLogDetail(id: number): Promise<OperationLogDetailItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<OperationLogDetailItem>(
        `/system/operation-logs/${id}`
      )
    }
    await simulateLatency(50)
    return useGetfaAdminStore.getState().getOperationLogDetail(id)
  },
}
