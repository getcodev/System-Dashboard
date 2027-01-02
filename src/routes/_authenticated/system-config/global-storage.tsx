import { createFileRoute } from '@tanstack/react-router'
import { GlobalStorageConfig } from '@/features/system-config/global-storage'

export const Route = createFileRoute(
  '/_authenticated/system-config/global-storage'
)({
  component: GlobalStorageConfig,
})
