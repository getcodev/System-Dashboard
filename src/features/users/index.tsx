import { useEffect, useMemo, useState } from 'react'
import { getRouteApi } from '@tanstack/react-router'
import {
  type ColumnDef,
  type ColumnVisibilityState,
  type SortingState,
  flexRender,
  useTable,
} from '@tanstack/react-table'
import {
  Coins,
  Download,
  ExternalLink,
  MoreHorizontal,
  Plus,
  Power,
  Settings2,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  DataTableBulkActions,
  DataTableColumnHeader,
  DataTablePagination,
  DataTableToolbar,
  type DataTableFeatures,
  dataTableFeatures,
} from '@/components/data-table'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useTableUrlState } from '@/hooks/use-table-url-state'
import { cn } from '@/lib/utils'
import {
  type ClientState,
  type MockClient,
  PLAN_CATALOG,
  useMockStore,
} from '@/mocks/mock-db'
import { ClientGovernanceSheet } from './client-governance-sheet'
import { CreditsAdjustDialog } from './credits-adjust-dialog'

const route = getRouteApi('/_authenticated/users/')

const STATE_META: Record<
  ClientState,
  { label: string; dotClass: string; textClass: string }
> = {
  active: {
    label: '正常服务',
    dotClass: 'bg-emerald-500',
    textClass: 'text-foreground',
  },
  expiring: {
    label: '7日临期',
    dotClass: 'bg-amber-500',
    textClass: 'text-amber-600 dark:text-amber-400 font-medium',
  },
  trial: {
    label: '试用体验',
    dotClass: 'bg-sky-500',
    textClass: 'text-foreground',
  },
  expired: {
    label: '到期锁定',
    dotClass: 'bg-rose-500',
    textClass: 'text-muted-foreground',
  },
  disabled: {
    label: '手工停用',
    dotClass: 'bg-zinc-400',
    textClass: 'text-muted-foreground line-through',
  },
}

