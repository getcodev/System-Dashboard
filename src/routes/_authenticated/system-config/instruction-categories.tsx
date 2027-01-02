import { createFileRoute } from '@tanstack/react-router'
import { InstructionCategoriesConfig } from '@/features/system-config/instruction-categories'

export const Route = createFileRoute(
  '/_authenticated/system-config/instruction-categories'
)({
  component: InstructionCategoriesConfig,
})
