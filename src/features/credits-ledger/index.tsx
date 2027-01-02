import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { type ColumnDef, useTable } from '@tanstack/react-table'
import {
  Calculator,
  Coins,
  Copy,
  Download,
  FileText,
  MoreHorizontal,
} from 'lucide-react'
import {
  type AdminUserListItem,
  CREDIT_BIZ_SCENE_LABELS,
  CREDIT_CHANGE_TYPE_LABELS,
  type CreditBillingSnapshot,
  type CreditLedgerItem,
} from '@/contracts/admin-dto'
import { copyToClipboard } from '@/lib/feedback'
import { exportRowsToCsv } from '@/lib/formatters'
import { cn } from '@/lib/utils'
import {
  creditsAdminService,
  notifyAdminError,
  useHasAdminPerm,
  usersAdminService,
} from '@/services/admin'
import {
  DataTableColumnHeader,
  DataTableFacetedFilter,
  type DataTableFeatures,
  dataTableFeatures,
  DataTableFilterCard,
  DataTablePanel,
} from '@/components/data-table'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { CreditsAdjustDialog } from '@/features/users/credits-adjust-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

type QuickWindowKey = 'all' | 'today' | '7d' | 'large'

function resolveLedgerAvatar(item: CreditLedgerItem): {
  ch: string
  badgeVariant: 'primary' | 'success' | 'warning' | 'info' | 'neutral'
} {
  if (item.delta > 0) {
    return item.bizScene === 'plan_grant'
      ? { ch: '赠', badgeVariant: 'info' }
      : { ch: '充', badgeVariant: 'success' }
  }
  if (item.delta < 0) {
    return { ch: '扣', badgeVariant: 'primary' }
  }
  return { ch: '冻', badgeVariant: 'warning' }
}

function matchQuickWindow(item: CreditLedgerItem, win: QuickWindowKey): boolean {
  if (win === 'all') return true
  if (win === 'large') return Math.abs(item.delta) >= 1000
  const datePart = item.createdAt.slice(0, 10)
  if (win === 'today') return datePart === '2027-01-02'
  return datePart >= '2026-12-27'
}

