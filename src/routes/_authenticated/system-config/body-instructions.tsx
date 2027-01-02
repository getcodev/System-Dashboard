import { createFileRoute } from '@tanstack/react-router'
import { BodyInstructionsConfig } from '@/features/system-config/body-instructions'

export const Route = createFileRoute(
  '/_authenticated/system-config/body-instructions'
)({
  component: BodyInstructionsConfig,
})
