import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { ArticleTasksMonitor } from '@/features/article-tasks'

const tasksSearchSchema = z.object({
  tab: z
    .enum(['self-media', 'website', 'accounts'])
    .optional()
    .catch(undefined),
  status: z.string().optional().catch(undefined),
  channel: z.enum(['server', 'desktop']).optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/article-tasks/')({
  validateSearch: tasksSearchSchema,
  component: ArticleTasksMonitor,
})
