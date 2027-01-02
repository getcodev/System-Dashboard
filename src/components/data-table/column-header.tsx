import { type Column, type RowData } from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ChevronsUpDown, EyeOff } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { type DataTableFeatures } from './features'

type DataTableColumnHeaderProps<
  TData extends RowData,
  TValue,
> = React.HTMLAttributes<HTMLDivElement> & {
  column: Column<DataTableFeatures, TData, TValue>
  title: string
  align?: 'left' | 'right'
}

export function DataTableColumnHeader<TData extends RowData, TValue>({
  column,
  title,
  align = 'left',
  className,
}: DataTableColumnHeaderProps<TData, TValue>) {
  if (!column.getCanSort()) {
    return (
      <div
        className={cn(
          'text-[13px] font-medium',
          align === 'right' && 'text-end',
          className
        )}
      >
        {title}
      </div>
    )
  }

  return (
    <div
      className={cn(
        'flex items-center',
        align === 'right' && 'justify-end',
        className
      )}
    >
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <button
            type='button'
            className='inline-flex items-center gap-1 rounded-[4px] py-0.5 text-[13px] font-medium text-[var(--foreground-tertiary)] transition-colors outline-none select-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-[var(--ring)] data-[state=open]:text-foreground'
          >
            <span>{title}</span>
            {column.getIsSorted() === 'desc' ? (
              <ArrowDown className='size-3.5 text-primary' />
            ) : column.getIsSorted() === 'asc' ? (
              <ArrowUp className='size-3.5 text-primary' />
            ) : (
              <ChevronsUpDown className='size-3.5 opacity-60' />
            )}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align={align === 'right' ? 'end' : 'start'}>
          <DropdownMenuItem onClick={() => column.toggleSorting(false)}>
            <ArrowUp className='size-3.5' />
            升序排列
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => column.toggleSorting(true)}>
            <ArrowDown className='size-3.5' />
            降序排列
          </DropdownMenuItem>
          {column.getCanHide() && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => column.toggleVisibility(false)}>
                <EyeOff className='size-3.5' />
                隐藏此列
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
