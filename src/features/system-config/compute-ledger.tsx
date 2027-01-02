import { useMemo, useState } from 'react'
import {
  type ColumnDef,
  type ColumnFiltersState,
  type PaginationState,
  type SortingState,
  useTable,
} from '@tanstack/react-table'
import { Copy } from 'lucide-react'
import { copyToClipboard } from '@/lib/feedback'
import { cn } from '@/lib/utils'
import {
  type ComputeLedgerType,
  type GlobalComputeLedgerItem,
  useMockStore,
} from '@/mocks/mock-db'
import {
  createDefaultDateRange,
  DateRangePicker,
} from '@/components/biz'
import {
  DataTableColumnHeader,
  type DataTableFeatures,
  dataTableFeatures,
  DataTableFilterCard,
  DataTablePanel,
} from '@/components/data-table'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'

const TYPE_TONE: Record<
  ComputeLedgerType,
  'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
> = {
  套餐赠送: 'primary',
  手工调增: 'success',
  手工扣减: 'warning',
  生成预冻结: 'info',
  结算实扣: 'neutral',
  异常退回: 'success',
}

export function GlobalComputeLedger() {
  const ledger = useMockStore((s) => s.computeLedger)
  const customers = useMockStore((s) => s.customers)

  const [dateRange, setDateRange] = useState(() =>
    createDefaultDateRange('30d')
  )
  const [sorting, setSorting] = useState<SortingState>([])
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [globalFilter, setGlobalFilter] = useState('')

  const totals = useMemo(() => {
    let giftIn = 0
    let netOut = 0
    let refundIn = 0
    for (const row of ledger) {
      if (row.type === '套餐赠送' || row.type === '手工调增') {
        giftIn += Math.max(0, row.delta)
      } else if (row.type === '异常退回') {
        refundIn += Math.max(0, row.delta)
      } else if (row.delta < 0) {
        netOut += Math.abs(row.delta)
      }
    }
    const frozenNow = customers.reduce(
      (acc, c) => acc + (c.frozenCredits || 0),
      0
    )
    return { giftIn, netOut, frozenNow, refundIn }
  }, [customers, ledger])

  const columns = useMemo<
    ColumnDef<DataTableFeatures, GlobalComputeLedgerItem>[]
  >(
    () => [
      {
        accessorKey: 'ledgerNo',
        header: () => <span>流水单号 / 时间</span>,
        cell: ({ row }) => (
          <div className='font-mono text-xs tabular-nums'>
            <div className='font-medium text-[var(--foreground-strong)]'>
              {row.original.ledgerNo}
            </div>
            <div className='text-[var(--foreground-muted)]'>
              {row.original.time}
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'customerName',
        header: () => <span>归属客户</span>,
        cell: ({ row }) => (
          <div>
            <div className='font-medium text-foreground'>
              {row.original.customerName}
            </div>
            <div className='font-mono text-xs text-[var(--foreground-muted)]'>
              {row.original.customerId}
            </div>
          </div>
        ),
      },
      {
        id: 'type',
        accessorKey: 'type',
        header: () => <span>流水类型 / 业务场景</span>,
        cell: ({ row }) => (
          <div className='min-w-[200px]'>
            <Badge variant={TYPE_TONE[row.original.type]}>
              {row.original.type}
            </Badge>
            <div className='mt-0.5 text-xs text-[var(--foreground-secondary)]'>
              {row.original.scene}
            </div>
          </div>
        ),
        filterFn: (row, id, val) =>
          Array.isArray(val) && val.includes(row.getValue(id)),
      },
      {
        accessorKey: 'delta',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title='变动算力 (点)'
            align='right'
          />
        ),
        meta: { className: 'text-end font-mono tabular-nums w-[136px]' },
        cell: ({ row }) => {
          const d = row.original.delta
          return (
            <span
              className={cn(
                'font-mono tabular-nums',
                d > 0
                  ? 'font-medium text-[var(--success-fg)]'
                  : 'text-[var(--foreground-secondary)]'
              )}
            >
              {d > 0 ? '+' : ''}
              {d.toLocaleString('zh-CN')}
            </span>
          )
        },
      },
      {
        accessorKey: 'balanceAfter',
        header: () => <span className='block text-end'>变动后结余 (点)</span>,
        // 严格遵守右对齐数字列防撞间距 pl-6
        meta: { className: 'ps-6 text-end font-mono tabular-nums w-[148px]' },
        cell: ({ row }) => (
          <span className='font-mono font-medium text-foreground tabular-nums'>
            {row.original.balanceAfter.toLocaleString('zh-CN')}
          </span>
        ),
      },
      {
        accessorKey: 'idempotencyKey',
        header: () => <span>幂等键 (idempotency_key) / 关联任务</span>,
        meta: { className: 'ps-6' },
        cell: ({ row }) => {
          const r = row.original
          return (
            <div className='min-w-[200px]'>
              <button
                type='button'
                onClick={() =>
                  void copyToClipboard(
                    r.idempotencyKey,
                    `已复制幂等键 ${r.idempotencyKey}`
                  )
                }
                className='inline-flex items-center gap-1 font-mono text-xs text-primary hover:underline'
              >
                <span>{r.idempotencyKey}</span>
                <Copy className='size-3' />
              </button>
              <div className='truncate text-xs text-[var(--foreground-muted)]'>
                {r.taskUid ? `${r.taskUid} · ` : ''}
                {r.remark}
              </div>
            </div>
          )
        },
      },
    ],
    []
  )

  const table = useTable({
    features: dataTableFeatures,
    data: ledger,
    columns,
    state: { sorting, pagination, columnFilters, globalFilter },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
  })

  return (
    <>
      <TopBar section='系统内容与资源' title='算力明细账本' />
      <Main>
        {/* 全平台账本汇总条 */}
        <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4'>
          <Card className='p-4'>
            <div className='text-xs text-[var(--foreground-tertiary)]'>
              周期充值与套餐赠送
            </div>
            <div className='mt-1 font-mono text-xl font-medium text-[var(--success-fg)] tabular-nums'>
              +{totals.giftIn.toLocaleString('zh-CN')} 点
            </div>
          </Card>
          <Card className='p-4'>
            <div className='text-xs text-[var(--foreground-tertiary)]'>
              周期净消耗与扣减
            </div>
            <div className='mt-1 font-mono text-xl font-medium text-foreground tabular-nums'>
              -{totals.netOut.toLocaleString('zh-CN')} 点
            </div>
          </Card>
          <Card className='p-4'>
            <div className='text-xs text-[var(--foreground-tertiary)]'>
              全平台当前预冻结中算力
            </div>
            <div className='mt-1 font-mono text-xl font-medium text-[var(--warning-fg)] tabular-nums'>
              {totals.frozenNow.toLocaleString('zh-CN')} 点
            </div>
          </Card>
          <Card className='p-4'>
            <div className='text-xs text-[var(--foreground-tertiary)]'>
              异常中断幂等冲正退回
            </div>
            <div className='mt-1 font-mono text-xl font-medium text-primary tabular-nums'>
              +{totals.refundIn.toLocaleString('zh-CN')} 点
            </div>
          </Card>
        </div>

        <DataTableFilterCard
          table={table}
          searchPlaceholder='搜索流水单号、客户、taskUid 或 idem_* 幂等键...'
          filters={[
            {
              columnId: 'type',
              title: '流水类型',
              options: [
                { label: '套餐赠送', value: '套餐赠送' },
                { label: '手工调增', value: '手工调增' },
                { label: '手工扣减', value: '手工扣减' },
                { label: '生成预冻结', value: '生成预冻结' },
                { label: '结算实扣', value: '结算实扣' },
                { label: '异常退回', value: '异常退回' },
              ],
            },
          ]}
          extraRight={
            <DateRangePicker value={dateRange} onChange={setDateRange} />
          }
        />

        <DataTablePanel table={table} entityLabel='笔算力流水' />
      </Main>
    </>
  )
}
