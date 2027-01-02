import { createFileRoute } from '@tanstack/react-router'
import { CmsAdaptersCenter } from '@/features/iam/cms-adapters'

export const Route = createFileRoute('/_authenticated/iam/cms-adapters')({
  component: CmsAdaptersCenter,
})
