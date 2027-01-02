import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { AiModelsGovernanceHub } from '@/features/ai-models'

const aiModelsSearchSchema = z.object({
  tab: z
    .enum(['channels', 'pools', 'credentials', 'providers', 'logs'])
    .optional()
    .catch(undefined),
})

export const Route = createFileRoute('/_authenticated/ai-models/')({
  validateSearch: aiModelsSearchSchema,
  component: AiModelsGovernanceHub,
})
