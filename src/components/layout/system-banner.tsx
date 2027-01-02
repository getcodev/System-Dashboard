import { Link } from '@tanstack/react-router'
import { ChevronRight, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  type SystemBannerKind,
  useSystemBannerStore,
} from '@/stores/system-banner-store'
import { StatusIcon, type StatusIconTone } from '@/components/ui/status-icon'

const BANNER_SURFACE: Record<SystemBannerKind, string> = {
  info: 'border-[var(--primary-light-8)] bg-[var(--primary-subtle)]',
  success: 'border-[var(--success-border)] bg-[var(--success-bg)]',
  warning: 'border-[var(--warning-border)] bg-[var(--warning-bg)]',
  danger: 'border-[var(--danger-border)] bg-[var(--danger-bg)]',
}

const BANNER_ACT_COLOR: Record<SystemBannerKind, string> = {
  info: 'text-primary',
  success: 'text-[var(--success-fg)]',
  warning: 'text-[var(--warning-fg)]',
  danger: 'text-[var(--danger-fg)]',
}

const BANNER_ICON_TONE: Record<SystemBannerKind, StatusIconTone> = {
  info: 'primary',
  success: 'success',
  warning: 'warning',
  danger: 'danger',
}

export function SystemBanner() {
  const banner = useSystemBannerStore((s) => s.banner)
  const dismissBanner = useSystemBannerStore((s) => s.dismissBanner)

  if (!banner) return null

  return (
    <div
      role='region'
      aria-label='系统级通栏通知'
      className={cn(
        'sticky top-14 z-[19] flex min-h-10 w-full items-center justify-center border-b px-5 py-2 pe-10 text-[13px] leading-5 text-foreground backdrop-blur-sm transition-colors',
        BANNER_SURFACE[banner.kind]
      )}
    >
      <div className='flex min-w-0 flex-wrap items-center justify-center gap-2'>
        <StatusIcon tone={BANNER_ICON_TONE[banner.kind]} size={17} />
        <span className='text-foreground'>{banner.text}</span>
        {banner.actionText &&
          (banner.actionUrl ? (
            <Link
              to={banner.actionUrl}
              onClick={() => banner.onAction?.()}
              className={cn(
                'inline-flex items-center gap-0.5 font-medium whitespace-nowrap hover:underline',
                BANNER_ACT_COLOR[banner.kind]
              )}
            >
              {banner.actionText}
              <ChevronRight className='size-3.5 stroke-[1.75]' />
            </Link>
          ) : (
            <button
              type='button'
              onClick={() => banner.onAction?.()}
              className={cn(
                'inline-flex items-center gap-0.5 font-medium whitespace-nowrap hover:underline',
                BANNER_ACT_COLOR[banner.kind]
              )}
            >
              {banner.actionText}
              <ChevronRight className='size-3.5 stroke-[1.75]' />
            </button>
          ))}
      </div>

      <button
        type='button'
        onClick={dismissBanner}
        aria-label='关闭系统通栏横幅'
        className='absolute top-1/2 end-2.5 inline-grid size-[26px] -translate-y-1/2 place-items-center rounded-[6px] text-[var(--foreground-tertiary)] transition-colors hover:bg-black/5 hover:text-foreground dark:hover:bg-white/10'
      >
        <X className='size-3.5 stroke-[1.75]' />
      </button>
    </div>
  )
}
