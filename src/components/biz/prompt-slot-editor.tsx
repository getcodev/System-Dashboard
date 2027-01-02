import * as React from 'react'
import { Lock } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

export interface PromptSlotItem {
  token: string
  label?: string
  guarded?: boolean
  guardReason?: string
}

export const DEFAULT_PROMPT_SLOTS: PromptSlotItem[] = [
  { token: '{主词}' },
  { token: '{行业}' },
  { token: '{地区}' },
  { token: '{品牌名}' },
  {
    token: '{地址}',
    guarded: true,
    guardReason:
      '受业务边界红线保护占位符（关联 company-profile 企业地址资料，严禁移除）',
  },
]

export interface PromptSlotEditorProps {
  value: string
  onChange: (next: string) => void
  slots?: PromptSlotItem[]
  placeholder?: string
  minRows?: number
  className?: string
  ariaLabel?: string
}

/**
 * 业务原语 1：提示词 {变量} 插槽编辑器（PromptSlotEditor）
 * 顶部插槽芯片点击在光标 selectionStart..selectionEnd 处精准插入并恢复焦点；
 * 强制内置琥珀色守护徽标保留 {地址} 占位符；底部实时语法高亮预览与字数/插槽统计。
 */
export function PromptSlotEditor({
  value,
  onChange,
  slots = DEFAULT_PROMPT_SLOTS,
  placeholder = '请输入提示词指令模板，点击上方插槽芯片可在光标处精准插入变量...',
  minRows = 4,
  className,
  ariaLabel = '提示词模板编辑',
}: PromptSlotEditorProps) {
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null)

  // 确保始终保留 {地址} 守护变量芯片
  const mergedSlots = React.useMemo(() => {
    const hasAddress = slots.some((s) => s.token === '{地址}')
    if (hasAddress) return slots
    return [
      ...slots,
      {
        token: '{地址}',
        guarded: true,
        guardReason:
          '受业务边界红线保护占位符（关联 company-profile 企业地址资料，严禁移除）',
      },
    ]
  }, [slots])

  const guardedSet = React.useMemo(
    () => new Set(mergedSlots.filter((s) => s.guarded).map((s) => s.token)),
    [mergedSlots]
  )

  const handleInsertToken = (token: string) => {
    const el = textareaRef.current
    if (!el) {
      onChange(`${value}${token}`)
      return
    }
    const start = el.selectionStart ?? value.length
    const end = el.selectionEnd ?? value.length
    const next = `${value.slice(0, start)}${token}${value.slice(end)}`
    onChange(next)
    const nextPos = start + token.length
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(nextPos, nextPos)
    })
  }

  const parsedPreview = React.useMemo(() => {
    const parts = value.split(/(\{[^{}\s]{1,16}\})/g)
    let slotCount = 0
    const nodes = parts.map((seg, idx) => {
      if (/^\{[^{}\s]{1,16}\}$/.test(seg)) {
        slotCount += 1
        const isGuarded = guardedSet.has(seg) || seg === '{地址}'
        return (
          <span
            key={`${seg}-${idx}`}
            className={cn(
              'mx-0.5 inline-flex items-center gap-0.5 rounded-[4px] px-1.5 py-0 font-mono text-xs font-medium',
              isGuarded
                ? 'bg-[var(--warning-bg)] text-[var(--warning-fg)]'
                : 'bg-[var(--primary-subtle)] text-primary'
            )}
          >
            {isGuarded && <Lock className='size-2.5 stroke-[2]' />}
            {seg}
          </span>
        )
      }
      return <React.Fragment key={idx}>{seg}</React.Fragment>
    })
    return { nodes, slotCount }
  }, [value, guardedSet])

  return (
    <div
      className={cn(
        'overflow-hidden rounded-[8px] border border-[var(--surface-border)] bg-[var(--surface)] transition-[border-color,box-shadow] focus-within:border-primary focus-within:ring-3 focus-within:ring-[var(--ring)]',
        className
      )}
    >
      {/* 顶部插槽芯片工具栏 */}
      <div className='flex flex-wrap items-center gap-1.5 border-b border-[var(--row-border)] bg-[var(--surface-muted)] px-3 py-2'>
        <span className='text-xs text-[var(--foreground-muted)]'>
          点击插入插槽：
        </span>
        {mergedSlots.map((slot) => {
          const chip = (
            <button
              key={slot.token}
              type='button'
              onClick={() => handleInsertToken(slot.token)}
              className={cn(
                'inline-flex h-6 items-center gap-1 rounded-[4px] border px-2 font-mono text-xs transition-[background-color,border-color,transform] duration-100 active:scale-[0.97]',
                slot.guarded
                  ? 'border-[var(--warning-border)] bg-[var(--warning-bg)] text-[var(--warning-fg)] hover:opacity-90'
                  : 'border-[var(--primary-light-7)] bg-[var(--surface)] text-primary hover:border-primary hover:bg-[var(--primary-subtle)]'
              )}
            >
              {slot.guarded ? (
                <Lock className='size-3 stroke-[1.9]' />
              ) : (
                <span>+</span>
              )}
              <span>{slot.label || slot.token}</span>
            </button>
          )

          if (slot.guarded) {
            return (
              <Tooltip key={slot.token}>
                <TooltipTrigger asChild>{chip}</TooltipTrigger>
                <TooltipContent className='max-w-[260px]'>
                  {slot.guardReason ||
                    '业务边界红线保护占位符（关联 company-profile，严禁移除）'}
                </TooltipContent>
              </Tooltip>
            )
          }

          return chip
        })}

        <span className='ms-auto font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
          {value.length} 字 · {parsedPreview.slotCount} 个变量槽
        </span>
      </div>

      {/* 编辑文本域 */}
      <textarea
        ref={textareaRef}
        rows={minRows}
        value={value}
        aria-label={ariaLabel}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className='w-full resize-y border-0 bg-transparent px-3 py-2.5 text-[13px] leading-[21px] text-foreground outline-none placeholder:text-[var(--foreground-muted)]'
      />

      {/* 底部实时语法高亮解析预览 */}
      <div className='border-t border-dashed border-[var(--row-border)] bg-[color-mix(in_srgb,var(--surface-muted)_60%,var(--surface))] px-3 py-2 text-xs leading-5 text-[var(--foreground-secondary)]'>
        <span className='me-1.5 text-[var(--foreground-muted)]'>
          解析预览：
        </span>
        {value.trim() ? (
          parsedPreview.nodes
        ) : (
          <span className='text-[var(--foreground-muted)]'>
            输入指令内容后在此实时高亮解析插槽变量...
          </span>
        )}
      </div>
    </div>
  )
}
