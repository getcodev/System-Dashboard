import { createFileRoute } from '@tanstack/react-router'
import { GlobalComputeLedger } from '@/features/system-config/compute-ledger'

export const Route = createFileRoute(
  '/_authenticated/system-config/compute-ledger'
)({
  component: GlobalComputeLedger,
})
