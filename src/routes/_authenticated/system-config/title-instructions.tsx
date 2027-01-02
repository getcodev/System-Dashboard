import { createFileRoute } from '@tanstack/react-router'
import { TitleInstructionsConfig } from '@/features/system-config/title-instructions'

export const Route = createFileRoute(
  '/_authenticated/system-config/title-instructions'
)({
  component: TitleInstructionsConfig,
})
