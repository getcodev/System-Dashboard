import { Check, Loader2, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export type PipelineStepStatus = 'done' | 'active' | 'error' | 'wait'

export interface PipelineStepItem {
  id: string
  title: string
  subtitle?: string
  durationLabel?: string
  status: PipelineStepStatus
}

export interface PipelineStepsProps {
  steps: PipelineStepItem[]
  selectedId?: string
  onSelect?: (stepId: string) => void
  className?: string
}

/**
 * 业务原语 6A：4 阶段可点击执行流水节点条（PipelineSteps）
 * 用于词库组合 → 模型生成 → OSS 转存 → CMS/自媒体推送全链路回执切换。
 */
export function PipelineSteps({
  steps,
  selectedId,
  onSelect,
  className,
}: PipelineStepsProps) {
  return (
    <div
      role='tablist'
      aria-label='任务流水线阶段'
      className={cn(
        'grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-4',
        className
      )}
    >
      {steps.map((step, idx) => {
        const isCurrent = selectedId === step.id
        return (
          <button
            key={step.id}
            type='button'
            role='tab'
            aria-selected={isCurrent}
            aria-current={isCurrent ? 'step' : undefined}
            onClick={() => onSelect?.(step.id)}
            className={cn(
              'flex items-center gap-2 rounded-[8px] border px-2.5 py-2 text-start transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
              isCurrent
                ? 'border-primary bg-[var(--primary-row)]'
                : 'border-[var(--surface-border)] bg-[var(--surface)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]'
            )}
          >
            <span
              className={cn(
                'grid size-5 shrink-0 place-items-center rounded-full font-mono text-[11px] tabular-nums',
                isCurrent
                  ? 'bg-primary text-white'
                  : step.status === 'done'
                    ? 'bg-[var(--success-bg)] text-[var(--success-fg)]'
                    : step.status === 'error'
                      ? 'bg-[var(--danger-bg)] text-[var(--danger-fg)]'
                      : step.status === 'active'
                        ? 'bg-[var(--primary-subtle)] text-primary'
                        : 'bg-[var(--surface-muted)] text-[var(--foreground-tertiary)]'
              )}
            >
              {step.status === 'done' ? (
                <Check className='size-3 stroke-[2.2]' />
              ) : step.status === 'error' ? (
                <X className='size-3 stroke-[2.2]' />
              ) : step.status === 'active' ? (
                <Loader2 className='size-3 animate-spin' />
              ) : (
                idx + 1
              )}
            </span>

            <div className='min-w-0 flex-1'>
              <div className='truncate text-xs font-medium text-foreground'>
                {idx + 1}. {step.title}
              </div>
              {(step.subtitle || step.durationLabel) && (
                <div className='truncate font-mono text-[11px] text-[var(--foreground-tertiary)] tabular-nums'>
                  {step.subtitle || step.durationLabel}
                </div>
              )}
            </div>
          </button>
        )
      })}
    </div>
  )
}
