import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { ContentTemplatesHub } from '@/features/content-templates'

const templatesSearchSchema = z.object({
  tab: z
    .enum(['categories', 'templates', 'hotspot', 'industry', 'title', 'body'])
    .optional()
    .catch(undefined),
  industryId: z.string().optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/content-templates/')({
  validateSearch: templatesSearchSchema,
  component: ContentTemplatesHub,
})