export function CreditsLedgerHub() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/credits-ledger/' })
  const canAdjust = useHasAdminPerm('system:credits:adjust')

  const [list, setList] = useState<CreditLedgerItem[]>([])
  const [billing, setBilling] = useState<CreditBillingSnapshot>({
    creditsPerRmb: 100,
    multiplier: 2.5,
    preFreezeCredits: 20,
    minCreditsPerArticle: 5,
  })
  const [users, setUsers] = useState<AdminUserListItem[]>([])
  const [voucherItem, setVoucherItem] = useState<CreditLedgerItem | null>(null)
  const [adjustOpen, setAdjustOpen] = useState(false)
  const [adjustTargetUser, setAdjustTargetUser] =
    useState<AdminUserListItem | null>(null)
  const [quickWin, setQuickWin] = useState<QuickWindowKey>('all')

  const loadLedger = useCallback(async () => {
    try {
      const [ldgRes, usrRes] = await Promise.all([
        creditsAdminService.listLedger({
          page: 1,
          pageSize: 200,
          userId: search.userId,
        }),
        usersAdminService.list({ page: 1, pageSize: 200 }),
      ])
      setList(ldgRes.list)
      setBilling(ldgRes.billing)
      setUsers(usrRes.list)
    } catch (err) {
      notifyAdminError(err, '加载算力明细账本失败')
    }
  }, [search.userId])

  useEffect(() => {
    void loadLedger()
  }, [loadLedger])

  const windowedList = useMemo(
    () => list.filter((it) => matchQuickWindow(it, quickWin)),
    [list, quickWin]
  )

  const columns = useMemo<ColumnDef<DataTableFeatures, CreditLedgerItem>[]>(
    () => [
      {
        id: 'ledgerEntity',
        accessorFn: (r) =>
          `${r.ledgerUid} ${r.username} ${r.companyName} ${r.refUid} ${r.remark}`,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='流水单号 / 时间' />
        ),
        cell: ({ row }) => {
          const it = row.original
          const av = resolveLedgerAvatar(it)
          return (
            <div className='flex max-w-[260px] min-w-[204px] items-center gap-2.5'>
              <span className='grid size-8 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
                {av.ch}
              </span>
              <div className='flex min-w-0 flex-col gap-0.5'>
                <button
                  type='button'
                  onClick={() => setVoucherItem(it)}
                  className='truncate text-start font-mono text-[13px] leading-5 font-medium text-foreground underline-offset-3 hover:text-primary hover:underline'
                >
                  {it.ledgerUid}
                </button>
                <div className='font-mono text-xs text-[var(--foreground-muted)] tabular-nums'>
                  {it.createdAt}
                </div>
              </div>
            </div>
          )
        },
        enableHiding: false,
      },
      {
        accessorKey: 'companyName',
        header: () => <span>归属客户</span>,
        cell: ({ row }) => {
          const it = row.original
          const shortName = it.companyName
            ? it.companyName.replace(
                /(股份有限公司|有限责任公司|有限公司)$/,
                ''
              )
            : `@${it.username}`
          return (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className='cursor-default text-[13px] whitespace-nowrap text-[var(--foreground-secondary)]'>
                  {shortName}
                </span>
              </TooltipTrigger>
              <TooltipContent className='text-xs'>
                账号 @{it.username} · {it.companyName}
              </TooltipContent>
            </Tooltip>
          )
        },
      },
      {
        accessorKey: 'bizScene',
        header: () => <span>业务场景</span>,
        cell: ({ row }) => {
          const it = row.original
          const av = resolveLedgerAvatar(it)
          return (
            <span className='whitespace-nowrap'>
              <Badge variant={av.badgeVariant}>
                {CREDIT_BIZ_SCENE_LABELS[it.bizScene] || it.bizScene}
              </Badge>
            </span>
          )
        },
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        accessorKey: 'delta',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='算力变动' align='right' />
        ),
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const d = row.original.delta
          return (
            <span
              className={cn(
                'font-mono text-[13px] font-medium whitespace-nowrap tabular-nums',
                d > 0
                  ? 'text-[var(--success-fg)]'
                  : d < 0
                    ? 'text-[var(--foreground-strong)]'
                    : 'text-[var(--foreground-muted)]'
              )}
            >
              {d > 0 ? `+${d.toLocaleString()}` : d.toLocaleString()}
            </span>
          )
        },
      },
      {
        accessorKey: 'balanceAfter',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title='变动后余额'
            align='right'
          />
        ),
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const it = row.original
          const balanceBefore = it.balanceAfter - it.delta
          return (
            <HoverCard openDelay={120}>
              <HoverCardTrigger asChild>
                <button
                  type='button'
                  onClick={() => setVoucherItem(it)}
                  className='border-b border-dashed border-[var(--foreground-muted)]/45 font-mono text-[13px] whitespace-nowrap text-foreground tabular-nums hover:border-primary hover:text-primary'
                >
                  {it.balanceAfter.toLocaleString()}
                </button>
              </HoverCardTrigger>
              <HoverCardContent align='end' className='w-56 p-3 text-xs'>
                <div className='mb-1.5 border-b border-[var(--row-border)] pb-1 font-medium text-[var(--foreground-strong)]'>
                  变动前后账户快照
                </div>
                <div className='space-y-1'>
                  <div className='flex justify-between'>
                    <span className='text-[var(--foreground-tertiary)]'>
                      变动前可用
                    </span>
                    <span className='font-mono tabular-nums'>
                      {balanceBefore.toLocaleString()} 点
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-[var(--foreground-tertiary)]'>
                      变动后可用
                    </span>
                    <span className='font-mono font-medium tabular-nums'>
                      {it.balanceAfter.toLocaleString()} 点
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-[var(--foreground-tertiary)]'>
                      当前冻结池
                    </span>
                    <span className='font-mono tabular-nums'>
                      {it.frozenAfter} 点 (变动{' '}
                      {it.frozenDelta > 0
                        ? `+${it.frozenDelta}`
                        : it.frozenDelta}
                      )
                    </span>
                  </div>
                </div>
              </HoverCardContent>
            </HoverCard>
          )
        },
      },
      {
        id: 'channelOrRef',
        accessorFn: (r) =>
          r.modelCode && r.modelCode !== '-' ? r.modelCode : r.refUid,
        header: () => <span className='ps-5'>关联凭证 / 通道</span>,
        meta: { className: 'ps-5!' },
        cell: ({ row }) => {
          const it = row.original
          const label =
            it.modelCode && it.modelCode !== '-'
              ? `${it.modelCode} · ${it.refUid}`
              : it.refUid
          return (
            <span className='block max-w-[190px] truncate font-mono text-xs whitespace-nowrap text-[var(--foreground-tertiary)]'>
              {label}
            </span>
          )
        },
      },
      /* ========== L2 其余审计快照隐藏列（支持在右上角 [列显隐] 随时展开） ========== */
      {
        id: 'directionFilter',
        accessorFn: (r) =>
          r.delta > 0 ? 'increase' : r.delta < 0 ? 'decrease' : 'freeze',
        header: () => <span>收支方向</span>,
        cell: ({ row }) => (
          <span className='text-xs whitespace-nowrap'>
            {CREDIT_CHANGE_TYPE_LABELS[row.original.changeType] ||
              row.original.changeType}
          </span>
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        id: 'modelFilter',
        accessorFn: (r) =>
          r.modelCode && r.modelCode !== '-' ? r.modelCode : '非推理手工账',
        header: () => <span>模型通道</span>,
        cell: ({ row }) => (
          <span className='font-mono text-xs whitespace-nowrap'>
            {row.original.modelCode}
          </span>
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        accessorKey: 'frozenDelta',
        header: () => <div className='text-end'>冻结变动</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <span className='font-mono text-xs whitespace-nowrap tabular-nums'>
            {row.original.frozenDelta > 0
              ? `+${row.original.frozenDelta}`
              : row.original.frozenDelta}
          </span>
        ),
      },
      {
        accessorKey: 'settledCredits',
        header: () => <div className='text-end'>结算实扣</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <span className='font-mono text-xs whitespace-nowrap tabular-nums'>
            {row.original.settledCredits} 点
          </span>
        ),
      },
      {
        id: 'tokenPair',
        accessorFn: (r) => r.inputTokens + r.outputTokens,
        header: () => <div className='text-end'>输入/输出 Token</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <span className='font-mono text-xs whitespace-nowrap tabular-nums'>
            {row.original.inputTokens.toLocaleString()} /{' '}
            {row.original.outputTokens.toLocaleString()}
          </span>
        ),
      },
      {
        id: 'priceSnapshot',
        accessorFn: (r) => r.multiplier ?? 0,
        header: () => <span>单价与倍率快照</span>,
        cell: ({ row }) => (
          <span className='font-mono text-xs whitespace-nowrap tabular-nums'>
            {row.original.inputPrice !== null
              ? `¥${row.original.inputPrice}/¥${row.original.outputPrice} (${row.original.multiplier}x)`
              : row.original.priceSource}
          </span>
        ),
      },
      {
        accessorKey: 'operatorType',
        header: () => <span>经办主体</span>,
        cell: ({ row }) => (
          <span className='font-mono text-xs whitespace-nowrap'>
            {row.original.operatorType}
          </span>
        ),
      },
      {
        accessorKey: 'remark',
        header: () => <span>账本备注</span>,
        cell: ({ row }) => (
          <span className='block max-w-[180px] truncate text-xs whitespace-nowrap'>
            {row.original.remark}
          </span>
        ),
      },
      {
        id: 'actions',
        header: () => <div className='text-end'>操作</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const it = row.original
          return (
            <div className='flex items-center justify-end gap-0.5 whitespace-nowrap'>
              <Button
                variant='ghost'
                size='xs'
                className='h-7 px-2 font-normal text-[var(--foreground-secondary)] hover:bg-primary/8 hover:text-primary'
                onClick={() => setVoucherItem(it)}
              >
                凭证
              </Button>
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant='ghost'
                    size='icon-xs'
                    aria-label='更多凭证操作'
                  >
                    <MoreHorizontal className='size-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-44'>
                  <DropdownMenuItem onClick={() => setVoucherItem(it)}>
                    <FileText className='size-3.5' />
                    检视完整财务凭单
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() =>
                      void copyToClipboard(it.ledgerUid, '已复制流水单号')
                    }
                  >
                    <Copy className='size-3.5' />
                    复制流水单号
                  </DropdownMenuItem>
                  {canAdjust && (
                    <DropdownMenuItem
                      onClick={() => {
                        const found =
                          users.find((u) => u.id === it.userId) || null
                        setAdjustTargetUser(found)
                        setAdjustOpen(true)
                      }}
                    >
                      <Coins className='size-3.5' />
                      对该客户充值/调账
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
    [canAdjust, users]
  )

  const table = useTable({
    features: dataTableFeatures,
    data: windowedList,
    columns,
    initialState: {
      pagination: { pageIndex: 0, pageSize: 10 },
      columnVisibility: {
        directionFilter: false,
        modelFilter: false,
        frozenDelta: false,
        settledCredits: false,
        tokenPair: false,
        priceSnapshot: false,
        operatorType: false,
        remark: false,
      },
    },
  })

  const modelFacetOptions = useMemo(() => {
    const uniq = Array.from(
      new Set(
        list.map((r) =>
          r.modelCode && r.modelCode !== '-' ? r.modelCode : '非推理手工账'
        )
      )
    )
    return uniq.map((m) => ({ label: m, value: m }))
  }, [list])

  return (
    <>
      <TopBar
        section='商业化与 AI 底座'
        title='算力明细账本'
        onRefresh={() => void loadLedger()}
      />

      <Main>
        {/* 轻量计费口径提示条 */}
        <div className='flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--primary-light-8)] bg-[var(--primary-subtle)] px-4 py-2 text-xs'>
          <div className='flex flex-wrap items-center gap-2 text-foreground'>
            <Calculator className='size-3.5 text-primary' />
            <span className='font-medium'>平台权威核算基准：</span>
            <span className='font-mono text-primary tabular-nums'>
              单篇保底 {billing.minCreditsPerArticle} 点 · 汇率{' '}
              {billing.creditsPerRmb} 点/元 × {billing.multiplier}x 倍率
            </span>
          </div>
          <span className='font-mono text-[var(--foreground-secondary)] tabular-nums'>
            生成前预占冻结 {billing.preFreezeCredits} 点/篇 · 失败自动原路退回
          </span>
        </div>

        <DataTableFilterCard
          table={table}
          searchKey='ledgerEntity'
          searchPlaceholder='搜索流水单号、客户、任务单号...'
          hasExtraFilter={quickWin !== 'all' || Boolean(search.userId)}
          onResetExtra={() => {
            setQuickWin('all')
            void navigate({ to: '/credits-ledger', search: {}, replace: true })
          }}
          extraLeft={
            <>
              <DataTableFacetedFilter
                column={table.getColumn('bizScene')}
                title='业务场景'
                options={Object.entries(CREDIT_BIZ_SCENE_LABELS).map(
                  ([k, lbl]) => ({ label: lbl, value: k })
                )}
              />
              <DataTableFacetedFilter
                column={table.getColumn('directionFilter')}
                title='收支方向'
                options={[
                  { label: '算力增加 (+)', value: 'increase' },
                  { label: '算力扣减 (-)', value: 'decrease' },
                  { label: '冻结预占变动', value: 'freeze' },
                ]}
              />
              <DataTableFacetedFilter
                column={table.getColumn('modelFilter')}
                title='模型通道'
                options={modelFacetOptions}
              />
            </>
          }
          extraRight={
            <div
              role='group'
              aria-label='快捷时间与大额筛选'
              className='inline-flex items-center rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-0.5'
            >
              {(
                [
                  { k: 'all', label: '全部' },
                  { k: 'today', label: '今日' },
                  { k: '7d', label: '近 7 日' },
                  { k: 'large', label: '大额变动' },
                ] as const
              ).map((tab) => {
                const active = quickWin === tab.k
                return (
                  <button
                    key={tab.k}
                    type='button'
                    onClick={() => setQuickWin(tab.k)}
                    className={cn(
                      'inline-flex h-7 items-center rounded-[6px] px-3 text-[13px] transition-colors',
                      active
                        ? 'bg-[var(--surface)] font-medium text-foreground shadow-[0_1px_2px_rgba(15,23,42,0.07)]'
                        : 'text-[var(--foreground-tertiary)] hover:text-foreground'
                    )}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>
          }
        />

        <DataTablePanel
          table={table}
          entityLabel='笔财务算力流水'
          onRefresh={() => void loadLedger()}
          columnLabels={{
            companyName: '归属客户',
            bizScene: '业务场景',
            delta: '算力变动',
            balanceAfter: '变动后余额',
            channelOrRef: '关联凭证 / 通道',
            directionFilter: '收支方向',
            modelFilter: '模型通道',
            frozenDelta: '冻结变动',
            settledCredits: '结算实扣',
            tokenPair: '输入/输出 Token',
            priceSnapshot: '单价与倍率快照',
            operatorType: '经办主体',
            remark: '账本备注',
          }}
          actions={
            <>
              {canAdjust && (
                <Button
                  size='sm'
                  onClick={() => {
                    setAdjustTargetUser(null)
                    setAdjustOpen(true)
                  }}
                >
                  <Coins className='size-3.5' />
                  算力充值 / 调账
                </Button>
              )}
              <Button
                variant='outline'
                size='sm'
                onClick={() =>
                  exportRowsToCsv(
                    'getfa-credits-ledger',
                    [
                      '流水单号',
                      '记账时间',
                      '客户企业',
                      '登录账号',
                      '业务场景',
                      '算力变动',
                      '变动后余额',
                      '关联单据',
                      '备注',
                    ],
                    table
                      .getFilteredRowModel()
                      .rows.map((r) => [
                        r.original.ledgerUid,
                        r.original.createdAt,
                        r.original.companyName,
                        `@${r.original.username}`,
                        CREDIT_BIZ_SCENE_LABELS[r.original.bizScene] ||
                          r.original.bizScene,
                        r.original.delta,
                        r.original.balanceAfter,
                        r.original.refUid,
                        r.original.remark,
                      ])
                  )
                }
              >
                <Download className='size-3.5' />
                导出账单
              </Button>
            </>
          }
        />
      </Main>

      {/* 420px 财务凭证详情抽屉（完整呈现全部 24 个审计快照字段） */}
      <Sheet
        open={Boolean(voucherItem)}
        onOpenChange={(op) => !op && setVoucherItem(null)}
      >
        <SheetContent size='md'>
          <SheetHeader>
            <SheetTitle>算力流水财务核算凭单</SheetTitle>
            <SheetDescription className='font-mono'>
              {voucherItem?.ledgerUid}
            </SheetDescription>
          </SheetHeader>

          {voucherItem && (
            <div className='flex-1 space-y-4 overflow-y-auto p-5 text-xs'>
              <div className='rounded-[10px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-4 text-center'>
                <div className='text-[var(--foreground-tertiary)]'>
                  本笔可用算力净变动
                </div>
                <div
                  className={cn(
                    'mt-1 font-mono text-[26px] leading-8 font-medium tabular-nums',
                    voucherItem.delta >= 0
                      ? 'text-[var(--success-fg)]'
                      : 'text-[var(--foreground-strong)]'
                  )}
                >
                  {voucherItem.delta > 0
                    ? `+${voucherItem.delta.toLocaleString()}`
                    : voucherItem.delta.toLocaleString()}{' '}
                  点
                </div>
                <div className='mt-1 font-mono text-[var(--foreground-tertiary)] tabular-nums'>
                  变动前 {(voucherItem.balanceAfter - voucherItem.delta).toLocaleString()}{' '}
                  → 结算后 {voucherItem.balanceAfter.toLocaleString()}（冻结余{' '}
                  {voucherItem.frozenAfter}）
                </div>
              </div>

              <dl className='divide-y divide-[var(--row-border)]'>
                {[
                  ['记账时间', voucherItem.createdAt],
                  ['归属客户', `@${voucherItem.username}`],
                  ['企业主体', voucherItem.companyName],
                  [
                    '业务场景',
                    CREDIT_BIZ_SCENE_LABELS[voucherItem.bizScene] ||
                      voucherItem.bizScene,
                  ],
                  [
                    '变动方向',
                    CREDIT_CHANGE_TYPE_LABELS[voucherItem.changeType] ||
                      voucherItem.changeType,
                  ],
                  ['执行状态', voucherItem.taskStatus],
                  ['冻结池变动', String(voucherItem.frozenDelta)],
                  ['总资产净变动', String(voucherItem.netDelta)],
                  ['权威结算实扣', `${voucherItem.settledCredits} 点`],
                  [
                    '推理 Token 明细',
                    `输入 ${voucherItem.inputTokens.toLocaleString()} / 输出 ${voucherItem.outputTokens.toLocaleString()} (${voucherItem.callCount} 次)`,
                  ],
                  ['调度通道', voucherItem.channelId],
                  ['模型编码', voucherItem.modelCode],
                  [
                    '快照单价 (百万Tok)',
                    voucherItem.inputPrice !== null
                      ? `输入 ¥${voucherItem.inputPrice} / 输出 ¥${voucherItem.outputPrice}`
                      : '非推理固定记账',
                  ],
                  [
                    '快照计费倍率',
                    voucherItem.multiplier ? `${voucherItem.multiplier}x` : '—',
                  ],
                  ['计价基准来源', voucherItem.priceSource],
                  [
                    '关联业务单据',
                    `${voucherItem.refType} · ${voucherItem.refUid}`,
                  ],
                  [
                    '经办主体',
                    `${voucherItem.operatorType}${voucherItem.operatorId ? ` (#${voucherItem.operatorId})` : ''}`,
                  ],
                ].map(([k, v]) => (
                  <div
                    key={k}
                    className='flex items-center justify-between gap-3 py-2'
                  >
                    <dt className='shrink-0 text-[var(--foreground-tertiary)]'>
                      {k}
                    </dt>
                    <dd className='truncate text-end font-mono text-foreground tabular-nums'>
                      {v}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className='rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-3 leading-5 text-[var(--foreground-secondary)]'>
                <div className='font-medium text-foreground'>财务审计摘要：</div>
                <div>{voucherItem.remark}</div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <CreditsAdjustDialog
        open={adjustOpen}
        onOpenChange={setAdjustOpen}
        user={adjustTargetUser}
        users={users}
        onSuccess={() => void loadLedger()}
      />
    </>
  )
}
