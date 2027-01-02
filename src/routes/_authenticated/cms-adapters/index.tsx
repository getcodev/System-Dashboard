import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { CmsAdaptersConfig } from '@/features/cms-adapters'

const cmsSearchSchema = z.object({
  cms: z.string().optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/cms-adapters/')({
  validateSearch: cmsSearchSchema,
  component: CmsAdaptersConfig,
})
