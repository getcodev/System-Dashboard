import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { PluginsAndHotspotHub } from '@/features/plugins'

const pluginsSearchSchema = z.object({
  tab: z
    .enum(['catalog', 'categories', 'subscriptions', 'hotspot'])
    .optional()
    .catch(undefined),
  pluginCode: z.string().optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/plugins/')({
  validateSearch: pluginsSearchSchema,
  component: PluginsAndHotspotHub,
})
