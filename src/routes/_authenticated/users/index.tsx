import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { Users } from '@/features/users'

const usersSearchSchema = z.object({
  page: z.number().optional().catch(1),
  pageSize: z.number().optional().catch(10),
  status: z
    .array(z.enum(['active', 'trial', 'expiring', 'disabled']))
    .optional()
    .catch([]),
  plan: z
    .array(z.enum(['flagship', 'pro', 'basic', 'trial']))
    .optional()
    .catch([]),
  industry: z.array(z.string()).optional().catch([]),
  ledger: z.array(z.enum(['paid', 'zero'])).optional().catch([]),
  keyword: z.string().optional().catch(''),
})

export const Route = createFileRoute('/_authenticated/users/')({
  validateSearch: usersSearchSchema,
  component: Users,
})
