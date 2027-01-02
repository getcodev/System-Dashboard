import { createFileRoute } from '@tanstack/react-router'
import { PlatformAccountsInspection } from '@/features/article-tasks/accounts'

export const Route = createFileRoute(
  '/_authenticated/article-tasks/accounts'
)({
  component: PlatformAccountsInspection,
})
