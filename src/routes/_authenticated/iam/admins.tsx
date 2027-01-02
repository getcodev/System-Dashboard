import { createFileRoute } from '@tanstack/react-router'
import { AdminsGovernance } from '@/features/iam/admins'

export const Route = createFileRoute('/_authenticated/iam/admins')({
  component: AdminsGovernance,
})
