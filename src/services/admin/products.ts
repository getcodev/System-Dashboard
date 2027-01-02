import {
  type CreateProductDto,
  type ProductItem,
  type ProductPlanItem,
  type SavePlanDto,
  type UpdateProductDto,
} from '@/contracts/admin-dto'
import { useGetfaAdminStore } from '@/mocks/getfa-admin-store'
import { ADMIN_API_MODE, requestAdminHttp, simulateLatency } from './client'

export const productsAdminService = {
  async listProducts(query?: {
    keyword?: string
    enabled?: string
  }): Promise<ProductItem[]> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<ProductItem[]>('/products', {
        params: query as Record<string, unknown>,
      })
    }
    return useGetfaAdminStore.getState().listProducts(query)
  },

  async createProduct(dto: CreateProductDto): Promise<ProductItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<ProductItem>('/products', {
        method: 'POST',
        body: JSON.stringify(dto),
      })
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().createProduct(dto)
  },

  async updateProduct(id: number, dto: UpdateProductDto): Promise<ProductItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<ProductItem>(`/products/${id}`, {
        method: 'PUT',
        body: JSON.stringify(dto),
      })
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().updateProduct(id, dto)
  },

  async deleteProduct(id: number): Promise<{ deleted: true }> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<{ deleted: true }>(`/products/${id}`, {
        method: 'DELETE',
      })
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().deleteProduct(id)
  },

  async listPlans(query?: {
    productId?: number
    keyword?: string
    enabled?: string
  }): Promise<ProductPlanItem[]> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<ProductPlanItem[]>('/products/plans', {
        params: query as Record<string, unknown>,
      })
    }
    return useGetfaAdminStore.getState().listPlans(query)
  },

  async createPlan(dto: SavePlanDto): Promise<ProductPlanItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<ProductPlanItem>('/products/plans', {
        method: 'POST',
        body: JSON.stringify(dto),
      })
    }
    await simulateLatency(90)
    return useGetfaAdminStore.getState().createPlan(dto)
  },

  async updatePlan(
    id: number,
    dto: Partial<SavePlanDto>
  ): Promise<ProductPlanItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<ProductPlanItem>(`/products/plans/${id}`, {
        method: 'PUT',
        body: JSON.stringify(dto),
      })
    }
    await simulateLatency(90)
    return useGetfaAdminStore.getState().updatePlan(id, dto)
  },

  async deletePlan(id: number): Promise<{ deleted: true }> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<{ deleted: true }>(`/products/plans/${id}`, {
        method: 'DELETE',
      })
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().deletePlan(id)
  },
}
