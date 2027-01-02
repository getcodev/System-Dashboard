import { Moon, Sun } from 'lucide-react'
import { useTheme } from '@/context/theme-provider'
import { cn } from '@/lib/utils'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

export function ThemeSwitch({ className }: { className?: string }) {
  const { resolvedTheme, toggleTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type='button'
          onClick={toggleTheme}
          aria-label='切换明暗主题'
          className={cn(
            'inline-grid size-[34px] place-items-center rounded-[8px] text-[var(--foreground-tertiary)] transition-[color,background-color,transform] duration-150 hover:bg-[var(--surface-hover)] hover:text-foreground active:scale-[0.94]',
            className
          )}
        >
          {isDark ? (
            <Sun className='size-[17px] stroke-[1.7]' />
          ) : (
            <Moon className='size-[17px] stroke-[1.7]' />
          )}
        </button>
      </TooltipTrigger>
      <TooltipContent>切换主题</TooltipContent>
    </Tooltip>
  )
}
