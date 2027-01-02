import * as React from 'react'
import { Check, X } from 'lucide-react'
import { appMessage } from '@/lib/feedback'
import { cn } from '@/lib/utils'

export type SemiTagVariant =
  | 'light-primary'
  | 'light-success'
  | 'light-warning'
  | 'light-danger'
  | 'light-neutral'
  | 'solid-primary'
  | 'solid-success'
  | 'solid-warning'
  | 'solid-danger'

const SEMI_TAG_STYLES: Record<SemiTagVariant, string> = {
  'light-primary': 'bg-[var(--primary-subtle)] text-primary',
  'light-success': 'bg-[var(--success-bg)] text-[var(--success-fg)]',
  'light-warning': 'bg-[var(--warning-bg)] text-[var(--warning-fg)]',
  'light-danger': 'bg-[var(--danger-bg)] text-[var(--danger-fg)]',
  'light-neutral':
    'bg-[var(--surface-muted)] text-[var(--foreground-secondary)] border border-[var(--row-border)]',
  'solid-primary': 'bg-primary text-white',
  'solid-success': 'bg-[var(--success)] text-white',
  'solid-warning': 'bg-[var(--warning)] text-white',
  'solid-danger': 'bg-[var(--danger)] text-white',
}

export function SemiTag({
  variant = 'light-primary',
  onRemove,
  className,
  children,
}: {
  variant?: SemiTagVariant
  onRemove?: () => void
  className?: string
  children: React.ReactNode
}) {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center gap-1 rounded-[4px] px-2 text-xs whitespace-nowrap',
        SEMI_TAG_STYLES[variant],
        className
      )}
    >
      <span>{children}</span>
      {onRemove && (
        <button
          type='button'
          onClick={onRemove}
          aria-label='移除标签'
          className='ms-0.5 inline-grid size-4 place-items-center rounded-[3px] opacity-80 transition-opacity hover:bg-black/10 hover:opacity-100'
        >
          <X className='size-3' />
        </button>
      )}
    </span>
  )
}

export function CheckableTag({
  checked,
  onCheckedChange,
  count,
  className,
  children,
}: {
  checked: boolean
  onCheckedChange: (next: boolean) => void
  count?: number
  className?: string
  children: React.ReactNode
}) {
  return (
    <button
      type='button'
      aria-pressed={checked}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        'inline-flex h-7 items-center gap-1.5 rounded-[6px] border px-2.5 text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
        checked
          ? 'border-primary bg-[var(--primary-subtle)] font-medium text-primary'
          : 'border-[var(--surface-border)] bg-[var(--surface)] text-[var(--foreground-secondary)] hover:border-[var(--border-strong)] hover:text-foreground',
        className
      )}
    >
      {checked && <Check className='size-3 stroke-[2.2]' />}
      <span>{children}</span>
      {typeof count === 'number' && (
        <span
          className={cn(
            'font-mono text-[11px] tabular-nums',
            checked ? 'text-primary/80' : 'text-[var(--foreground-muted)]'
          )}
        >
          {count}
        </span>
      )}
    </button>
  )
}

export interface TagInputProps {
  value: string[]
  onChange: (next: string[]) => void
  maxTags?: number
  placeholder?: string
  ariaLabel?: string
  className?: string
}

/**
 * 业务原语 7：动态词条输入框（TagInput，同文件导出 SemiTag 与 CheckableTag）
 * 支持 Enter / 逗号增词、Backspace 空退删词、自动去重与最大词数上限门禁。
 */
export function TagInput({
  value,
  onChange,
  maxTags = 20,
  placeholder = '输入词条后按 Enter 添加...',
  ariaLabel = '动态词条输入',
  className,
}: TagInputProps) {
  const [draft, setDraft] = React.useState('')

  const commitToken = (raw: string) => {
    const clean = raw.trim()
    if (!clean) return
    if (value.includes(clean)) {
      appMessage.warning(`词条「${clean}」已存在，已自动去重`)
      setDraft('')
      return
    }
    if (value.length >= maxTags) {
      appMessage.warning(`最多允许录入 ${maxTags} 个词条`)
      return
    }
    onChange([...value, clean])
    setDraft('')
  }

  return (
    <div className={cn('space-y-1', className)}>
      <div className='flex min-h-9 flex-wrap items-center gap-1.5 rounded-[8px] border border-[var(--input)] bg-[var(--surface)] px-2 py-1 transition-[border-color,box-shadow] focus-within:border-primary focus-within:ring-3 focus-within:ring-[var(--ring)]'>
        {value.map((tag) => (
          <span
            key={tag}
            className='inline-flex h-6 items-center gap-1 rounded-[4px] bg-[var(--primary-subtle)] ps-2 pe-1 text-xs text-primary'
          >
            <span>{tag}</span>
            <button
              type='button'
              aria-label={`移除词条 ${tag}`}
              onClick={() => onChange(value.filter((t) => t !== tag))}
              className='grid size-4 place-items-center rounded-[3px] text-primary transition-colors hover:bg-primary/18'
            >
              <X className='size-3' />
            </button>
          </span>
        ))}

        <input
          type='text'
          value={draft}
          aria-label={ariaLabel}
          placeholder={
            value.length >= maxTags ? `已达上限 ${maxTags} 词` : placeholder
          }
          disabled={value.length >= maxTags}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault()
              commitToken(draft)
            } else if (
              e.key === 'Backspace' &&
              draft.length === 0 &&
              value.length > 0
            ) {
              e.preventDefault()
              onChange(value.slice(0, -1))
            }
          }}
          onBlur={() => {
            if (draft.trim()) commitToken(draft)
          }}
          className='h-6 min-w-[120px] flex-1 border-0 bg-transparent text-[13px] text-foreground outline-none placeholder:text-[var(--foreground-muted)] disabled:cursor-not-allowed'
        />

        <span className='ms-auto pe-1 font-mono text-[11px] text-[var(--foreground-muted)] tabular-nums'>
          {value.length}/{maxTags}
        </span>
      </div>
    </div>
  )
}
