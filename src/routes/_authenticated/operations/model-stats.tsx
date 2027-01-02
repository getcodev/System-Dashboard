import { createFileRoute } from '@tanstack/react-router'
import { ModelOperationsStats } from '@/features/operations/model-stats'

export const Route = createFileRoute(
  '/_authenticated/operations/model-stats'
)({
  component: ModelOperationsStats,
})
