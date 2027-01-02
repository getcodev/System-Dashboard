import { createFileRoute } from '@tanstack/react-router'
import { ArticleOperationsStats } from '@/features/operations/article-stats'

export const Route = createFileRoute(
  '/_authenticated/operations/article-stats'
)({
  component: ArticleOperationsStats,
})
