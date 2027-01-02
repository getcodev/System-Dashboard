import { SearchIcon } from 'lucide-react'
import { useSearch } from '@/context/search-provider'
import { cn } from '@/lib/utils'

export function Search({
  className = '',
  placeholder = '搜索菜单与命令...',
  ...props
}: React.ComponentProps<'button'> & { placeholder?: string }) {
  const { setOpen } = useSearch()
  return (
    <button
      type='button'
      {...props}
      onClick={() => setOpen(true)}
      aria-label={`${placeholder}（Ctrl K）`}
      aria-keyshortcuts='Meta+K Control+K'
      className={cn(
        'me-1 inline-flex size-8 items-center justify-center gap-2 rounded-[8px] border border-[var(--surface-border)] bg-[var(--surface-muted)] px-0 text-[13px] leading-[20px] whitespace-nowrap text-[var(--foreground-muted)] transition-[border-color,background-color,color] duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--surface)] hover:text-[var(--foreground-secondary)] md:h-[34px] md:w-[236px] md:justify-start md:ps-3 md:pe-2',
        className
      )}
    >
      <SearchIcon
        aria-hidden='true'
        className='size-[15px] shrink-0 stroke-[1.7]'
      />
      <span className='hidden flex-1 truncate text-start md:inline'>
        {placeholder}
      </span>
      <kbd className='hidden rounded-[4px] border border-[var(--surface-border)] bg-[var(--surface)] px-1.5 font-mono text-[11px] leading-[18px] text-[var(--foreground-tertiary)] md:inline-block'>
        Ctrl K
      </kbd>
    </button>
  )
}
