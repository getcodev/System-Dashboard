import { Loader2, X } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { StatusIcon, type StatusIconTone } from '@/components/ui/status-icon'

export type AppMessageKind = 'info' | 'success' | 'warning' | 'error' | 'loading'

export interface AppMessageOptions {
  code?: string
  actionText?: string
  onAction?: () => void
  duration?: number
  closable?: boolean
  stack?: boolean
  theme?: 'default' | 'light'
  id?: string | number
}

export interface NotifyAction {
  label: string
  onClick?: () => void
  muted?: boolean
}

export interface AppNotifyOptions {
  trackId?: string
  actions?: NotifyAction[]
  duration?: number
  theme?: 'default' | 'light'
}

export async function copyToClipboard(text: string, successTip?: string) {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    ta.remove()
  }
  if (successTip) {
    appMessage.success(successTip)
  }
}

function normalizeMsgOpts(
  optsOrDuration?: number | AppMessageOptions,
  fallbackDuration = 3200
): AppMessageOptions {
  if (typeof optsOrDuration === 'number') {
    return { duration: optsOrDuration }
  }
  return {
    duration: fallbackDuration,
    ...optsOrDuration,
  }
}

const LIGHT_MSG_VARIANT: Record<Exclude<AppMessageKind, 'loading'>, string> = {
  info: 'border-[color-mix(in_srgb,var(--primary)_28%,var(--surface))] bg-[color-mix(in_srgb,var(--primary)_11%,var(--surface))] text-foreground shadow-[0_4px_12px_rgba(15,23,42,0.06)]',
  success:
    'border-[var(--success-border)] bg-[var(--success-bg)] text-foreground shadow-[0_4px_12px_rgba(15,23,42,0.06)]',
  warning:
    'border-[var(--warning-border)] bg-[var(--warning-bg)] text-foreground shadow-[0_4px_12px_rgba(15,23,42,0.06)]',
  error:
    'border-[var(--danger-border)] bg-[var(--danger-bg)] text-foreground shadow-[0_4px_12px_rgba(15,23,42,0.06)]',
}

const MSG_ICON_TONE: Record<Exclude<AppMessageKind, 'loading'>, StatusIconTone> = {
  info: 'primary',
  success: 'success',
  warning: 'warning',
  error: 'error',
}

function renderMessageToast(
  toastId: string | number,
  kind: AppMessageKind,
  text: string,
  opts: AppMessageOptions
) {
  const isLight = opts.theme === 'light' && kind !== 'loading'
  const closable = opts.closable ?? kind !== 'loading'

  return (
    <div
      role='status'
      data-slot='app-message'
      data-kind={kind}
      data-variant={isLight ? 'light' : 'default'}
      className={cn(
        'pointer-events-auto inline-flex max-w-[min(560px,calc(100vw-32px))] items-center gap-2 rounded-[6px] px-3 py-2 text-[14px] leading-5 font-medium transition-all',
        isLight
          ? cn('border', LIGHT_MSG_VARIANT[kind])
          : 'border-0 bg-[#ffffff] text-[#1c1f23] shadow-[0_0_1px_rgba(0,0,0,0.26),0_4px_14px_rgba(0,0,0,0.1)] dark:bg-[#232734] dark:text-[#f1f4f9] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.12),0_8px_22px_rgba(0,0,0,0.52)]'
      )}
    >
      <span className='grid shrink-0 place-items-center'>
        {kind === 'loading' ? (
          <Loader2 className='size-[15px] animate-spin text-primary' />
        ) : (
          <StatusIcon tone={MSG_ICON_TONE[kind]} size={16} />
        )}
      </span>

      <span className='min-w-0 flex-1 break-words'>{text}</span>

      {opts.code && (
        <code className='shrink-0 rounded-[4px] border border-[var(--row-border)] bg-[var(--surface-muted)] px-1.5 py-[1px] font-mono text-[11px] font-normal text-[var(--foreground-tertiary)] tabular-nums'>
          {opts.code}
        </code>
      )}

      {opts.actionText && (
        <button
          type='button'
          onClick={() => {
            opts.onAction?.()
            toast.dismiss(toastId)
          }}
          className='ms-1 shrink-0 rounded-[4px] px-1.5 py-[1px] text-[13px] leading-5 font-medium text-primary transition-colors hover:bg-[var(--primary-subtle)]'
        >
          {opts.actionText}
        </button>
      )}

      {closable && (
        <button
          type='button'
          aria-label='关闭提示'
          onClick={() => toast.dismiss(toastId)}
          className='ms-0.5 inline-grid size-5 shrink-0 place-items-center rounded-[4px] text-[#6b7075] transition-colors hover:bg-[var(--surface-hover)] hover:text-foreground dark:text-[#9ba5b7]'
        >
          <X className='size-3.5 stroke-[1.75]' />
        </button>
      )}
    </div>
  )
}

