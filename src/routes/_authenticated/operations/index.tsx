import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { OperationsHub } from '@/features/operations'

const operationsSearchSchema = z.object({
  tab: z
    .enum(['article-stats', 'model-stats'])
    .optional()
    .catch(undefined),
  range: z.string().optional().catch(undefined),
  scope: z
    .enum(['platform', 'all', 'custom'])
    .optional()
    .catch(undefined),
})

export const Route = createFileRoute('/_authenticated/operations/')({
  validateSearch: operationsSearchSchema,
  component: OperationsHub,
})
