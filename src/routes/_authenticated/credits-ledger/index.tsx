import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { CreditsLedgerHub } from '@/features/credits-ledger'

const ledgerSearchSchema = z.object({
  userId: z.coerce.number().optional().catch(undefined),
  bizScene: z.string().optional().catch(undefined),
  changeType: z.string().optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/credits-ledger/')({
  validateSearch: ledgerSearchSchema,
  component: CreditsLedgerHub,
})