function dispatchMessage(
  kind: AppMessageKind,
  text: string,
  opts: AppMessageOptions
) {
  const toasterId = opts.stack ? 'message-stack' : undefined
  return toast.custom((id) => renderMessageToast(id, kind, text, opts), {
    id: opts.id,
    toasterId,
    duration:
      kind === 'loading'
        ? Number.POSITIVE_INFINITY
        : (opts.duration ?? (kind === 'error' ? 4500 : 3200)),
  })
}

export const appMessage = {
  info(text: string, optsOrDuration?: number | AppMessageOptions) {
    return dispatchMessage('info', text, normalizeMsgOpts(optsOrDuration, 3200))
  },
  success(text: string, optsOrDuration?: number | AppMessageOptions) {
    return dispatchMessage(
      'success',
      text,
      normalizeMsgOpts(optsOrDuration, 3200)
    )
  },
  warning(text: string, optsOrDuration?: number | AppMessageOptions) {
    return dispatchMessage(
      'warning',
      text,
      normalizeMsgOpts(optsOrDuration, 3600)
    )
  },
  error(text: string, optsOrDuration?: number | AppMessageOptions) {
    return dispatchMessage(
      'error',
      text,
      normalizeMsgOpts(optsOrDuration, 4500)
    )
  },
  loading(text: string, opts?: Omit<AppMessageOptions, 'duration'>) {
    const toasterId = opts?.stack ? 'message-stack' : undefined
    const id = dispatchMessage('loading', text, { ...opts })

    const update = (
      nextKind: Exclude<AppMessageKind, 'loading'>,
      nextText: string,
      codeOrOpts?: string | AppMessageOptions
    ) => {
      const merged: AppMessageOptions =
        typeof codeOrOpts === 'string'
          ? { code: codeOrOpts }
          : { ...codeOrOpts }
      return toast.custom(
        (tid) =>
          renderMessageToast(tid, nextKind, nextText, {
            ...opts,
            ...merged,
            closable: merged.closable ?? true,
          }),
        {
          id,
          toasterId,
          duration: merged.duration ?? (nextKind === 'error' ? 4500 : 3000),
        }
      )
    }

    return {
      id,
      update,
      success(nextText: string, nextOpts?: AppMessageOptions) {
        return update('success', nextText, nextOpts)
      },
      error(nextText: string, codeOrOpts?: string | AppMessageOptions) {
        return update('error', nextText, codeOrOpts)
      },
      warning(nextText: string, nextOpts?: AppMessageOptions) {
        return update('warning', nextText, nextOpts)
      },
      dismiss() {
        toast.dismiss(id)
      },
    }
  },
}

type NotifyKind = 'info' | 'success' | 'warning' | 'danger'

const NOTIFY_ICON_TONE: Record<NotifyKind, StatusIconTone> = {
  info: 'primary',
  success: 'success',
  warning: 'warning',
  danger: 'danger',
}

const LIGHT_NOTIFY_VARIANT: Record<NotifyKind, string> = {
  info: 'border-[color-mix(in_srgb,var(--primary)_26%,var(--surface))] bg-[color-mix(in_srgb,var(--primary)_10%,var(--surface))]',
  success: 'border-[var(--success-border)] bg-[var(--success-bg)]',
  warning: 'border-[var(--warning-border)] bg-[var(--warning-bg)]',
  danger: 'border-[var(--danger-border)] bg-[var(--danger-bg)]',
}

