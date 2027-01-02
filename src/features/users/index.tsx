import { useEffect, useMemo, useState } from 'react'
import { getRouteApi } from '@tanstack/react-router'
import {
  type ColumnDef,
  type ColumnVisibilityState,
  type SortingState,
  useTable,
} from '@tanstack/react-table'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Ban,
  Coins,
  Download,
  ExternalLink,
  Eye,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import z from 'zod'
import { useTableUrlState } from '@/hooks/use-table-url-state'
import { appMessage, appNotify } from '@/lib/feedback'
import { cn } from '@/lib/utils'
import {
  type ClientState,
  CUSTOMER_INDUSTRIES,
  type MockCustomer,
  PLAN_CATALOG,
  type PlanCode,
  useMockStore,
} from '@/mocks/mock-db'
import {
  DataTableBulkActions,
  DataTableColumnHeader,
  type DataTableFeatures,
  dataTableFeatures,
  DataTableFilterCard,
  DataTablePanel,
} from '@/components/data-table'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { Badge, StatusBadge, type StatusTone } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { ClientGovernanceSheet } from './client-governance-sheet'
import { CreditsAdjustDialog } from './credits-adjust-dialog'

const route = getRouteApi('/_authenticated/users/')

const STATE_META: Record<ClientState, { label: string; tone: StatusTone }> = {
  active: { label: '正常服务', tone: 'success' },
  expiring: { label: '7日临期', tone: 'warning' },
  trial: { label: '试用体验', tone: 'info' },
  disabled: { label: '已停用', tone: 'neutral' },
}

const createCustomerSchema = z.object({
  name: z.string().trim().min(2, '请输入营业执照企业主体全称'),
  username: z.string().trim().min(3, '请输入手机号、@账号或企业邮箱'),
  industry: z.string().min(1),
  planCode: z.enum(['flagship', 'pro', 'basic', 'trial']),
})

type CreateCustomerForm = z.infer<typeof createCustomerSchema>

