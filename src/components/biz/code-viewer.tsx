import { Copy } from 'lucide-react'
import { copyToClipboard } from '@/lib/feedback'
import { cn } from '@/lib/utils'

export interface CodeViewerProps {
  title: string
  statusBadge?: string
  statusTone?: 'ok' | 'error' | 'info'
  code: string
  maxHeightClassName?: string
  className?: string
}

/**
 * 业务原语 6B：深色 #111520 报文与异常堆栈代码检视器（CodeViewer）
 * 顶栏显示阶段文件名 / HTTP 状态 + 一键复制报文按钮，主体等宽展示脱敏 JSON 载荷或堆栈。
 */
export function CodeViewer({
  title,
  statusBadge,
  statusTone = 'info',
  code,
  maxHeightClassName = 'max-h-[280px]',
  className,
}: CodeViewerProps) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-[8px] border border-[#232838] bg-[#111520] text-[#dbe2f0]',
        className
      )}
    >
      <div className='flex items-center justify-between gap-2 border-b border-white/8 bg-[#171c2b] px-3 py-1.5 text-xs text-[#94a3b8]'>
        <div className='flex min-w-0 items-center gap-2'>
          <span className='truncate font-mono text-xs text-[#cbd5e1]'>
            {title}
          </span>
          {statusBadge && (
            <span
              className={cn(
                'shrink-0 rounded-[4px] px-1.5 py-0.5 font-mono text-[11px] tabular-nums',
                statusTone === 'ok'
                  ? 'bg-emerald-500/18 text-emerald-300'
                  : statusTone === 'error'
                    ? 'bg-rose-500/20 text-rose-300'
                    : 'bg-sky-500/18 text-sky-300'
              )}
            >
              {statusBadge}
            </span>
          )}
        </div>

        <button
          type='button'
          onClick={() => void copyToClipboard(code, `已复制报文 ${title}`)}
          className='inline-flex shrink-0 items-center gap-1 rounded-[4px] px-1.5 py-0.5 text-xs font-medium text-[#60a5fa] transition-colors hover:bg-white/8 hover:text-[#93c5fd]'
        >
          <Copy className='size-3' />
          <span>复制报文</span>
        </button>
      </div>

      <pre
        className={cn(
          'overflow-auto px-3.5 py-2.5 font-mono text-xs leading-[19px] text-[#e2e8f0] tabular-nums',
          maxHeightClassName
        )}
      >
        {code}
      </pre>
    </div>
  )
}
