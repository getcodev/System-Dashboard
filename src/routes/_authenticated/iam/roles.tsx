import { createFileRoute } from '@tanstack/react-router'
import { RolesGovernance } from '@/features/iam/roles'

export const Route = createFileRoute('/_authenticated/iam/roles')({
  component: RolesGovernance,
})
