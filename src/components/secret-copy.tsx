import { useState } from 'react'
import { Copy, Eye, EyeOff } from 'lucide-react'
import { copyToClipboard } from '@/lib/feedback'
import { cn } from '@/lib/utils'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

export function SecretCopy({
  value,
  maskedValue,
  copySuccessMessage = 'API Key 已复制到剪贴板',
  className,
}: {
  value: string
  maskedValue?: string
  copySuccessMessage?: string
  className?: string
}) {
  const [revealed, setRevealed] = useState(false)
  const fallbackMask =
    maskedValue ??
    (value.length > 12
      ? `${value.slice(0, 9)}••••••••••••${value.slice(-4)}`
      : '••••••••••••')

  return (
    <div
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--surface-border)] bg-[var(--surface-muted)] ps-3 pe-1.5 font-mono text-xs text-foreground',
        className
      )}
    >
      <span className='select-all'>{revealed ? value : fallbackMask}</span>

      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type='button'
            onClick={() => setRevealed((v) => !v)}
            aria-label={revealed ? '隐藏密钥' : '显示密钥'}
            className='inline-grid size-6 place-items-center rounded-[4px] text-[var(--foreground-tertiary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-foreground'
          >
            {revealed ? (
              <EyeOff className='size-3.5' />
            ) : (
              <Eye className='size-3.5' />
            )}
          </button>
        </TooltipTrigger>
        <TooltipContent>{revealed ? '隐藏密钥' : '显隐密钥'}</TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type='button'
            onClick={() => void copyToClipboard(value, copySuccessMessage)}
            aria-label='复制密钥'
            className='inline-grid size-6 place-items-center rounded-[4px] text-[var(--foreground-tertiary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-foreground'
          >
            <Copy className='size-3.5' />
          </button>
        </TooltipTrigger>
        <TooltipContent>一键复制</TooltipContent>
      </Tooltip>
    </div>
  )
}
