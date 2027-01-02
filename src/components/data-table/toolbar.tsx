import { useEffect, useRef, useState } from 'react'
import { type ReactTable, type RowData } from '@tanstack/react-table'
import { Search as SearchIcon, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DataTableFacetedFilter, type FacetedOption } from './faceted-filter'
import { type DataTableFeatures } from './features'

export interface StatusTabOption {
  value: string
  label: string
  count: number
  dotColor?: string
}

export function DataTableStatusTabs({
  options,
  value,
  onChange,
  ariaLabel = '状态快筛',
}: {
  options: StatusTabOption[]
  value: string
  onChange: (next: string) => void
  ariaLabel?: string
}) {
  return (
    <div
      role='group'
      aria-label={ariaLabel}
      className='inline-flex min-h-8 flex-wrap items-center rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-0.5'
    >
      {options.map((item) => {
        const active = value === item.value
        return (
          <button
            key={item.value}
            type='button'
            aria-pressed={active}
            onClick={() => onChange(item.value)}
            className={cn(
              'inline-flex h-7 items-center gap-1.5 rounded-[6px] px-3 text-[13px] whitespace-nowrap transition-[color,background-color,box-shadow] duration-150',
              active
                ? 'bg-[var(--surface)] font-medium text-foreground shadow-[0_1px_2px_rgba(15,23,42,0.07)]'
                : 'font-normal text-[var(--foreground-tertiary)] hover:text-foreground'
            )}
          >
            {item.dotColor && (
              <span
                aria-hidden='true'
                className='size-1.5 shrink-0 rounded-full'
                style={{ backgroundColor: item.dotColor }}
              />
            )}
            <span>{item.label}</span>
            <b
              className={cn(
                'font-mono text-xs tabular-nums',
                active
                  ? 'font-medium text-primary'
                  : 'font-normal text-[var(--foreground-muted)]'
              )}
            >
              {item.count}
            </b>
          </button>
        )
      })}
    </div>
  )
}

export type DataTableFilterCardProps<TData extends RowData> = {
  table: ReactTable<DataTableFeatures, TData>
  searchPlaceholder?: string
  searchKey?: string
  filters?: {
    columnId: string
    title: string
    options: FacetedOption[]
  }[]
  statusTabs?: {
    columnId: string
    allValue?: string
    options: StatusTabOption[]
  }
  extraLeft?: React.ReactNode
  extraRight?: React.ReactNode
  onResetExtra?: () => void
  hasExtraFilter?: boolean
  enableSlashShortcut?: boolean
}

const hasText = (val: unknown) =>
  typeof val === 'string' && val.trim() !== ''

