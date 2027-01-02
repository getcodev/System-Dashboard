import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { type ColumnDef, useTable } from '@tanstack/react-table'
import { Calculator, Coins, FileText } from 'lucide-react'
import {
  type AdminUserListItem,
  CREDIT_BIZ_SCENE_LABELS,
  CREDIT_CHANGE_TYPE_LABELS,
  type CreditBillingSnapshot,
  type CreditLedgerItem,
} from '@/contracts/admin-dto'
import {
  creditsAdminService,
  notifyAdminError,
  useHasAdminPerm,
  usersAdminService,
} from '@/services/admin'
import {
  DataTableColumnHeader,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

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

  const sceneFilter = search.bizScene || 'all'
  const typeFilter = search.changeType || 'all'

  const loadLedger = useCallback(async () => {
    try {
      const [ldgRes, usrRes] = await Promise.all([
        creditsAdminService.listLedger({
          page: 1,
          pageSize: 200,
          userId: search.userId,
          bizScene: search.bizScene,
          changeType: search.changeType,
        }),
        usersAdminService.list({ page: 1, pageSize: 200 }),
      ])
      setList(ldgRes.list)
      setBilling(ldgRes.billing)
      setUsers(usrRes.list)
    } catch (err) {
      notifyAdminError(err, '加载算力明细账本失败')
    }
  }, [search.bizScene, search.changeType, search.userId])

  useEffect(() => {
    void loadLedger()
  }, [loadLedger])

  const columns = useMemo<ColumnDef<DataTableFeatures, CreditLedgerItem>[]>(
    () => [
      {
        accessorKey: 'ledgerUid',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='流水单号 / 时间' />
        ),
        cell: ({ row }) => (
          <div className='font-mono text-xs tabular-nums'>
            <button
              type='button'
              onClick={() => setVoucherItem(row.original)}
              className='font-medium text-primary hover:underline'
            >
              {row.original.ledgerUid}
            </button>
            <div className='text-[var(--foreground-muted)]'>
              {row.original.createdAt}
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'username',
        header: '客户账号与企业名',
        cell: ({ row }) => (
          <div className='min-w-[160px]'>
            <div className='font-mono text-xs font-medium text-foreground'>
              @{row.original.username}
            </div>
            <div className='truncate text-xs text-[var(--foreground-tertiary)]'>
              {row.original.companyName}
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'bizScene',
        header: '业务场景 / 变动类型',
        cell: ({ row }) => {
          const ct = row.original.changeType
          return (
            <div className='space-y-0.5'>
              <div className='text-xs font-medium text-foreground'>
                {CREDIT_BIZ_SCENE_LABELS[row.original.bizScene] ||
                  row.original.bizScene}
              </div>
              <Badge
                variant={
                  ct === 'grant' || ct === 'refund'
                    ? 'success'
                    : ct === 'consume'
                      ? 'primary'
                      : 'warning'
                }
              >
                {CREDIT_CHANGE_TYPE_LABELS[ct] || ct}
              </Badge>
            </div>
          )
        },
      },
      {
        accessorKey: 'delta',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title='可用变动 (delta)'
            className='justify-end'
          />
        ),
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const d = row.original.delta
          return (
            <span
              className={`font-mono font-medium tabular-nums ${
                d > 0
                  ? 'text-[var(--success-fg)]'
                  : d < 0
                    ? 'text-[var(--danger-fg)]'
                    : 'text-[var(--foreground-muted)]'
              }`}
            >
              {d > 0 ? `+${d.toLocaleString()}` : d.toLocaleString()}
            </span>
          )
        },
      },
      {
        accessorKey: 'frozenDelta',
        header: () => <div className='text-end'>冻结变动</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <span className='font-mono text-xs text-[var(--foreground-secondary)] tabular-nums'>
            {row.original.frozenDelta > 0
              ? `+${row.original.frozenDelta}`
              : row.original.frozenDelta}
          </span>
        ),
      },
      {
        accessorKey: 'balanceAfter',
        header: () => <div className='text-end'>变动后可用余额</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <div className='text-end font-mono text-xs tabular-nums'>
            <div className='font-medium text-foreground'>
              {row.original.balanceAfter.toLocaleString()}
            </div>
            <div className='text-[var(--foreground-muted)]'>
              冻余 {row.original.frozenAfter}
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'inputTokens',
        header: () => <div className='text-end'>输入/输出 Tokens</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const it = row.original
          if (it.inputTokens === 0 && it.outputTokens === 0) {
            return <span className='font-mono text-xs text-[var(--foreground-muted)]'>-</span>
          }
          return (
            <div className='text-end font-mono text-xs tabular-nums'>
              <div>
                {it.inputTokens.toLocaleString()} /{' '}
                {it.outputTokens.toLocaleString()}
              </div>
              <div className='text-[11px] text-[var(--foreground-muted)]'>
                {it.callCount} 次调用
              </div>
            </div>
          )
        },
      },
      {
        accessorKey: 'modelCode',
        header: '模型通道与单价快照',
        meta: { className: 'ps-6' },
        cell: ({ row }) => {
          const it = row.original
          if (it.modelCode === '-') {
            return (
              <span className='font-mono text-xs text-[var(--foreground-tertiary)]'>
                {it.priceSource}
              </span>
            )
          }
          return (
            <div className='font-mono text-xs tabular-nums'>
              <div className='text-foreground'>{it.modelCode}</div>
              <div className='text-[11px] text-[var(--foreground-tertiary)]'>
                ¥{it.inputPrice}/{it.outputPrice} · {it.multiplier}x
              </div>
            </div>
          )
        },
      },
      {
        accessorKey: 'refUid',
        header: '关联业务单号',
        cell: ({ row }) => (
          <div className='font-mono text-xs text-[var(--foreground-secondary)] tabular-nums'>
            <div>{row.original.refUid}</div>
            <div className='text-[11px] text-[var(--foreground-muted)]'>
              {row.original.refType} · {row.original.operatorType}
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'remark',
        header: '财务账本摘要',
        cell: ({ row }) => (
          <div className='max-w-[220px] truncate text-xs text-[var(--foreground-secondary)]'>
            {row.original.remark}
          </div>
        ),
      },
      {
        id: 'actions',
        header: () => <div className='text-end'>核算凭单</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <Button
            variant='outline'
            size='xs'
            onClick={() => setVoucherItem(row.original)}
          >
            <FileText className='size-3.5' />
            凭单
          </Button>
        ),
      },
    ],
    []
  )

  const table = useTable({
    features: dataTableFeatures,
    data: list,
    columns,
    initialState: {
      pagination: { pageIndex: 0, pageSize: 10 },
      columnVisibility: {
        frozenDelta: false,
      },
    },
  })

  return (
    <>
      <TopBar
        section='商业化与 AI 底座'
        title='算力明细账本'
        onRefresh={() => void loadLedger()}
      />

      <Main>
        {/* 顶栏权威计费公式快照带 */}
        <div className='flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--primary-light-8)] bg-[var(--primary-subtle)] px-4 py-2.5 text-xs'>
          <div className='flex flex-wrap items-center gap-2 text-foreground'>
            <Calculator className='size-4 text-primary' />
            <span className='font-medium'>服务端权威扣费公式：</span>
            <code className='font-mono text-xs text-primary tabular-nums'>
              实扣算力 = max(单篇保底 {billing.minCreditsPerArticle}, ceil(上游RMB成本 ×{' '}
              {billing.creditsPerRmb} 算力/元 × {billing.multiplier}x 倍率))
            </code>
          </div>
          <span className='font-mono text-[var(--foreground-secondary)] tabular-nums'>
            生成前预冻结：{billing.preFreezeCredits} 点/篇 · 事务幂等锁防重记账
          </span>
        </div>

        <DataTableFilterCard
          table={table}
          searchPlaceholder='搜索流水单号、@客户账号、企业名、关联任务单号...'
          hasExtraFilter={sceneFilter !== 'all' || typeFilter !== 'all'}
          onResetExtra={() =>
            void navigate({ to: '/credits-ledger', search: {}, replace: true })
          }
          extraLeft={
            <>
              <Select
                value={sceneFilter}
                onValueChange={(v) =>
                  void navigate({
                    to: '/credits-ledger',
                    search: {
                      ...search,
                      bizScene: v === 'all' ? undefined : v,
                    },
                    replace: true,
                  })
                }
              >
                <SelectTrigger size='sm' className='w-[162px]'>
                  <SelectValue placeholder='业务场景' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>全部业务场景</SelectItem>
                  {Object.entries(CREDIT_BIZ_SCENE_LABELS).map(([k, lbl]) => (
                    <SelectItem key={k} value={k}>
                      {lbl}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={typeFilter}
                onValueChange={(v) =>
                  void navigate({
                    to: '/credits-ledger',
                    search: {
                      ...search,
                      changeType: v === 'all' ? undefined : v,
                    },
                    replace: true,
                  })
                }
              >
                <SelectTrigger size='sm' className='w-[138px]'>
                  <SelectValue placeholder='变动类型' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>全部变动方向</SelectItem>
                  {Object.entries(CREDIT_CHANGE_TYPE_LABELS).map(([k, lbl]) => (
                    <SelectItem key={k} value={k}>
                      {lbl}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
          }
        />

        <DataTablePanel
          table={table}
          entityLabel='笔不可篡改算力流水'
          onRefresh={() => void loadLedger()}
          columnLabels={{
            ledgerUid: '流水单号与时间',
            username: '客户与企业',
            bizScene: '业务场景',
            delta: '可用变动',
            frozenDelta: '冻结变动',
            balanceAfter: '变动后余额',
            inputTokens: '输入/输出 Tokens',
            modelCode: '模型与单价快照',
            refUid: '关联业务单号',
            remark: '财务摘要',
          }}
          actions={
            canAdjust && (
              <Button size='sm' onClick={() => setAdjustOpen(true)}>
                <Coins className='size-3.5' />
                客户算力充值 / 调账
              </Button>
            )
          }
        />
      </Main>

      {/* 360px (size="md") 算力计价核算凭单抽屉 */}
      <Sheet
        open={Boolean(voucherItem)}
        onOpenChange={(op) => !op && setVoucherItem(null)}
      >
        <SheetContent size='md'>
          <SheetHeader>
            <SheetTitle>算力流水计价核算凭单</SheetTitle>
            <SheetDescription className='font-mono'>
              {voucherItem?.ledgerUid}
            </SheetDescription>
          </SheetHeader>

          {voucherItem && (
            <div className='flex-1 space-y-4 overflow-y-auto p-5 text-xs'>
              <div className='rounded-[10px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-3.5 text-center'>
                <div className='text-[var(--foreground-tertiary)]'>
                  本笔可用算力净变动
                </div>
                <div
                  className={`mt-1 font-mono text-[24px] font-medium tabular-nums ${
                    voucherItem.delta >= 0
                      ? 'text-[var(--success-fg)]'
                      : 'text-[var(--foreground-strong)]'
                  }`}
                >
                  {voucherItem.delta > 0
                    ? `+${voucherItem.delta.toLocaleString()}`
                    : voucherItem.delta.toLocaleString()}{' '}
                  点
                </div>
                <div className='mt-1 font-mono text-[var(--foreground-tertiary)] tabular-nums'>
                  结算后可用：{voucherItem.balanceAfter.toLocaleString()} · 冻结余：
                  {voucherItem.frozenAfter}
                </div>
              </div>

              <dl className='divide-y divide-[var(--row-border)]'>
                {[
                  ['记账时间', voucherItem.createdAt],
                  ['归属客户', `@${voucherItem.username}`],
                  ['企业名称', voucherItem.companyName],
                  [
                    '业务场景',
                    CREDIT_BIZ_SCENE_LABELS[voucherItem.bizScene] ||
                      voucherItem.bizScene,
                  ],
                  [
                    '变动类型',
                    CREDIT_CHANGE_TYPE_LABELS[voucherItem.changeType] ||
                      voucherItem.changeType,
                  ],
                  ['任务执行状态', voucherItem.taskStatus],
                  ['冻结池变动', String(voucherItem.frozenDelta)],
                  ['净资产变动', String(voucherItem.netDelta)],
                  ['权威结算实扣', `${voucherItem.settledCredits} 点`],
                  [
                    'Token 明细',
                    `输入 ${voucherItem.inputTokens.toLocaleString()} / 输出 ${voucherItem.outputTokens.toLocaleString()} (${voucherItem.callCount}次)`,
                  ],
                  ['调度通道', voucherItem.channelId],
                  ['模型编码', voucherItem.modelCode],
                  [
                    '快照单价(百万Tok)',
                    voucherItem.inputPrice !== null
                      ? `输入 ¥${voucherItem.inputPrice} / 输出 ¥${voucherItem.outputPrice}`
                      : '非推理固定记账',
                  ],
                  [
                    '快照计费倍率',
                    voucherItem.multiplier ? `${voucherItem.multiplier}x` : '-',
                  ],
                  ['计价来源', voucherItem.priceSource],
                  [
                    '关联业务单据',
                    `${voucherItem.refType} · ${voucherItem.refUid}`,
                  ],
                  [
                    '操作主体',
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
                <div className='font-medium text-foreground'>账本备注：</div>
                <div>{voucherItem.remark}</div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <CreditsAdjustDialog
        open={adjustOpen}
        onOpenChange={setAdjustOpen}
        user={null}
        users={users}
        onSuccess={() => void loadLedger()}
      />
    </>
  )
}
