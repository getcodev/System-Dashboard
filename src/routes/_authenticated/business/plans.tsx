import { createFileRoute } from '@tanstack/react-router'
import { PlansOrchestration } from '@/features/products/plans'

export const Route = createFileRoute('/_authenticated/business/plans')({
  component: PlansOrchestration,
})
