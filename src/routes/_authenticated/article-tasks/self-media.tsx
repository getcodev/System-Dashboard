import { createFileRoute } from '@tanstack/react-router'
import { SelfMediaTasksMonitor } from '@/features/article-tasks/self-media'

export const Route = createFileRoute(
  '/_authenticated/article-tasks/self-media'
)({
  component: SelfMediaTasksMonitor,
})
