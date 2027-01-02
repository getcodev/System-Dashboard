import {
  type ArticleTemplateItem,
  type IndustryTemplateItem,
  type InstructionCategoryItem,
  type KeywordDefaultsResp,
  type SaveBodyTemplateDto,
  type SaveTitleTemplateDto,
} from '@/contracts/admin-dto'
import { useGetfaAdminStore } from '@/mocks/getfa-admin-store'
import { ADMIN_API_MODE, requestAdminHttp, simulateLatency } from './client'

export const templatesAdminService = {
  async getKeywordDefaults(): Promise<KeywordDefaultsResp> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<KeywordDefaultsResp>('/content/keyword-defaults')
    }
    return useGetfaAdminStore.getState().getKeywordDefaults()
  },

  async updateKeywordDefaults(
    dto: Partial<KeywordDefaultsResp>
  ): Promise<KeywordDefaultsResp> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<KeywordDefaultsResp>(
        '/content/keyword-defaults',
        { method: 'PUT', body: JSON.stringify(dto) }
      )
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().updateKeywordDefaults(dto)
  },

  async listIndustries(): Promise<IndustryTemplateItem[]> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<IndustryTemplateItem[]>(
        '/content/industry-templates'
      )
    }
    return useGetfaAdminStore.getState().listIndustryTemplates()
  },

  async saveIndustry(dto: {
    id?: number
    industry: string
    words: string[]
    hidden?: boolean
  }): Promise<IndustryTemplateItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<IndustryTemplateItem>(
        dto.id
          ? `/content/industry-templates/${dto.id}`
          : '/content/industry-templates',
        { method: dto.id ? 'PUT' : 'POST', body: JSON.stringify(dto) }
      )
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().saveIndustryTemplate(dto)
  },

  async deleteIndustry(id: number): Promise<{ deleted: true }> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<{ deleted: true }>(
        `/content/industry-templates/${id}`,
        { method: 'DELETE' }
      )
    }
    await simulateLatency(70)
    return useGetfaAdminStore.getState().deleteIndustryTemplate(id)
  },

  async listCategories(): Promise<InstructionCategoryItem[]> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<InstructionCategoryItem[]>(
        '/content/instruction-categories'
      )
    }
    return useGetfaAdminStore.getState().listInstructionCategories()
  },

  async saveCategory(
    dto: Partial<InstructionCategoryItem> & { name: string },
    id?: string
  ): Promise<InstructionCategoryItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<InstructionCategoryItem>(
        id
          ? `/content/instruction-categories/${id}`
          : '/content/instruction-categories',
        { method: id ? 'PUT' : 'POST', body: JSON.stringify(dto) }
      )
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().saveInstructionCategory(dto, id)
  },

  async deleteCategory(id: string): Promise<{ deleted: true }> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<{ deleted: true }>(
        `/content/instruction-categories/${id}`,
        { method: 'DELETE' }
      )
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().deleteInstructionCategory(id)
  },

  async listArticleTemplates(
    kind: 'title' | 'body',
    query?: { keyword?: string; industryId?: string; source?: string }
  ): Promise<ArticleTemplateItem[]> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<ArticleTemplateItem[]>(
        '/content/article-templates',
        { params: { kind, ...query } }
      )
    }
    return useGetfaAdminStore.getState().listArticleTemplates(kind, query)
  },

  async saveTitleTemplate(
    dto: SaveTitleTemplateDto,
    id?: string
  ): Promise<ArticleTemplateItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<ArticleTemplateItem>(
        id
          ? `/content/article-templates/${id}`
          : '/content/article-templates/title',
        { method: id ? 'PUT' : 'POST', body: JSON.stringify(dto) }
      )
    }
    await simulateLatency(90)
    return useGetfaAdminStore.getState().saveTitleTemplate(dto, id)
  },

  async saveBodyTemplate(
    dto: SaveBodyTemplateDto,
    id?: string
  ): Promise<ArticleTemplateItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<ArticleTemplateItem>(
        id
          ? `/content/article-templates/${id}`
          : '/content/article-templates/body',
        { method: id ? 'PUT' : 'POST', body: JSON.stringify(dto) }
      )
    }
    await simulateLatency(90)
    return useGetfaAdminStore.getState().saveBodyTemplate(dto, id)
  },

  async deleteArticleTemplate(id: string): Promise<{ deleted: true }> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<{ deleted: true }>(
        `/content/article-templates/${id}`,
        { method: 'DELETE' }
      )
    }
    await simulateLatency(80)
    return useGetfaAdminStore.getState().deleteArticleTemplate(id)
  },
}
