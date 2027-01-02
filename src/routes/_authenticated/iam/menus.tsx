import { createFileRoute } from '@tanstack/react-router'
import { MenusPermissionTree } from '@/features/iam/menus'

export const Route = createFileRoute('/_authenticated/iam/menus')({
  component: MenusPermissionTree,
})
