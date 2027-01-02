import { createFileRoute } from '@tanstack/react-router'
import { HotspotRadarConfig } from '@/features/plugins/hotspot-config'

export const Route = createFileRoute(
  '/_authenticated/business/plugins/hotspot-radar'
)({
  component: HotspotRadarConfig,
})
