import { createFileRoute } from '@tanstack/react-router'
import { IndustryTemplatesConfig } from '@/features/system-config/industry-templates'

export const Route = createFileRoute(
  '/_authenticated/system-config/industry-templates'
)({
  component: IndustryTemplatesConfig,
})
