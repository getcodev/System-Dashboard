import { createFileRoute } from '@tanstack/react-router'
import { GlobalStorageConfig } from '@/features/global-storage'

export const Route = createFileRoute('/_authenticated/global-storage/')({
  component: GlobalStorageConfig,
})
