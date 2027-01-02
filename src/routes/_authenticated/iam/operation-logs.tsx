import { createFileRoute } from '@tanstack/react-router'
import { OperationLogsAudit } from '@/features/iam/operation-logs'

export const Route = createFileRoute('/_authenticated/iam/operation-logs')({
  component: OperationLogsAudit,
})