function exportCustomersCsv(rows: MockCustomer[], label: string) {
  const escapeCell = (v: string | number) => {
    const str = String(v)
    // Formula injection guard
    const safe = /^[=+\-@]/.test(str) ? `'${str}` : str
    return `"${safe.replace(/"/g, '""')}"`
  }
  const header = [
    '客户编号',
    '企业名称',
    '主登录账号',
    '行业',
    '订阅套餐',
    '服务状态',
    '站点配额',
    '自媒体号配额',
    '可用算力(点)',
    '到期日期',
  ]
  const lines = [
    header.join(','),
    ...rows.map((c) =>
      [
        c.id,
        c.name,
        `@${c.username}`,
        c.industry,
        c.planName,
        STATE_META[c.state].label,
        `${c.siteUsed}/${c.siteLimit}`,
        `${c.mediaUsed}/${c.mediaLimit}`,
        c.credits,
        c.expire,
      ]
        .map(escapeCell)
        .join(',')
    ),
  ]
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], {
    type: 'text/csv;charset=utf-8;',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `getfa-customers-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
  appNotify.success(
    `已导出${label} ${rows.length} 家企业客户台账 CSV`,
    '已附加 UTF-8 BOM 与公式注入转义'
  )
}

export function Users() {
  const search = route.useSearch()
  const navigate = route.useNavigate()

  const customers = useMockStore((s) => s.customers)
  const createCustomer = useMockStore((s) => s.createCustomer)
  const disableCustomers = useMockStore((s) => s.disableCustomers)
  const enableCustomers = useMockStore((s) => s.enableCustomers)
  const deleteZeroLedgerCustomers = useMockStore(
    (s) => s.deleteZeroLedgerCustomers
  )

  const [sheetOpen, setSheetOpen] = useState(false)
  const [sheetTab, setSheetTab] = useState('overview')
  const [activeCustomerId, setActiveCustomerId] = useState<string | null>(null)

  const [creditCustomerId, setCreditCustomerId] = useState<string | null>(null)
  const [creditOpen, setCreditOpen] = useState(false)

  const [createOpen, setCreateOpen] = useState(false)

  const [disableIds, setDisableIds] = useState<string[]>([])
  const [disableReason, setDisableReason] = useState('')
  const [disableError, setDisableError] = useState(false)

  const activeCustomer = useMemo(
    () => customers.find((c) => c.id === activeCustomerId) ?? null,
    [customers, activeCustomerId]
  )
  const creditCustomer = useMemo(
    () => customers.find((c) => c.id === creditCustomerId) ?? null,
    [customers, creditCustomerId]
  )

  const createForm = useForm<CreateCustomerForm>({
    resolver: zodResolver(createCustomerSchema),
    defaultValues: {
      name: '',
      username: '',
      industry: CUSTOMER_INDUSTRIES[0],
      planCode: 'pro',
    },
  })

  const [rowSelection, setRowSelection] = useState({})
  const [columnVisibility, setColumnVisibility] =
    useState<ColumnVisibilityState>({})
  const [sorting, setSorting] = useState<SortingState>([])

  const {
    columnFilters,
    onColumnFiltersChange,
    pagination,
    onPaginationChange,
    ensurePageInRange,
  } = useTableUrlState({
    search,
    navigate,
    pagination: { defaultPage: 1, defaultPageSize: 10 },
    globalFilter: { enabled: false },
    columnFilters: [
      { columnId: 'name', searchKey: 'keyword', type: 'string' },
      { columnId: 'state', searchKey: 'status', type: 'array' },
      { columnId: 'planCode', searchKey: 'plan', type: 'array' },
      { columnId: 'industry', searchKey: 'industry', type: 'array' },
      { columnId: 'ledgerAttr', searchKey: 'ledger', type: 'array' },
    ],
  })

  const openGovernance = (c: MockCustomer, tab = 'overview') => {
    setActiveCustomerId(c.id)
    setSheetTab(tab)
    setSheetOpen(true)
  }

  const openCredit = (c: MockCustomer) => {
    setCreditCustomerId(c.id)
    setCreditOpen(true)
  }

  const requestDisable = (ids: string[]) => {
    setDisableIds(ids)
    setDisableReason('')
    setDisableError(false)
  }

  const columns = useMemo<ColumnDef<DataTableFeatures, MockCustomer>[]>(
    () => [
      {
        id: 'select',
        header: ({ table }) => (
          <Checkbox
            checked={
              table.getIsAllPageRowsSelected() ||
              (table.getIsSomePageRowsSelected() && 'indeterminate')
            }
            onCheckedChange={(val) => table.toggleAllPageRowsSelected(!!val)}
            aria-label='全选本页'
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(val) => row.toggleSelected(!!val)}
            aria-label={`选择 ${row.original.name}`}
          />
        ),
        meta: { className: 'w-[42px] ps-4! pe-1!' },
        enableSorting: false,
        enableHiding: false,
      },
      {
        accessorKey: 'name',
        header: () => <span>企业客户 / 登录账号</span>,
        cell: ({ row }) => {
          const c = row.original
          return (
            <div className='flex max-w-[256px] min-w-[200px] items-center gap-2.5'>
              <span className='grid size-8 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
                {c.name.slice(0, 1)}
              </span>
              <div className='flex min-w-0 flex-col gap-0.5'>
                <button
                  type='button'
                  onClick={() => openGovernance(c, 'overview')}
                  className='truncate text-start text-[14px] leading-5 font-medium text-foreground underline-offset-3 hover:text-primary hover:underline'
                >
                  {c.name}
                </button>
                <div className='flex items-center gap-1.5 text-xs leading-4 text-[var(--foreground-muted)]'>
                  <span className='font-mono'>{c.id}</span>
                  <span>·</span>
                  <span className='font-mono'>@{c.username}</span>
                  <span>·</span>
                  <span className='truncate'>{c.industry}</span>
                </div>
              </div>
            </div>
          )
        },
        filterFn: (row, _id, value) => {
          const q = String(value).trim().toLowerCase()
          if (!q) return true
          const c = row.original
          return (
            c.name.toLowerCase().includes(q) ||
            c.id.toLowerCase().includes(q) ||
            c.username.toLowerCase().includes(q) ||
            c.industry.toLowerCase().includes(q)
          )
        },
        enableHiding: false,
      },
      {
        accessorKey: 'planCode',
        header: () => <span>订阅套餐</span>,
        cell: ({ row }) => (
          <Badge variant={row.original.planTone}>{row.original.planName}</Badge>
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        accessorKey: 'state',
        header: () => <span>服务状态</span>,
        cell: ({ row }) => {
          const st = STATE_META[row.original.state]
          return <StatusBadge tone={st.tone} label={st.label} />
        },
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        id: 'industry',
        accessorKey: 'industry',
        header: () => <span>所属行业</span>,
        cell: ({ row }) => <span>{row.original.industry}</span>,
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
        enableHiding: true,
      },
      {
        id: 'ledgerAttr',
        accessorFn: (row) =>
          row.paid || row.creditsConsumed > 0 ? 'paid' : 'zero',
        header: () => <span>账本属性</span>,
        cell: ({ row }) =>
          row.original.paid || row.original.creditsConsumed > 0 ? (
            <Badge variant='neutral'>有流水保护</Badge>
          ) : (
            <Badge variant='warning'>零流水新号</Badge>
          ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
        enableHiding: true,
      },
      {
        id: 'resources',
        accessorFn: (row) => row.mediaUsed,
        header: () => <span>站点 / 自媒体号</span>,
        cell: ({ row }) => {
          const c = row.original
          const ratio = c.mediaUsed / Math.max(1, c.mediaLimit)
          return (
            <div className='flex items-center gap-2'>
              <div className='hidden h-[5px] w-11 shrink-0 overflow-hidden rounded-full bg-[var(--g-200)] xl:block'>
                <div
                  style={{ width: `${Math.min(100, Math.round(ratio * 100))}%` }}
                  className={cn(
                    'h-full rounded-full',
                    ratio >= 0.9 ? 'bg-[var(--warning)]' : 'bg-primary'
                  )}
                />
              </div>
              <span className='text-xs text-[var(--foreground-secondary)] tabular-nums'>
                <span className='font-mono'>
                  {c.siteUsed}/{c.siteLimit}
                </span>{' '}
                站 ·{' '}
                <span className='font-mono'>
                  {c.mediaUsed}/{c.mediaLimit}
                </span>{' '}
                号
              </span>
            </div>
          )
        },
      },
      {
        accessorKey: 'credits',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title='可用算力 (点)'
            align='right'
          />
        ),
        meta: { className: 'text-end tabular-nums w-[136px]' },
        cell: ({ row }) => {
          const c = row.original
          const low = c.credits < 3500
          return (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type='button'
                  onClick={() => openCredit(c)}
                  className={cn(
                    'font-mono tabular-nums underline decoration-dotted underline-offset-3 transition-colors hover:text-primary',
                    low
                      ? 'font-medium text-[var(--warning-fg)]'
                      : 'text-[var(--foreground-strong)]'
                  )}
                >
                  {c.credits.toLocaleString('zh-CN')}
                </button>
              </TooltipTrigger>
              <TooltipContent>点击手工调账</TooltipContent>
            </Tooltip>
          )
        },
      },
      {
        accessorKey: 'expire',
        header: () => <span>到期日期</span>,
        // 右对齐数字列后接左对齐列强制 pl-5 (20px) 防撞缓冲
        meta: { className: 'ps-5!' },
        cell: ({ row }) => (
          <span className='font-mono text-[13px] text-[var(--foreground-tertiary)] tabular-nums'>
            {row.original.expire}
          </span>
        ),
      },
      {
        accessorKey: 'active',
        header: () => <span>最近活跃</span>,
        cell: ({ row }) => (
          <span className='text-[13px] text-[var(--foreground-tertiary)]'>
            {row.original.active}
          </span>
        ),
      },
      {
        id: 'actions',
        header: () => <div className='text-end'>操作</div>,
        meta: {
          thClassName:
            'sm:sticky sm:end-0 sm:z-[2] sm:bg-[var(--surface-muted)] sm:shadow-[-1px_0_0_var(--surface-border)] pe-4!',
          tdClassName:
            'sm:sticky sm:end-0 sm:z-[1] sm:bg-[var(--surface)] sm:group-hover/row:bg-[var(--surface-hover)] sm:group-data-[state=selected]/row:bg-[var(--primary-row)] sm:shadow-[-1px_0_0_var(--row-border)] pe-4!',
        },
        cell: ({ row }) => {
          const c = row.original
          return (
            <div className='flex items-center justify-end gap-1'>
              <Button
                type='button'
                variant='ghost'
                size='xs'
                onClick={() => openGovernance(c, 'overview')}
              >
                治理
              </Button>
              <Button
                type='button'
                variant='ghost'
                size='xs'
                onClick={() => openCredit(c)}
              >
                调账
              </Button>

              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button
                    type='button'
                    variant='ghost'
                    size='icon-xs'
                    aria-label='更多客户操作'
                  >
                    <MoreHorizontal className='size-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-48'>
                  <DropdownMenuItem
                    onClick={() => openGovernance(c, 'overview')}
                  >
                    <Eye className='size-3.5' />
                    客户治理详情
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => openCredit(c)}>
                    <Coins className='size-3.5' />
                    算力手工调账
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() =>
                      appNotify.info(
                        '已签发 30s 一次性代登票据',
                        `正在以 sessionStorage 隔离模式进入「${c.name}」工作台（D-03）`
                      )
                    }
                  >
                    <ExternalLink className='size-3.5' />
                    免密代登客户台
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {c.state === 'disabled' ? (
                    <DropdownMenuItem
                      onClick={() => {
                        enableCustomers([c.id])
                        appMessage.success(`已恢复「${c.name}」正常服务`)
                      }}
                    >
                      <RotateCcw className='size-3.5' />
                      恢复客户服务
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem
                      variant='destructive'
                      onClick={() => requestDisable([c.id])}
                    >
                      <Ban className='size-3.5' />
                      停用客户账号
                    </DropdownMenuItem>
                  )}

                  {c.paid || c.creditsConsumed > 0 ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span tabIndex={0} className='block'>
                          <DropdownMenuItem variant='destructive' disabled>
                            <Trash2 className='size-3.5' />
                            删除零流水客户
                          </DropdownMenuItem>
                        </span>
                      </TooltipTrigger>
                      <TooltipContent side='left'>
                        该客户已产生财务/算力账本流水，严禁物理删除，仅允许停用（D-12）
                      </TooltipContent>
                    </Tooltip>
                  ) : (
                    <DropdownMenuItem
                      variant='destructive'
                      onClick={() => {
                        deleteZeroLedgerCustomers([c.id])
                        appNotify.success(`已清退零流水客户「${c.name}」`)
                      }}
                    >
                      <Trash2 className='size-3.5' />
                      删除零流水客户
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )
        },
        enableHiding: false,
      },
    ],
    [deleteZeroLedgerCustomers, enableCustomers]
  )

  // Default hide helper filter columns 'industry' and 'ledgerAttr' so table matches Draft 3.6 crisp column set while keeping FacetedFilter working!
  const effectiveVisibility: ColumnVisibilityState = {
    industry: false,
    ledgerAttr: false,
    ...columnVisibility,
  }

  const table = useTable({
    features: dataTableFeatures,
    data: customers,
    columns,
    state: {
      sorting,
      pagination,
      rowSelection,
      columnFilters,
      columnVisibility: effectiveVisibility,
    },
    enableRowSelection: true,
    onPaginationChange,
    onColumnFiltersChange,
    onRowSelectionChange: setRowSelection,
    autoResetPageIndex: false,
    onSortingChange: (updater) => {
      setSorting(updater)
      if (pagination.pageIndex > 0) {
        onPaginationChange({ ...pagination, pageIndex: 0 })
      }
    },
    onColumnVisibilityChange: setColumnVisibility,
  })

  useEffect(() => {
    ensurePageInRange(table.getPageCount())
  }, [table, ensurePageInRange])

  const statusTabsOptions = useMemo(() => {
    const counts = {
      all: customers.length,
      active: 0,
      expiring: 0,
      trial: 0,
      disabled: 0,
    }
    for (const c of customers) {
      counts[c.state] = (counts[c.state] || 0) + 1
    }
    return [
      { value: 'all', label: '全部', count: counts.all },
      {
        value: 'active',
        label: '正常',
        count: counts.active,
        dotColor: 'var(--success)',
      },
      {
        value: 'expiring',
        label: '临期',
        count: counts.expiring,
        dotColor: 'var(--warning)',
      },
      {
        value: 'trial',
        label: '试用',
        count: counts.trial,
        dotColor: 'var(--info)',
      },
      {
        value: 'disabled',
        label: '停用',
        count: counts.disabled,
        dotColor: 'var(--g-400)',
      },
    ]
  }, [customers])

  const handleCreateSubmit = (values: CreateCustomerForm) => {
    createCustomer({
      name: values.name,
      username: values.username,
      industry: values.industry,
      planCode: values.planCode as PlanCode,
    })
    setCreateOpen(false)
    createForm.reset()
    appNotify.success('客户开户成功', '已分配初始权益并写入审计日志')
  }

  const handleConfirmDisable = () => {
    if (disableReason.trim().length < 2) {
      setDisableError(true)
      return
    }
    disableCustomers(disableIds, disableReason.trim())
    table.resetRowSelection()
    appNotify.success(`已停用 ${disableIds.length} 家客户账号`)
    setDisableIds([])
  }

  return (
    <>
      <TopBar section='核心工作台' title='终端客户管理' />

      <Main className='has-[div[role="toolbar"]]:pb-20'>
        {/* 独立白卡 1：检索筛选与状态计数快筛卡 */}
        <DataTableFilterCard
          table={table}
          searchKey='name'
          searchPlaceholder='搜索企业、编号、@账号...'
          filters={[
            {
              columnId: 'planCode',
              title: '套餐',
              options: PLAN_CATALOG.map((p) => ({
                label: p.name,
                value: p.code,
              })),
            },
            {
              columnId: 'industry',
              title: '行业',
              options: CUSTOMER_INDUSTRIES.map((ind) => ({
                label: ind,
                value: ind,
              })),
            },
            {
              columnId: 'ledgerAttr',
              title: '账本',
              options: [
                { label: '有流水（受保护）', value: 'paid' },
                { label: '零流水（可清退）', value: 'zero' },
              ],
            },
          ]}
          statusTabs={{
            columnId: 'state',
            allValue: 'all',
            options: statusTabsOptions,
          }}
        />

        {/* 独立白卡 2：主动作、数据表与分页一体工作台卡 */}
        <DataTablePanel
          table={table}
          entityLabel='家企业客户'
          showStateSwitcher
          errorTitle='客户台账加载失败'
          emptyTitle='当前筛选条件下暂无客户'
          emptyDescription='可尝试调整状态、套餐筛选或清空搜索关键词'
          columnLabels={{
            planCode: '订阅套餐',
            state: '服务状态',
            industry: '所属行业',
            ledgerAttr: '账本属性',
            resources: '站点 / 自媒体号',
            credits: '可用算力 (点)',
            expire: '到期日期',
            active: '最近活跃',
          }}
          actions={
            <>
              <Button
                type='button'
                size='sm'
                onClick={() => setCreateOpen(true)}
              >
                <Plus className='size-3.5' />
                新建客户
              </Button>
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={() =>
                  exportCustomersCsv(
                    table.getFilteredRowModel().rows.map((r) => r.original),
                    '当前筛选的'
                  )
                }
              >
                <Download className='size-3.5' />
                导出
              </Button>
            </>
          }
        />

        {/* 底部居中悬浮批量栏 */}
        <DataTableBulkActions table={table} entityName='家客户'>
          <Button
            type='button'
            variant='outline'
            size='xs'
            onClick={() =>
              requestDisable(
                table.getFilteredSelectedRowModel().rows.map((r) => r.original.id)
              )
            }
          >
            <Ban className='size-3.5' />
            批量停用
          </Button>
          <Button
            type='button'
            variant='danger-soft'
            size='xs'
            onClick={() => {
              const ids = table
                .getFilteredSelectedRowModel()
                .rows.map((r) => r.original.id)
              const { guardedCount, removedCount } =
                deleteZeroLedgerCustomers(ids)
              table.resetRowSelection()
              if (guardedCount > 0) {
                appNotify.error(
                  `财务账本红线拦截 ${guardedCount} 家客户`,
                  `产生过流水的客户禁止物理删除${
                    removedCount > 0
                      ? `（其余 ${removedCount} 家零流水新号已清退）`
                      : ''
                  }`
                )
              } else {
                appNotify.success(
                  `已批量清退 ${removedCount} 家零流水测试客户`
                )
              }
            }}
          >
            <Trash2 className='size-3.5' />
            清退零流水号
          </Button>
          <Button
            type='button'
            variant='outline'
            size='xs'
            onClick={() =>
              exportCustomersCsv(
                table.getFilteredSelectedRowModel().rows.map((r) => r.original),
                '所选'
              )
            }
          >
            <Download className='size-3.5' />
            导出所选
          </Button>
        </DataTableBulkActions>
      </Main>

      {/* 5-Tab 客户治理抽屉 */}
      <ClientGovernanceSheet
        customer={activeCustomer}
        defaultTab={sheetTab}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        onOpenCredit={(c) => openCredit(c)}
        onRequestDisable={(id) => requestDisable([id])}
        onRequestDeleteZero={(c) => {
          deleteZeroLedgerCustomers([c.id])
          setSheetOpen(false)
          appNotify.success(`已清退零流水客户「${c.name}」`)
        }}
      />

      {/* 算力账本调账弹窗 */}
      <CreditsAdjustDialog
        customer={creditCustomer}
        open={creditOpen}
        onOpenChange={setCreditOpen}
      />

      {/* 新建客户开户弹窗（680px md） */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent size='md'>
          <DialogHeader>
            <DialogTitle>新建企业客户开户</DialogTitle>
            <DialogDescription>
              创建企业租户主账号并同步下发初始订阅套餐与站点/自媒体配额。
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={createForm.handleSubmit(handleCreateSubmit)}
            className='space-y-4 pt-1'
            noValidate
          >
            <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-start sm:gap-3'>
              <Label
                htmlFor='nc-name'
                className='pt-2 text-[13px] font-normal text-[var(--foreground-secondary)]'
              >
                企业全称 <span className='text-[var(--danger-fg)]'>*</span>
              </Label>
              <div>
                <Input
                  id='nc-name'
                  placeholder='请输入营业执照主体名称'
                  aria-invalid={!!createForm.formState.errors.name}
                  {...createForm.register('name')}
                />
                {createForm.formState.errors.name && (
                  <p className='mt-1 text-xs text-[var(--danger-fg)]'>
                    {createForm.formState.errors.name.message}
                  </p>
                )}
              </div>
            </div>

            <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-start sm:gap-3'>
              <Label
                htmlFor='nc-acc'
                className='pt-2 text-[13px] font-normal text-[var(--foreground-secondary)]'
              >
                主登录账号 <span className='text-[var(--danger-fg)]'>*</span>
              </Label>
              <div>
                <Input
                  id='nc-acc'
                  placeholder='手机号或企业邮箱'
                  aria-invalid={!!createForm.formState.errors.username}
                  {...createForm.register('username')}
                />
                {createForm.formState.errors.username && (
                  <p className='mt-1 text-xs text-[var(--danger-fg)]'>
                    {createForm.formState.errors.username.message}
                  </p>
                )}
              </div>
            </div>

            <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-center sm:gap-3'>
              <Label className='text-[13px] font-normal text-[var(--foreground-secondary)]'>
                所属行业
              </Label>
              <Controller
                control={createForm.control}
                name='industry'
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className='w-full'>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CUSTOMER_INDUSTRIES.map((ind) => (
                        <SelectItem key={ind} value={ind}>
                          {ind}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-center sm:gap-3'>
              <Label className='text-[13px] font-normal text-[var(--foreground-secondary)]'>
                初始套餐
              </Label>
              <Controller
                control={createForm.control}
                name='planCode'
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className='w-full'>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PLAN_CATALOG.map((p) => (
                        <SelectItem key={p.code} value={p.code}>
                          {p.name}（{p.siteLimit} 站点 / {p.mediaLimit} 自媒体号）
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <DialogFooter className='border-t border-[var(--row-border)] pt-3.5'>
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={() => setCreateOpen(false)}
              >
                取消
              </Button>
              <Button type='submit' size='sm'>
                确认开户
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 停用客户二次确认弹窗 */}
      <Dialog
        open={disableIds.length > 0}
        onOpenChange={(open) => !open && setDisableIds([])}
      >
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>
              {disableIds.length > 1
                ? `批量停用 ${disableIds.length} 家客户账号？`
                : '确认停用该客户账号？'}
            </DialogTitle>
            <DialogDescription>
              停用后立即阻断客户端写路由门禁与定时发布任务；历史算力账本完整保留，可随时恢复正常服务。
            </DialogDescription>
          </DialogHeader>

          <div className='grid grid-cols-1 gap-2 pt-1 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-start sm:gap-3'>
            <Label
              htmlFor='dis-reason'
              className='pt-2 text-[13px] font-normal text-[var(--foreground-secondary)]'
            >
              停用原因 <span className='text-[var(--danger-fg)]'>*</span>
            </Label>
            <div>
              <Textarea
                id='dis-reason'
                value={disableReason}
                aria-invalid={disableError}
                onChange={(e) => {
                  setDisableReason(e.target.value)
                  if (e.target.value.trim().length >= 2) setDisableError(false)
                }}
                placeholder='必填，将记入操作审计日志'
              />
              {disableError && (
                <p className='mt-1 text-xs text-[var(--danger-fg)]'>
                  请填写不少于 2 个字的停用审计原因
                </p>
              )}
            </div>
          </div>

          <DialogFooter className='border-t border-[var(--row-border)] pt-3.5'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => setDisableIds([])}
            >
              取消
            </Button>
            <Button
              type='button'
              variant='destructive'
              size='sm'
              onClick={handleConfirmDisable}
            >
              确认停用
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
