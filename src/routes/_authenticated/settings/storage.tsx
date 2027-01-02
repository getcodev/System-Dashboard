import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/settings/storage')({
  beforeLoad: () => {
    throw redirect({ to: '/system-config/global-storage' as never })
  },
})
