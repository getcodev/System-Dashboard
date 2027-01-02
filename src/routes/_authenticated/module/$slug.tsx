import { createFileRoute, redirect } from '@tanstack/react-router'

const LEGACY_MODULE_REDIRECTS: Record<string, string> = {
  products: '/business/products',
  plans: '/business/plans',
  plugins: '/business/plugins',
  tasks: '/article-tasks/self-media',
  sites: '/article-tasks/website',
  accounts: '/article-tasks/accounts',
  ledger: '/system-config/compute-ledger',
  settings: '/system-config/body-instructions',
  storage: '/system-config/global-storage',
  rbac: '/iam/admins',
  roles: '/iam/roles',
  menus: '/iam/menus',
  cms: '/iam/cms-adapters',
  logs: '/iam/operation-logs',
}

export const Route = createFileRoute('/_authenticated/module/$slug')({
  beforeLoad: ({ params }) => {
    const target = LEGACY_MODULE_REDIRECTS[params.slug] || '/'
    throw redirect({ to: target as never })
  },
})
