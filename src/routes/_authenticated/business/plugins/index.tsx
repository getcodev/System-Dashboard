import { createFileRoute } from '@tanstack/react-router'
import { PluginsCenter } from '@/features/plugins'

export const Route = createFileRoute('/_authenticated/business/plugins/')({
  component: PluginsCenter,
})
