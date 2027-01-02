import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { IamSecurityHub } from '@/features/iam'

const iamSearchSchema = z.object({
  tab: z
    .enum(['admins', 'roles', 'menus', 'operation-logs'])
    .optional()
    .catch(undefined),
  operatorName: z.string().optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/iam/')({
  validateSearch: iamSearchSchema,
  component: IamSecurityHub,
})
