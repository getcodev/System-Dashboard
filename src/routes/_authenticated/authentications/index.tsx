import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { AuthenticationsAudit } from '@/features/authentications'

const authSearchSchema = z.object({
  status: z
    .enum(['pending', 'approved', 'rejected', 'returned'])
    .optional()
    .catch(undefined),
  authType: z.enum(['enterprise', 'personal']).optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/authentications/')({
  validateSearch: authSearchSchema,
  component: AuthenticationsAudit,
})
