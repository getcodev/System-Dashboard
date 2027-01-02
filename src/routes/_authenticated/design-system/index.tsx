import { createFileRoute } from '@tanstack/react-router'
import { DesignSystemGallery } from '@/features/design-system'

export const Route = createFileRoute('/_authenticated/design-system/')({
  component: DesignSystemGallery,
})
