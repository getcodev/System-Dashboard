import * as React from 'react'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { StatusIcon } from '@/components/ui/status-icon'

export function Popconfirm({
  title,
  description,
  confirmText = '确认',
  cancelText = '取消',
  variant = 'default',
  onConfirm,
  children,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  confirmText?: string
  cancelText?: string
  variant?: 'default' | 'destructive'
  onConfirm: () => void | Promise<void>
  children: React.ReactNode
}) {
  const [open, setOpen] = React.useState(false)
  const [loading, setLoading] = React.useState(false)

  const handleOk = async () => {
    setLoading(true)
    try {
      await onConfirm()
      setOpen(false)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent align='end' className='w-[276px] p-3.5'>
        <div className='flex items-start gap-2.5 text-[13px] leading-[20px]'>
          <StatusIcon
            tone={variant === 'destructive' ? 'danger' : 'warning'}
            size={17}
            className='mt-0.5'
          />
          <div className='min-w-0 flex-1'>
            <div className='font-medium text-foreground'>{title}</div>
            {description && (
              <div className='mt-0.5 text-xs leading-[18px] text-[var(--foreground-tertiary)]'>
                {description}
              </div>
            )}
          </div>
        </div>
        <div className='mt-3 flex justify-end gap-2'>
          <Button
            type='button'
            variant='outline'
            size='xs'
            onClick={() => setOpen(false)}
          >
            {cancelText}
          </Button>
          <Button
            type='button'
            variant={variant === 'destructive' ? 'destructive' : 'default'}
            size='xs'
            loading={loading}
            onClick={() => void handleOk()}
          >
            {confirmText}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
