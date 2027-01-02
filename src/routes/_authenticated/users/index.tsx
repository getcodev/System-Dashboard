import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { UsersManagement } from '@/features/users'

const usersSearchSchema = z.object({
  membershipState: z
    .enum(['active', 'trial', 'expiring30d', 'expired', 'disabled'])
    .optional()
    .catch(undefined),
  productId: z.coerce.number().optional().catch(undefined),
  keyword: z.string().optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/users/')({
  validateSearch: usersSearchSchema,
  component: UsersManagement,
})
