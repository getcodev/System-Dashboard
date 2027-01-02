import { createFileRoute } from '@tanstack/react-router'
import { WebsiteBatchesMonitor } from '@/features/article-tasks/website'

export const Route = createFileRoute(
  '/_authenticated/article-tasks/website'
)({
  component: WebsiteBatchesMonitor,
})
