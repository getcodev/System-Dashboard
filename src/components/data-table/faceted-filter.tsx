import * as React from 'react'
import { type Column, type RowData } from '@tanstack/react-table'
import { Check, CirclePlus } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { type DataTableFeatures } from './features'

export type FacetedOption = {
  label: string
  value: string
  icon?: React.ComponentType<{ className?: string }>
}

type DataTableFacetedFilterProps<TData extends RowData, TValue> = {
  column?: Column<DataTableFeatures, TData, TValue>
  title?: string
  options: FacetedOption[]
}

export function DataTableFacetedFilter<TData extends RowData, TValue>({
  column,
  title,
  options,
}: DataTableFacetedFilterProps<TData, TValue>) {
  const facets = column?.getFacetedUniqueValues()
  const rawVal = column?.getFilterValue()
  const selectedValues = new Set(
    Array.isArray(rawVal)
      ? (rawVal as string[])
      : typeof rawVal === 'string' && rawVal
        ? [rawVal]
        : []
  )
  const isActive = selectedValues.size > 0

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type='button'
          className={cn(
            'inline-flex h-8 items-center gap-1.5 rounded-[6px] border px-2.5 text-[13px] leading-5 font-normal whitespace-nowrap transition-[border-color,background-color,color] duration-150 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
            isActive
              ? 'border-solid border-[var(--primary-light-7)] bg-[var(--primary-subtle)] text-primary'
              : 'border-dashed border-[var(--border-dashed)] bg-[var(--surface)] text-[var(--foreground-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]'
          )}
        >
          <CirclePlus className='size-3.5 shrink-0' />
          <span>{title}</span>
          {isActive && (
            <>
              <span
                aria-hidden='true'
                className='mx-0.5 h-3.5 w-px bg-[var(--border-strong)]'
              />
              {selectedValues.size > 2 ? (
                <span className='inline-flex h-5 items-center rounded-[4px] bg-[var(--surface)] px-1.5 text-xs text-foreground'>
                  {selectedValues.size} 项
                </span>
              ) : (
                <span className='flex items-center gap-1'>
                  {options
                    .filter((opt) => selectedValues.has(opt.value))
                    .map((opt) => (
                      <span
                        key={opt.value}
                        className='inline-flex h-5 items-center rounded-[4px] bg-[var(--surface)] px-1.5 text-xs text-foreground'
                      >
                        {opt.label}
                      </span>
                    ))}
                </span>
              )}
            </>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className='w-52 p-0' align='start'>
        <Command>
          <CommandInput placeholder={`筛选${title}...`} />
          <CommandList>
            <CommandEmpty>无匹配筛选项</CommandEmpty>
            <CommandGroup>
              {options.map((option) => {
                const isSelected = selectedValues.has(option.value)
                return (
                  <CommandItem
                    key={option.value}
                    onSelect={() => {
                      const next = new Set(selectedValues)
                      if (isSelected) {
                        next.delete(option.value)
                      } else {
                        next.add(option.value)
                      }
                      const filterValues = Array.from(next)
                      column?.setFilterValue(
                        filterValues.length ? filterValues : undefined
                      )
                    }}
                  >
                    <div
                      className={cn(
                        'flex size-4 items-center justify-center rounded-[4px] border',
                        isSelected
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-[var(--border-strong)] bg-[var(--surface)] [&_svg]:invisible'
                      )}
                    >
                      <Check className='size-3 text-white' />
                    </div>
                    {option.icon && (
                      <option.icon className='size-3.5 text-[var(--foreground-tertiary)]' />
                    )}
                    <span className='text-[13px]'>{option.label}</span>
                    {facets?.get(option.value) !== undefined && (
                      <span className='ms-auto font-mono text-xs text-[var(--foreground-muted)] tabular-nums'>
                        {facets.get(option.value)}
                      </span>
                    )}
                  </CommandItem>
                )
              })}
            </CommandGroup>
            {isActive && (
              <>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem
                    onSelect={() => column?.setFilterValue(undefined)}
                    className='justify-center text-center text-xs text-[var(--foreground-tertiary)]'
                  >
                    清空此项筛选
                  </CommandItem>
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