export function Users() {
  const search = route.useSearch()
  const navigate = route.useNavigate()

  const clients = useMockStore((s) => s.clients)
  const toggleClientStatus = useMockStore((s) => s.toggleClientStatus)
  const deleteClients = useMockStore((s) => s.deleteClients)

  // Sheet & Dialog states
  const [sheetOpen, setSheetOpen] = useState(false)
  const [sheetMode, setSheetMode] = useState<'create' | 'edit'>('edit')
  const [sheetTab, setSheetTab] = useState('profile')
  const [activeClientId, setActiveClientId] = useState<number | null>(null)

  const [creditClientId, setCreditClientId] = useState<number | null>(null)
  const [creditDialogOpen, setCreditDialogOpen] = useState(false)

  const activeClient = useMemo(
    () => clients.find((c) => c.id === activeClientId) ?? null,
    [clients, activeClientId]
  )
  const creditClient = useMemo(
    () => clients.find((c) => c.id === creditClientId) ?? null,
    [clients, creditClientId]
  )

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
      { columnId: 'companyName', searchKey: 'keyword', type: 'string' },
      { columnId: 'state', searchKey: 'status', type: 'array' },
      { columnId: 'planCode', searchKey: 'plan', type: 'array' },
    ],
  })

  const openGovernance = (client: MockClient, tab = 'profile') => {
    setActiveClientId(client.id)
    setSheetMode('edit')
    setSheetTab(tab)
    setSheetOpen(true)
  }

  const openCredits = (client: MockClient) => {
    setCreditClientId(client.id)
    setCreditDialogOpen(true)
  }

  const columns = useMemo<ColumnDef<DataTableFeatures, MockClient>[]>(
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
            className='translate-y-0.5'
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(val) => row.toggleSelected(!!val)}
            aria-label='选择客户行'
            className='translate-y-0.5'
          />
        ),
        enableSorting: false,
        enableHiding: false,
      },
      {
        accessorKey: 'companyName',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='企业客户 / 登录账号' />
        ),
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className='min-w-[210px] py-0.5'>
              <div className='flex items-center gap-1.5'>
                <button
                  type='button'
                  onClick={() => openGovernance(item, 'profile')}
                  className='truncate text-start text-xs font-medium text-foreground hover:underline'
                >
                  {item.companyName}
                </button>
              </div>
              <div className='mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground'>
                <span className='font-mono'>@{item.username}</span>
                <span>·</span>
                <span>{item.industry}</span>
              </div>
            </div>
          )
        },
        filterFn: (row, _id, value) => {
          const q = String(value).trim().toLowerCase()
          if (!q) return true
          const c = row.original
          return (
            c.companyName.toLowerCase().includes(q) ||
            c.companyShortName.toLowerCase().includes(q) ||
            c.username.toLowerCase().includes(q) ||
            c.phone.includes(q) ||
            c.industry.toLowerCase().includes(q)
          )
        },
        enableHiding: false,
      },
      {
        accessorKey: 'planCode',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='订阅套餐' />
        ),
        cell: ({ row }) => (
          <Badge
            variant='outline'
            className='rounded-md px-2 py-0.5 text-[11px] font-normal'
          >
            {row.original.planName}
          </Badge>
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        accessorKey: 'state',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='服务状态' />
        ),
        cell: ({ row }) => {
          const meta = STATE_META[row.original.state]
          return (
            <div className='flex items-center gap-1.5 text-xs whitespace-nowrap'>
              <span
                className={cn('size-1.5 shrink-0 rounded-full', meta.dotClass)}
              />
              <span className={meta.textClass}>{meta.label}</span>
            </div>
          )
        },
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        id: 'resources',
        header: () => (
          <span className='text-xs font-medium'>站点 / 自媒体号</span>
        ),
        cell: ({ row }) => {
          const c = row.original
          return (
            <div className='font-mono text-xs whitespace-nowrap tabular-nums'>
              <span>
                {c.websiteUsed}/{c.websiteLimit} 站
              </span>
              <span className='mx-1.5 text-muted-foreground/50'>·</span>
              <span className='text-muted-foreground'>
                {c.mediaAccountCount} 号
              </span>
            </div>
          )
        },
      },
      {
        accessorKey: 'todayPublished',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='今日 / 累计发文' />
        ),
        cell: ({ row }) => {
          const c = row.original
          return (
            <div className='font-mono text-xs whitespace-nowrap tabular-nums'>
              <span className='font-medium text-foreground'>
                {c.todayPublished}
              </span>
              <span className='mx-1 text-muted-foreground/50'>/</span>
              <span className='text-muted-foreground'>
                {c.totalPublished.toLocaleString()}
              </span>
            </div>
          )
        },
      },
      {
        accessorKey: 'creditsBalance',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='可用算力 (点)' />
        ),
        cell: ({ row }) => {
          const c = row.original
          return (
            <button
              type='button'
              onClick={() => openCredits(c)}
              className='group text-start font-mono text-xs whitespace-nowrap tabular-nums'
              title='点击手工调账'
            >
              <span
                className={cn(
                  'font-medium group-hover:underline',
                  c.creditsBalance < 3000
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-foreground'
                )}
              >
                {c.creditsBalance.toLocaleString()}
              </span>
              {c.creditsFrozen > 0 && (
                <span className='ms-1.5 text-[10px] text-muted-foreground'>
                  冻 {c.creditsFrozen}
                </span>
              )}
            </button>
          )
        },
      },
      {
        accessorKey: 'expiresAt',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='服务到期时间' />
        ),
        cell: ({ row }) => (
          <span className='font-mono text-[11px] whitespace-nowrap text-muted-foreground tabular-nums'>
            {row.original.expiresAt}
          </span>
        ),
      },
      {
        id: 'actions',
        header: () => <div className='text-end text-xs font-medium'>操作</div>,
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className='flex items-center justify-end gap-1'>
              <Button
                variant='ghost'
                size='sm'
                className='h-7 px-2 text-xs'
                onClick={() => openGovernance(item, 'profile')}
              >
                治理
              </Button>
              <Button
                variant='ghost'
                size='sm'
                className='h-7 px-2 text-xs'
                onClick={() => openCredits(item)}
              >
                调账
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant='ghost' size='icon' className='size-7'>
                    <MoreHorizontal className='size-3.5' />
                    <span className='sr-only'>更多客户操作</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-44 text-xs'>
                  <DropdownMenuItem
                    onClick={() => openGovernance(item, 'renew')}
                  >
                    <Settings2 className='size-3.5' />
                    开通 / 续费套餐
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => openGovernance(item, 'platforms')}
                  >
                    <Coins className='size-3.5' />
                    14 平台账号上限
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() =>
                      toast.info(
                        `已签发一次性免密代登录票据（60s 有效），正在模拟进入「${item.companyShortName}」终端客户工作台`
                      )
                    }
                  >
                    <ExternalLink className='size-3.5' />
                    免密进入客户工作台
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => {
                      toggleClientStatus(item.id)
                      toast.success(
                        item.state === 'disabled'
                          ? `已恢复「${item.companyShortName}」正常服务`
                          : `已停用「${item.companyShortName}」全部写接口权限`
                      )
                    }}
                  >
                    <Power className='size-3.5' />
                    {item.state === 'disabled' ? '恢复账号服务' : '停用客户账号'}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )
        },
        enableHiding: false,
      },
    ],
    [toggleClientStatus]
  )

  const table = useTable({
    features: dataTableFeatures,
    data: clients,
    columns,
    state: {
      sorting,
      pagination,
      rowSelection,
      columnFilters,
      columnVisibility,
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

  // Summary counts for top clickable filter strip
  const summaryStats = useMemo(() => {
    const counts = {
      all: clients.length,
      active: 0,
      expiring: 0,
      trial: 0,
      inactive: 0,
    }
    for (const c of clients) {
      if (c.state === 'active') counts.active++
      else if (c.state === 'expiring') counts.expiring++
      else if (c.state === 'trial') counts.trial++
      else counts.inactive++
    }
    return counts
  }, [clients])

  const activeStatusFilter =
    (table.getColumn('state')?.getFilterValue() as string[] | undefined) ?? []

  const applyQuickStateFilter = (states: ClientState[] | undefined) => {
    table.getColumn('state')?.setFilterValue(states)
  }

  return (
    <>
      <TopBar section='核心工作台' title='终端客户管理' />

      <Main className='flex flex-1 flex-col gap-5'>
        {/* 标题与主行动点 */}
        <div className='flex flex-wrap items-end justify-between gap-3'>
          <div>
            <h1 className='text-lg font-semibold tracking-tight'>
              终端客户与订阅治理
            </h1>
            <p className='text-xs text-muted-foreground'>
              统一管控企业客户账号、套餐周期、14 大自媒体平台绑定上限与算力手工调账。
            </p>
          </div>
          <div className='flex items-center gap-2'>
            <Button
              variant='outline'
              size='sm'
              className='h-8 text-xs'
              onClick={() =>
                toast.success(`已导出当前 ${clients.length} 家企业客户台账 CSV`)
              }
            >
              <Download className='me-1.5 size-3.5' />
              导出台账
            </Button>
            <Button
              size='sm'
              className='h-8 text-xs'
              onClick={() => {
                setSheetMode('create')
                setSheetOpen(true)
              }}
            >
              <Plus className='me-1.5 size-3.5' />
              新建客户开户
            </Button>
          </div>
        </div>

        {/* 5 态可点击墨黑统计筛选条 */}
        <div className='grid grid-cols-2 gap-2.5 sm:grid-cols-5'>
          {[
            {
              key: 'all',
              label: '全部客户总数',
              count: summaryStats.all,
              dot: 'bg-foreground',
              active: activeStatusFilter.length === 0,
              onClick: () => applyQuickStateFilter(undefined),
            },
            {
              key: 'active',
              label: '正式服务中',
              count: summaryStats.active,
              dot: 'bg-emerald-500',
              active:
                activeStatusFilter.length === 1 &&
                activeStatusFilter[0] === 'active',
              onClick: () => applyQuickStateFilter(['active']),
            },
            {
              key: 'expiring',
              label: '7 日内临期预警',
              count: summaryStats.expiring,
              dot: 'bg-amber-500',
              active:
                activeStatusFilter.length === 1 &&
                activeStatusFilter[0] === 'expiring',
              onClick: () => applyQuickStateFilter(['expiring']),
            },
            {
              key: 'trial',
              label: '试用体验转化中',
              count: summaryStats.trial,
              dot: 'bg-sky-500',
              active:
                activeStatusFilter.length === 1 &&
                activeStatusFilter[0] === 'trial',
              onClick: () => applyQuickStateFilter(['trial']),
            },
            {
              key: 'inactive',
              label: '已到期 / 停用',
              count: summaryStats.inactive,
              dot: 'bg-rose-500',
              active:
                activeStatusFilter.includes('expired') &&
                activeStatusFilter.includes('disabled'),
              onClick: () => applyQuickStateFilter(['expired', 'disabled']),
            },
          ].map((item) => (
            <button
              key={item.key}
              type='button'
              onClick={item.onClick}
              className={cn(
                'flex flex-col items-start rounded-lg border px-3.5 py-2.5 text-start transition-colors',
                item.active
                  ? 'border-foreground bg-muted/40'
                  : 'border-border/80 bg-card hover:bg-muted/20'
              )}
            >
              <div className='flex items-center gap-1.5 text-[11px] text-muted-foreground'>
                <span className={cn('size-1.5 rounded-full', item.dot)} />
                <span>{item.label}</span>
              </div>
              <div className='mt-1 font-mono text-xl font-semibold tracking-tight text-foreground tabular-nums'>
                {item.count}
              </div>
            </button>
          ))}
        </div>

        {/* 高密表格区 */}
        <div className='flex flex-1 flex-col gap-3.5 has-[div[role="toolbar"]]:mb-16'>
          <DataTableToolbar
            table={table}
            searchKey='companyName'
            searchPlaceholder='搜索企业名称、@账号、手机号或行业...'
            filters={[
              {
                columnId: 'state',
                title: '服务状态',
                options: [
                  { label: '正常服务', value: 'active' },
                  { label: '7日临期', value: 'expiring' },
                  { label: '试用体验', value: 'trial' },
                  { label: '到期锁定', value: 'expired' },
                  { label: '手工停用', value: 'disabled' },
                ],
              },
              {
                columnId: 'planCode',
                title: '订阅套餐',
                options: PLAN_CATALOG.map((p) => ({
                  label: p.name,
                  value: p.code,
                })),
              },
            ]}
          />

          <div className='overflow-hidden rounded-lg border border-border/80 bg-card'>
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow
                    key={headerGroup.id}
                    className='bg-muted/30 hover:bg-muted/30'
                  >
                    {headerGroup.headers.map((header) => (
                      <TableHead
                        key={header.id}
                        colSpan={header.colSpan}
                        className={cn(
                          'h-9',
                          header.column.columnDef.meta?.className,
                          header.column.columnDef.meta?.thClassName
                        )}
                      >
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map((row) => (
                    <TableRow
                      key={row.id}
                      data-state={row.getIsSelected() && 'selected'}
                      className='h-12'
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell
                          key={cell.id}
                          className={cn(
                            'py-2',
                            cell.column.columnDef.meta?.className,
                            cell.column.columnDef.meta?.tdClassName
                          )}
                        >
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={columns.length}
                      className='h-28 text-center text-xs text-muted-foreground'
                    >
                      当前筛选条件下暂无匹配的企业客户记录
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          <DataTablePagination table={table} />
        </div>

        {/* 底部批量操作栏 */}
        <DataTableBulkActions table={table} entityName='企业客户'>
          <Button
            variant='outline'
            size='sm'
            className='h-7 text-xs'
            onClick={() => {
              const rows = table.getFilteredSelectedRowModel().rows
              for (const r of rows) {
                if (r.original.state !== 'disabled') {
                  toggleClientStatus(r.original.id)
                }
              }
              table.resetRowSelection()
              toast.success(`已批量停用 ${rows.length} 家选中客户账号`)
            }}
          >
            <Power className='me-1 size-3.5' />
            批量停用
          </Button>
          <Button
            variant='destructive'
            size='sm'
            className='h-7 text-xs'
            onClick={() => {
              const rows = table.getFilteredSelectedRowModel().rows
              const protectedClients = rows.filter(
                (r) => r.original.creditsConsumed > 0
              )
              const deletableIds = rows
                .filter((r) => r.original.creditsConsumed === 0)
                .map((r) => r.original.id)

              if (deletableIds.length > 0) {
                deleteClients(deletableIds)
              }
              table.resetRowSelection()

              if (protectedClients.length > 0) {
                toast.warning(
                  `财务账本红线拦截：${protectedClients.length} 家产生过算力流水的客户仅允许停用，禁止物理删除${
                    deletableIds.length > 0
                      ? `（其余 ${deletableIds.length} 家纯新号已清理）`
                      : ''
                  }`
                )
              } else {
                toast.success(`已清退 ${deletableIds.length} 家零流水测试客户`)
              }
            }}
          >
            <Trash2 className='me-1 size-3.5' />
            清退零流水号
          </Button>
        </DataTableBulkActions>
      </Main>

      <ClientGovernanceSheet
        mode={sheetMode}
        client={activeClient}
        defaultTab={sheetTab}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
      />

      <CreditsAdjustDialog
        client={creditClient}
        open={creditDialogOpen}
        onOpenChange={setCreditDialogOpen}
      />
    </>
  )
}
