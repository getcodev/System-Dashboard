import { createFileRoute } from '@tanstack/react-router'
import { AiModels } from '@/features/ai-models'

export const Route = createFileRoute('/_authenticated/ai-models/')({
  component: AiModels,
})
