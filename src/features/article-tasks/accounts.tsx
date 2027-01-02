import { useMemo, useState } from 'react'
import {
  type ColumnDef,
  type ColumnFiltersState,
  type PaginationState,
  type SortingState,
  useTable,
} from '@tanstack/react-table'
import { BellRing, SlidersHorizontal } from 'lucide-react'
import { appMessage, appNotify } from '@/lib/feedback'
import {
  type PlatformBoundAccountItem,
  useMockStore,
} from '@/mocks/mock-db'
import { SELF_MEDIA_PLATFORMS } from '@/mocks/platforms'
import { NumberStepper } from '@/components/biz'
import {
  type DataTableFeatures,
  dataTableFeatures,
  DataTableFilterCard,
  DataTablePanel,
} from '@/components/data-table'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Switch } from '@/components/ui/switch'

export function PlatformAccountsInspection() {
  const accounts = useMockStore((s) => s.platformAccounts)
  const updateLimit = useMockStore((s) => s.updatePlatformAccountLimit)
  const toggleAccount = useMockStore((s) => s.togglePlatformAccount)

  const [sorting, setSorting] = useState<SortingState>([])
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [globalFilter, setGlobalFilter] = useState('')

  const iconMap = useMemo(() => {
    const m: Record<string, string> = {}
    SELF_MEDIA_PLATFORMS.forEach((p) => {
      m[p.key] = p.icon
    })
    return m
  }, [])

  const expiredCount = useMemo(
    () => accounts.filter((a) => a.authStatus !== 'valid').length,
    [accounts]
  )

  const columns = useMemo<
    ColumnDef<DataTableFeatures, PlatformBoundAccountItem>[]
  >(
    () => [
      {
        accessorKey: 'nickname',
        header: () => <span>自媒体账号 / 平台</span>,
        cell: ({ row }) => {
          const a = row.original
          const icon = iconMap[a.platformKey]
          return (
            <div className='flex min-w-[200px] items-center gap-2.5'>
              {icon && (
                <img
                  src={icon}
                  alt={a.platformName}
                  className='size-6 shrink-0 rounded object-contain'
                />
              )}
              <div>
                <div className='font-medium text-[var(--foreground-strong)]'>
                  {a.nickname}
                </div>
                <div className='font-mono text-xs text-[var(--foreground-muted)]'>
                  {a.platformName} · @{a.handle}
                </div>
              </div>
            </div>
          )
        },
      },
      {
        accessorKey: 'customerName',
        header: () => <span>归属企业租户</span>,
        cell: ({ row }) => (
          <div>
            <div className='text-[13px] text-foreground'>
              {row.original.customerName}
            </div>
            <div className='font-mono text-xs text-[var(--foreground-muted)]'>
              {row.original.customerId}
            </div>
          </div>
        ),
      },
      {
        id: 'authStatus',
        accessorKey: 'authStatus',
        header: () => <span>授权健康状态</span>,
        cell: ({ row }) => {
          const a = row.original
          if (a.authStatus === 'valid') {
            return (
              <StatusBadge
                tone='success'
                label={`有效 (${a.expireAt})`}
              />
            )
          }
          if (a.authStatus === 'expiring') {
            return (
              <StatusBadge
                tone='warning'
                label={`临期预警 (${a.expireAt})`}
              />
            )
          }
          return <StatusBadge tone='danger' label='Cookie 失效' />
        },
        filterFn: (row, id, val) =>
          Array.isArray(val) && val.includes(row.getValue(id)),
      },
      {
        accessorKey: 'lastCheckError',
        header: () => <span>最近巡检耗时 / 异常诊断</span>,
        cell: ({ row }) => {
          const a = row.original
          return (
            <div className='max-w-[260px]'>
              <div className='font-mono text-xs text-[var(--foreground-secondary)] tabular-nums'>
                探针耗时 {a.lastCheckLatencyMs} ms
              </div>
              {a.lastCheckError ? (
                <div className='truncate text-xs text-[var(--danger-fg)]'>
                  {a.lastCheckError}
                </div>
              ) : (
                <div className='text-xs text-[var(--foreground-muted)]'>
                  会话心跳正常
                </div>
              )}
            </div>
          )
        },
      },
      {
        accessorKey: 'dailyLimit',
        header: () => <span className='block text-end'>今日已发 / 日上限</span>,
        meta: { className: 'text-end font-mono tabular-nums' },
        cell: ({ row }) => {
          const a = row.original
          return (
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type='button'
                  className='inline-flex items-center gap-1 rounded-[6px] border border-[var(--row-border)] bg-[var(--surface-muted)] px-2 py-1 font-mono text-xs text-foreground tabular-nums transition-colors hover:border-primary hover:text-primary'
                >
                  <span>
                    {a.todayPublished} / {a.dailyLimit} 篇
                  </span>
                  <SlidersHorizontal className='size-3' />
                </button>
              </PopoverTrigger>
              <PopoverContent align='end' className='w-60 space-y-2.5 p-3.5'>
                <div className='text-xs font-medium text-foreground'>
                  即时调优单号日发布上限
                </div>
                <div className='flex items-center justify-between'>
                  <span className='text-xs text-[var(--foreground-tertiary)]'>
                    篇 / 自然日
                  </span>
                  <NumberStepper
                    size='xs'
                    value={a.dailyLimit}
                    min={1}
                    max={50}
                    onChange={(v) => {
                      updateLimit(a.id, v)
                      appMessage.success(
                        `已将「${a.nickname}」日上限调为 ${v} 篇`
                      )
                    }}
                  />
                </div>
              </PopoverContent>
            </Popover>
          )
        },
      },
      {
        id: 'enabled',
        header: () => <span>强制启停</span>,
        meta: { className: 'ps-6' },
        cell: ({ row }) => {
          const a = row.original
          return (
            <Switch
              checked={a.enabled}
              onCheckedChange={() => {
                toggleAccount(a.id)
                appMessage.info(
                  `已${a.enabled ? '挂起' : '启用'}账号「${a.nickname}」`
                )
              }}
            />
          )
        },
      },
    ],
    [iconMap, toggleAccount, updateLimit]
  )

  const table = useTable({
    features: dataTableFeatures,
    data: accounts,
    columns,
    state: { sorting, pagination, columnFilters, globalFilter },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
  })

  return (
    <>
      <TopBar section='文章任务监控' title='平台账号巡检' />
      <Main>
        <DataTableFilterCard
          table={table}
          searchPlaceholder='搜索账号昵称、@handle 或归属企业...'
          statusTabs={{
            columnId: 'authStatus',
            options: [
              { value: 'all', label: '全部账号', count: accounts.length },
              {
                value: 'valid',
                label: '授权有效',
                count: accounts.filter((a) => a.authStatus === 'valid').length,
                dotColor: 'var(--success)',
              },
              {
                value: 'expiring',
                label: '临期预警',
                count: accounts.filter((a) => a.authStatus === 'expiring')
                  .length,
                dotColor: 'var(--warning)',
              },
              {
                value: 'expired',
                label: 'Cookie 失效',
                count: accounts.filter((a) => a.authStatus === 'expired')
                  .length,
                dotColor: 'var(--danger)',
              },
            ],
          }}
        />

        <DataTablePanel
          table={table}
          entityLabel='个平台授权账号'
          actions={
            <Button
              type='button'
              size='sm'
              onClick={() =>
                appNotify.success(
                  '已批量下发客户端扫码重连通知',
                  `共向 ${expiredCount} 个失效或临期账号所属企业工作台与桌面端推送授权续期提醒。`
                )
              }
            >
              <BellRing className='size-3.5' />
              批量下发失效重连通知 ({expiredCount})
            </Button>
          }
        />
      </Main>
    </>
  )
}
