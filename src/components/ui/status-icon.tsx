import * as React from 'react'
import { cn } from '@/lib/utils'

export type StatusIconTone =
  | 'success'
  | 'info'
  | 'primary'
  | 'warning'
  | 'error'
  | 'danger'

const TONE_COLOR_CLASS: Record<StatusIconTone, string> = {
  success: 'text-[#3BB346]',
  info: 'text-primary',
  primary: 'text-primary',
  warning: 'text-[#FC8800]',
  error: 'text-[#F93920]',
  danger: 'text-[#F93920]',
}

export interface StatusIconProps extends React.SVGProps<SVGSVGElement> {
  tone?: StatusIconTone
  size?: number
}

/**
 * Draft 3.8 Semi Design 风格高对比实心几何负形状态图标
 * 专用于 Message / Notification / SystemBanner / Alert / Popconfirm，与线性导航图标层级分离，
 * 并通过圆勾 / 圆 i / 圆角三角 ! / 圆 ! 兼顾色觉无障碍形状区分。
 */
export function StatusIcon({
  tone = 'info',
  size = 17,
  className,
  ...props
}: StatusIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      aria-hidden='true'
      data-slot='status-icon'
      data-tone={tone}
      className={cn('block shrink-0', TONE_COLOR_CLASS[tone], className)}
      {...props}
    >
      {tone === 'success' && (
        <>
          <circle cx='12' cy='12' r='10' fill='currentColor' />
          <path
            d='m8.1 12.3 2.55 2.55 5.35-5.45'
            fill='none'
            stroke='#ffffff'
            strokeWidth='2.25'
            strokeLinecap='round'
            strokeLinejoin='round'
          />
        </>
      )}
      {(tone === 'info' || tone === 'primary') && (
        <>
          <circle cx='12' cy='12' r='10' fill='currentColor' />
          <path
            d='M12 11.1v5.1'
            fill='none'
            stroke='#ffffff'
            strokeWidth='2.25'
            strokeLinecap='round'
          />
          <circle cx='12' cy='7.5' r='1.3' fill='#ffffff' />
        </>
      )}
      {tone === 'warning' && (
        <>
          <path
            d='M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z'
            fill='currentColor'
          />
          <path
            d='M12 8.9v4.5'
            fill='none'
            stroke='#ffffff'
            strokeWidth='2.25'
            strokeLinecap='round'
          />
          <circle cx='12' cy='16.8' r='1.3' fill='#ffffff' />
        </>
      )}
      {(tone === 'error' || tone === 'danger') && (
        <>
          <circle cx='12' cy='12' r='10' fill='currentColor' />
          <path
            d='M12 7.5v5.3'
            fill='none'
            stroke='#ffffff'
            strokeWidth='2.25'
            strokeLinecap='round'
          />
          <circle cx='12' cy='16.4' r='1.3' fill='#ffffff' />
        </>
      )}
    </svg>
  )
}
