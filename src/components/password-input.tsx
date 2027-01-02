import * as React from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Input, type InputProps } from './ui/input'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from './ui/tooltip'

type PasswordInputProps = Omit<InputProps, 'type'> & {
  ref?: React.Ref<HTMLInputElement>
  leadingIcon?: React.ReactNode
  onCapsLockChange?: (active: boolean) => void
}

export function PasswordInput({
  className,
  disabled,
  size = 'default',
  leadingIcon,
  onCapsLockChange,
  onKeyDown,
  onKeyUp,
  ref,
  ...props
}: PasswordInputProps) {
  const [showPassword, setShowPassword] = React.useState(false)

  const handleKeyEvent = (
    e: React.KeyboardEvent<HTMLInputElement>,
    cb?: React.KeyboardEventHandler<HTMLInputElement>
  ) => {
    if (onCapsLockChange && typeof e.getModifierState === 'function') {
      onCapsLockChange(e.getModifierState('CapsLock'))
    }
    cb?.(e)
  }

  return (
    <div className='relative flex w-full items-center'>
      {leadingIcon && (
        <span
          aria-hidden='true'
          className='pointer-events-none absolute start-3 text-[var(--foreground-muted)]'
        >
          {leadingIcon}
        </span>
      )}
      <Input
        type={showPassword ? 'text' : 'password'}
        size={size}
        ref={ref}
        disabled={disabled}
        onKeyDown={(e) => handleKeyEvent(e, onKeyDown)}
        onKeyUp={(e) => handleKeyEvent(e, onKeyUp)}
        className={cn(leadingIcon && 'ps-9', 'pe-9', className)}
        {...props}
      />
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type='button'
            disabled={disabled}
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? '隐藏密码' : '显示密码'}
            className='absolute end-1.5 inline-grid size-7 place-items-center rounded-[6px] text-[var(--foreground-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-foreground disabled:pointer-events-none'
          >
            {showPassword ? (
              <EyeOff className='size-4' />
            ) : (
              <Eye className='size-4' />
            )}
          </button>
        </TooltipTrigger>
        <TooltipContent>{showPassword ? '隐藏密码' : '显隐密码'}</TooltipContent>
      </Tooltip>
    </div>
  )
}
