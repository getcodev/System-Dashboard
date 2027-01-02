import * as React from 'react'
import { toast } from 'sonner'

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

/**
 * Message 全局轻提示（顶部居中 · 对齐 Draft 3.6 Sonner top-center 5 态）
 */
export const appMessage = {
  info(text: string, duration = 3000) {
    return toast.info(text, {
      position: 'top-center',
      duration,
      closeButton: false,
    })
  },
  success(text: string, opts?: { closable?: boolean; duration?: number }) {
    return toast.success(text, {
      position: 'top-center',
      duration: opts?.duration ?? 3000,
      closeButton: opts?.closable ?? false,
    })
  },
  warning(text: string, duration = 3500) {
    return toast.warning(text, {
      position: 'top-center',
      duration,
      closeButton: false,
    })
  },
  error(
    text: string,
    opts?: { code?: string; closable?: boolean; duration?: number }
  ) {
    const content = opts?.code
      ? React.createElement(
          'span',
          { className: 'inline-flex flex-wrap items-center gap-2' },
          React.createElement('span', null, text),
          React.createElement(
            'code',
            {
              className:
                'rounded-[4px] bg-[var(--surface-muted)] px-1.5 py-0.5 font-mono text-[11px] font-normal text-[var(--foreground-tertiary)]',
            },
            opts.code
          )
        )
      : text
    return toast.error(content, {
      position: 'top-center',
      duration: opts?.duration ?? 4500,
      closeButton: opts?.closable ?? true,
    })
  },
  loading(text: string) {
    const id = toast.loading(text, {
      position: 'top-center',
      closeButton: false,
    })
    return {
      id,
      success(nextText: string) {
        toast.success(nextText, {
          id,
          position: 'top-center',
          duration: 3000,
          closeButton: false,
        })
      },
      error(nextText: string) {
        toast.error(nextText, {
          id,
          position: 'top-center',
          duration: 4500,
          closeButton: true,
        })
      },
      dismiss() {
        toast.dismiss(id)
      },
    }
  },
}

/**
 * Notification 系统通知卡片（右上角 · 对齐 Draft 3.6 Sonner top-right 4 态，Error 强制带 trackId）
 */
export const appNotify = {
  info(title: string, description?: string) {
    return toast.info(title, {
      position: 'top-right',
      duration: 4200,
      description,
    })
  },
  success(title: string, description?: string) {
    return toast.success(title, {
      position: 'top-right',
      duration: 4200,
      description,
    })
  },
  warning(title: string, description?: string) {
    return toast.warning(title, {
      position: 'top-right',
      duration: 4800,
      description,
    })
  },
  error(title: string, description?: string, trackId?: string) {
    const tid =
      trackId || `trk_${Math.random().toString(36).slice(2, 10)}`
    const descNode = React.createElement(
      'div',
      { className: 'mt-0.5 space-y-1.5' },
      description
        ? React.createElement(
            'div',
            { className: 'text-xs text-[var(--foreground-tertiary)]' },
            description
          )
        : null,
      React.createElement(
        'div',
        {
          className:
            'flex items-center gap-2 font-mono text-xs text-[var(--foreground-muted)]',
        },
        React.createElement('span', null, `trackId: ${tid}`),
        React.createElement(
          'button',
          {
            type: 'button',
            onClick: () => void copyToClipboard(tid, `已复制 ${tid}`),
            className: 'font-sans text-xs text-primary hover:underline',
          },
          '复制'
        )
      )
    )
    return toast.error(title, {
      position: 'top-right',
      duration: 6000,
      description: descNode,
    })
  },
}