export function DataTableFilterCard<TData extends RowData>({
  table,
  searchPlaceholder = '搜索企业、编号、@账号...',
  searchKey,
  filters = [],
  statusTabs,
  extraLeft,
  extraRight,
  onResetExtra,
  hasExtraFilter = false,
  enableSlashShortcut = true,
}: DataTableFilterCardProps<TData>) {
  const inputRef = useRef<HTMLInputElement>(null)
  const debounceRef = useRef<number | null>(null)

  const externalQuery = searchKey
    ? ((table.getColumn(searchKey)?.getFilterValue() as string) ?? '')
    : (table.state.globalFilter ?? '')

  const [localQuery, setLocalQuery] = useState(externalQuery)

  useEffect(() => {
    setLocalQuery(externalQuery)
  }, [externalQuery])

  useEffect(() => {
    if (!enableSlashShortcut) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !/INPUT|TEXTAREA|SELECT/.test(
          (document.activeElement as HTMLElement | null)?.tagName ?? ''
        ) &&
        !document.querySelector('[data-slot="dialog-content"], [data-slot="sheet-content"]')
      ) {
        e.preventDefault()
        inputRef.current?.focus()
        inputRef.current?.select()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [enableSlashShortcut])

  useEffect(() => {
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current)
    }
  }, [])

  const commitQuery = (val: string) => {
    if (searchKey) {
      table.getColumn(searchKey)?.setFilterValue(val || undefined)
    } else {
      table.setGlobalFilter(val)
    }
  }

  const handleInputChange = (val: string) => {
    setLocalQuery(val)
    if (debounceRef.current) window.clearTimeout(debounceRef.current)
    debounceRef.current = window.setTimeout(() => {
      commitQuery(val.trim())
    }, 260)
  }

  const handleClearQuery = () => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current)
    setLocalQuery('')
    commitQuery('')
    inputRef.current?.focus()
  }

  const handleResetAll = () => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current)
    setLocalQuery('')
    table.resetColumnFilters()
    table.setGlobalFilter('')
    onResetExtra?.()
  }

  const { columnFilters, globalFilter } = table.state
  const isFiltered =
    hasExtraFilter ||
    hasText(localQuery) ||
    columnFilters.some(({ value }) =>
      Array.isArray(value) ? value.length > 0 : hasText(value)
    ) ||
    hasText(globalFilter)

  // Compute current statusTab value
  let currentStatusValue = statusTabs?.allValue ?? 'all'
  if (statusTabs) {
    const raw = table.getColumn(statusTabs.columnId)?.getFilterValue()
    if (Array.isArray(raw) && raw.length === 1) {
      currentStatusValue = String(raw[0])
    } else if (typeof raw === 'string' && raw) {
      currentStatusValue = raw
    }
  }

  return (
    <div
      role='search'
      aria-label='列表检索与状态快筛'
      className='flex flex-wrap items-center justify-between gap-2.5 rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] px-4 py-3 shadow-[var(--shadow-card)]'
    >
      <div className='flex min-w-0 flex-wrap items-center gap-2 max-sm:w-full'>
        <div className='relative flex w-[244px] items-center max-sm:w-full'>
          <SearchIcon
            aria-hidden='true'
            className='pointer-events-none absolute start-2.5 size-3.5 text-[var(--foreground-muted)]'
          />
          <Input
            ref={inputRef}
            size='sm'
            value={localQuery}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder={searchPlaceholder}
            className='ps-8 pe-7'
          />
          {localQuery ? (
            <button
              type='button'
              onClick={handleClearQuery}
              aria-label='清空搜索'
              className='absolute end-1.5 inline-grid size-5 place-items-center rounded-[4px] text-[var(--foreground-muted)] hover:bg-[var(--surface-hover)] hover:text-foreground'
            >
              <X className='size-3' />
            </button>
          ) : (
            <span
              aria-hidden='true'
              className='pointer-events-none absolute end-1.5 inline-grid h-[18px] min-w-5 place-items-center rounded-[4px] border border-[var(--surface-border)] bg-[var(--surface-muted)] px-1 font-mono text-[11px] leading-none text-[var(--foreground-muted)]'
            >
              /
            </span>
          )}
        </div>

        <div className='flex flex-wrap items-center gap-2'>
          {filters.map((f) => {
            const col = table.getColumn(f.columnId)
            if (!col) return null
            return (
              <DataTableFacetedFilter
                key={f.columnId}
                column={col}
                title={f.title}
                options={f.options}
              />
            )
          })}
          {extraLeft}
          {isFiltered && (
            <Button
              type='button'
              variant='ghost'
              size='sm'
              onClick={handleResetAll}
              className='px-2.5'
            >
              重置
              <X className='size-3.5' />
            </Button>
          )}
        </div>
      </div>

      {statusTabs && (
        <DataTableStatusTabs
          options={statusTabs.options}
          value={currentStatusValue}
          onChange={(val) => {
            const allVal = statusTabs.allValue ?? 'all'
            table
              .getColumn(statusTabs.columnId)
              ?.setFilterValue(val === allVal ? undefined : [val])
          }}
        />
      )}
      {extraRight}
    </div>
  )
}

export { DataTableFilterCard as DataTableToolbar }
