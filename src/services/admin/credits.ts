import {
  type AdjustCreditsDto,
  type CreditAccountSummary,
  type CreditLedgerItem,
  type CreditLedgerListResponse,
  type ListCreditLedgerQuery,
} from '@/contracts/admin-dto'
import { useGetfaAdminStore } from '@/mocks/getfa-admin-store'
import { ADMIN_API_MODE, requestAdminHttp, simulateLatency } from './client'

export const creditsAdminService = {
  async listLedger(
    query: ListCreditLedgerQuery = {}
  ): Promise<CreditLedgerListResponse> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<CreditLedgerListResponse>(
        '/credits/admin/ledger',
        { params: query as Record<string, unknown> }
      )
    }
    await simulateLatency(50)
    return useGetfaAdminStore.getState().listCreditLedger(query)
  },

  async getAccount(userId: number): Promise<CreditAccountSummary> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<CreditAccountSummary>(
        `/credits/admin/accounts/${userId}`
      )
    }
    return useGetfaAdminStore.getState().getCreditAccount(userId)
  },

  async adjust(dto: AdjustCreditsDto): Promise<CreditLedgerItem> {
    if (ADMIN_API_MODE === 'http') {
      return requestAdminHttp<CreditLedgerItem>('/credits/admin/adjust', {
        method: 'POST',
        body: JSON.stringify(dto),
      })
    }
    await simulateLatency(110)
    return useGetfaAdminStore.getState().adjustCredits(dto)
  },
}