function dispatchNotify(
  kind: NotifyKind,
  title: string,
  description?: string,
  opts?: AppNotifyOptions
) {
  const isError = kind === 'danger'
  const trackId = isError
    ? opts?.trackId || `trk_${Math.random().toString(36).slice(2, 10)}`
    : opts?.trackId
  const isLight = opts?.theme === 'light'

  return toast.custom(
    (id) => (
      <div
        role='region'
        aria-label={title}
        data-slot='app-notify'
        data-kind={kind}
        className={cn(
          'pointer-events-auto relative flex w-[364px] items-start gap-3 rounded-[10px] border px-4 py-3.5 pe-9 shadow-[var(--shadow-dropdown)]',
          isLight
            ? LIGHT_NOTIFY_VARIANT[kind]
            : 'border-[var(--surface-border)] bg-[var(--overlay)]'
        )}
      >
        <StatusIcon
          tone={NOTIFY_ICON_TONE[kind]}
          size={18}
          className='mt-0.5 shrink-0'
        />

        <div className='min-w-0 flex-1'>
          <div className='text-[13px] leading-5 font-medium text-[var(--foreground-strong)]'>
            {title}
          </div>
          {description && (
            <div className='mt-0.5 text-xs leading-[18px] text-[var(--foreground-tertiary)]'>
              {description}
            </div>
          )}

          {opts?.actions && opts.actions.length > 0 && (
            <div className='mt-2 flex flex-wrap items-center gap-3'>
              {opts.actions.map((act, idx) => (
                <button
                  key={`${act.label}-${idx}`}
                  type='button'
                  onClick={() => {
                    act.onClick?.()
                    toast.dismiss(id)
                  }}
                  className={cn(
                    'text-xs font-medium transition-colors hover:underline',
                    act.muted
                      ? 'text-[var(--foreground-tertiary)] hover:text-foreground'
                      : 'text-primary'
                  )}
                >
                  {act.label}
                </button>
              ))}
            </div>
          )}

          {trackId && (
            <div className='mt-1.5 flex items-center gap-2 font-mono text-xs text-[var(--foreground-muted)] tabular-nums'>
              <span>trackId: {trackId}</span>
              <button
                type='button'
                onClick={() =>
                  void copyToClipboard(trackId, `已复制追踪号 ${trackId}`)
                }
                className='font-sans text-xs font-medium text-primary hover:underline'
              >
                复制
              </button>
            </div>
          )}
        </div>

        <button
          type='button'
          aria-label='关闭通知卡片'
          onClick={() => toast.dismiss(id)}
          className='absolute top-2.5 end-2.5 inline-grid size-6 place-items-center rounded-[6px] text-[var(--foreground-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-foreground'
        >
          <X className='size-3.5 stroke-[1.75]' />
        </button>
      </div>
    ),
    {
      toasterId: 'notify',
      duration: opts?.duration ?? (isError ? 6000 : 4200),
    }
  )
}

export const appNotify = {
  info(title: string, description?: string, opts?: AppNotifyOptions) {
    return dispatchNotify('info', title, description, opts)
  },
  success(title: string, description?: string, opts?: AppNotifyOptions) {
    return dispatchNotify('success', title, description, opts)
  },
  warning(title: string, description?: string, opts?: AppNotifyOptions) {
    return dispatchNotify('warning', title, description, {
      duration: 4800,
      ...opts,
    })
  },
  error(
    title: string,
    description?: string,
    optsOrTrackId?: string | AppNotifyOptions
  ) {
    const opts: AppNotifyOptions =
      typeof optsOrTrackId === 'string'
        ? { trackId: optsOrTrackId }
        : { ...optsOrTrackId }
    return dispatchNotify('danger', title, description, opts)
  },
  danger(
    title: string,
    description?: string,
    optsOrTrackId?: string | AppNotifyOptions
  ) {
    const opts: AppNotifyOptions =
      typeof optsOrTrackId === 'string'
        ? { trackId: optsOrTrackId }
        : { ...optsOrTrackId }
    return dispatchNotify('danger', title, description, opts)
  },
}
