import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { type ColumnDef, useTable } from '@tanstack/react-table'
import {
  Coins,
  Copy,
  ExternalLink,
  KeyRound,
  Plus,
  Settings2,
  Trash2,
} from 'lucide-react'
import {
  type AdminUserListItem,
  type AdminUserSummary,
  type ProductItem,
  type ProductPlanItem,
} from '@/contracts/admin-dto'
import { appMessage, copyToClipboard } from '@/lib/feedback'
import {
  notifyAdminError,
  productsAdminService,
  useHasAdminPerm,
  usersAdminService,
} from '@/services/admin'
import {
  DataTableColumnHeader,
  type DataTableFeatures,
  dataTableFeatures,
  DataTableFilterCard,
  DataTablePanel,
  DataTableStatusTabs,
} from '@/components/data-table'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { PasswordInput } from '@/components/password-input'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popconfirm } from '@/components/ui/popconfirm'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { ClientGovernanceSheet } from './client-governance-sheet'
import { CreditsAdjustDialog } from './credits-adjust-dialog'

export function UsersManagement() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/users/' })

  const canCreate = useHasAdminPerm('system:user:create')
  const canAdjustCredits = useHasAdminPerm('system:credits:adjust')
  const canImpersonate = useHasAdminPerm('system:user:impersonate')
  const canDelete = useHasAdminPerm('system:user:delete')

  const [users, setUsers] = useState<AdminUserListItem[]>([])
  const [summary, setSummary] = useState<AdminUserSummary>({
    total: 0,
    active: 0,
    trial: 0,
    expiring30d: 0,
    expired: 0,
    disabled: 0,
  })
  const [products, setProducts] = useState<ProductItem[]>([])
  const [plans, setPlans] = useState<ProductPlanItem[]>([])

  const [activeUser, setActiveUser] = useState<AdminUserListItem | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [creditUser, setCreditUser] = useState<AdminUserListItem | null>(null)
  const [creditOpen, setCreditOpen] = useState(false)

  // 新建客户弹窗
  const [createOpen, setCreateOpen] = useState(false)
  const [newUsername, setNewUsername] = useState('')
  const [newPassword, setNewPassword] = useState('Getfa@2027')
  const [newPhone, setNewPhone] = useState('')
  const [newCompany, setNewCompany] = useState('')
  const [newAddress, setNewAddress] = useState('')
  const [newPlanId, setNewPlanId] = useState<string>('1')
  const [creating, setCreating] = useState(false)

  // 30s 一次性代登票据弹窗
  const [ticketInfo, setTicketInfo] = useState<{
    username: string
    ticket: string
    remainSec: number
  } | null>(null)

  const stateTab = search.membershipState || 'all'
  const productFilter = search.productId ? String(search.productId) : 'all'

  const loadAll = useCallback(async () => {
    try {
      const [sumRes, listRes, prodList, planList] = await Promise.all([
        usersAdminService.getSummary(),
        usersAdminService.list({
          page: 1,
          pageSize: 200,
          membershipState: search.membershipState,
          productId: search.productId,
        }),
        productsAdminService.listProducts(),
        productsAdminService.listPlans(),
      ])
      setSummary(sumRes)
      setUsers(listRes.list)
      setProducts(prodList)
      setPlans(planList)
    } catch (err) {
      notifyAdminError(err, '加载终端客户列表失败')
    }
  }, [search.membershipState, search.productId])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  // 30 秒一次性票据倒计时
  useEffect(() => {
    if (!ticketInfo || ticketInfo.remainSec <= 0) return
    const t = window.setInterval(() => {
      setTicketInfo((prev) =>
        prev ? { ...prev, remainSec: Math.max(0, prev.remainSec - 1) } : null
      )
    }, 1000)
    return () => window.clearInterval(t)
  }, [ticketInfo])

  const handleImpersonate = useCallback(async (u: AdminUserListItem) => {
    try {
      const res = await usersAdminService.impersonate(u.id)
      setTicketInfo({
        username: u.username,
        ticket: res.ticket,
        remainSec: res.expiresInSeconds,
      })
      appMessage.success(`已为 @${u.username} 签发 30s 一次性免密代登票据`)
    } catch (err) {
      notifyAdminError(err, '签发代登票据被拦截')
    }
  }, [])

  const handleDelete = useCallback(
    async (u: AdminUserListItem) => {
      try {
        await usersAdminService.remove(u.id)
        appMessage.success(`零算力流水客户 @${u.username} 已物理清退`)
        await loadAll()
      } catch (err) {
        notifyAdminError(err, '客户清退被财务账本红线拦截')
      }
    },
    [loadAll]
  )

  const columns = useMemo<ColumnDef<DataTableFeatures, AdminUserListItem>[]>(
    () => [
      {
        accessorKey: 'username',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='客户账号与企业主体' />
        ),
        cell: ({ row }) => {
          const u = row.original
          return (
            <div className='min-w-[190px]'>
              <div className='flex items-center gap-1.5'>
                <button
                  type='button'
                  onClick={() => {
                    setActiveUser(u)
                    setSheetOpen(true)
                  }}
                  className='font-mono text-[13px] font-medium text-primary hover:underline'
                >
                  @{u.username}
                </button>
                <StatusBadge
                  tone={u.status === 'enabled' ? 'success' : 'danger'}
                  label={u.status === 'enabled' ? '启用' : '停用'}
                />
              </div>
              <div className='mt-0.5 truncate text-xs text-[var(--foreground-secondary)]'>
                {u.companyName || '未填企业全称'}
              </div>
            </div>
          )
        },
      },
      {
        id: 'planName',
        accessorFn: (r) => r.membership?.planName || '未分配',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='当前会员套餐' />
        ),
        cell: ({ row }) => {
          const m = row.original.membership
          if (!m) return <span className='text-xs text-[var(--foreground-muted)]'>-</span>
          const hasOverride =
            m.allowWebPublishOverride !== null ||
            m.allowDesktopPublishOverride !== null ||
            m.allowCustomModelOverride !== null ||
            m.allowCustomStorageOverride !== null ||
            m.storageQuotaMbOverride !== null
          return (
            <div>
              <div className='flex items-center gap-1.5'>
                <Badge
                  variant={
                    m.state === 'expired'
                      ? 'danger'
                      : m.isDefaultTrial
                        ? 'neutral'
                        : 'primary'
                  }
                >
                  {m.planName}
                </Badge>
                {hasOverride && <Badge variant='warning'>含个体覆盖</Badge>}
              </div>
              <div className='mt-0.5 font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                到期：{m.expiresAt.slice(0, 10)}
              </div>
            </div>
          )
        },
      },
      {
        id: 'creditsBalance',
        accessorFn: (r) => r.credits.balance,
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title='可用算力 / 冻结'
            className='justify-end'
          />
        ),
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const c = row.original.credits
          return (
            <div className='text-end font-mono tabular-nums'>
              <div className='font-medium text-foreground'>
                {c.balance.toLocaleString()}
              </div>
              <div className='text-[11px] text-[var(--foreground-muted)]'>
                冻结 {c.frozenBalance} · 累扣 {c.totalConsumed.toLocaleString()}
              </div>
            </div>
          )
        },
      },
      {
        id: 'publishStats',
        accessorFn: (r) => r.stats.totalPublishedCount,
        header: '站点 / 账号 / 累计发稿',
        meta: { className: 'ps-6' },
        cell: ({ row }) => {
          const s = row.original.stats
          const m = row.original.membership
          return (
            <div className='font-mono text-xs text-[var(--foreground-secondary)] tabular-nums'>
              <div>
                网站 {s.websiteCount}/{m?.websiteLimit ?? 0} · 自媒体号{' '}
                {s.mediaAccountCount}
              </div>
              <div className='text-[var(--foreground-tertiary)]'>
                今日 {s.todayPublishedCount} 篇 · 累计 {s.totalPublishedCount} 篇
              </div>
            </div>
          )
        },
      },
      {
        accessorKey: 'lastLoginAt',
        header: '最近登录与联系方式',
        cell: ({ row }) => {
          const u = row.original
          return (
            <div className='font-mono text-xs tabular-nums'>
              <div className='text-foreground'>{u.phone || '-'}</div>
              <div className='text-[var(--foreground-muted)]'>
                {u.lastLoginAt ? u.lastLoginAt.slice(0, 16) : '从未登录'}
              </div>
            </div>
          )
        },
      },
      {
        id: 'actions',
        header: () => <div className='text-end'>治理操作</div>,
        meta: {
          className:
            'sticky right-0 bg-[var(--surface)] group-hover/row:bg-[var(--surface-hover)] text-end',
        },
        cell: ({ row }) => {
          const u = row.original
          return (
            <div className='flex items-center justify-end gap-1'>
              <Button
                variant='outline'
                size='xs'
                onClick={() => {
                  setActiveUser(u)
                  setSheetOpen(true)
                }}
              >
                <Settings2 className='size-3.5' />
                治理
              </Button>

              {canAdjustCredits && (
                <Button
                  variant='ghost'
                  size='xs'
                  onClick={() => {
                    setCreditUser(u)
                    setCreditOpen(true)
                  }}
                >
                  <Coins className='size-3.5' />
                  调账
                </Button>
              )}

              {canImpersonate && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span tabIndex={u.status !== 'enabled' ? 0 : undefined}>
                      <Button
                        variant='ghost'
                        size='xs'
                        disabled={u.status !== 'enabled'}
                        onClick={() => void handleImpersonate(u)}
                      >
                        <KeyRound className='size-3.5' />
                        代登
                      </Button>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>
                    {u.status !== 'enabled'
                      ? '停用冻结态客户禁止签发代登票据'
                      : '签发 30 秒一次性客户端免密代登票据'}
                  </TooltipContent>
                </Tooltip>
              )}

              {canDelete &&
                (u.hasLedgerRecords ? (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span tabIndex={0} className='inline-flex'>
                        <Button
                          variant='ghost'
                          size='icon-xs'
                          disabled
                          aria-label='账本保护禁删'
                        >
                          <Trash2 className='size-3.5' />
                        </Button>
                      </span>
                    </TooltipTrigger>
                    <TooltipContent className='max-w-[260px]'>
                      财务算力账本红线：该客户已产生算力流水记录，严禁物理级联删除，仅允许在「治理」抽屉中停用账号。
                    </TooltipContent>
                  </Tooltip>
                ) : (
                  <Popconfirm
                    variant='destructive'
                    title={`物理清退零流水客户 @${u.username}？`}
                    description='该客户尚无任何算力账本流水，可执行彻底清退。'
                    onConfirm={() => handleDelete(u)}
                  >
                    <Button
                      variant='ghost'
                      size='icon-xs'
                      aria-label={`删除 ${u.username}`}
                      className='text-[var(--danger-fg)] hover:bg-[var(--danger-bg)]'
                    >
                      <Trash2 className='size-3.5' />
                    </Button>
                  </Popconfirm>
                ))}
            </div>
          )
        },
      },
    ],
    [
      canAdjustCredits,
      canDelete,
      canImpersonate,
      handleDelete,
      handleImpersonate,
    ]
  )

  const table = useTable({
    features: dataTableFeatures,
    data: users,
    columns,
    initialState: {
      pagination: { pageIndex: 0, pageSize: 10 },
    },
  })

  const handleCreateUser = async () => {
    setCreating(true)
    try {
      await usersAdminService.create({
        username: newUsername,
        password: newPassword,
        phone: newPhone || undefined,
        companyName: newCompany || undefined,
        address: newAddress || undefined,
        planId: newPlanId === 'none' ? null : Number(newPlanId),
      })
      appMessage.success(`已开通终端客户 @${newUsername}`)
      setCreateOpen(false)
      setNewUsername('')
      setNewPhone('')
      setNewCompany('')
      setNewAddress('')
      await loadAll()
    } catch (err) {
      notifyAdminError(err, '新建客户失败')
    } finally {
      setCreating(false)
    }
  }

  return (
    <>
      <TopBar
        section='客户与履约治理'
        title='终端客户管理'
        onRefresh={() => void loadAll()}
      />

      <Main>
        <DataTableFilterCard
          table={table}
          searchPlaceholder='搜索客户账号、企业全称、手机号...'
          hasExtraFilter={stateTab !== 'all' || productFilter !== 'all'}
          onResetExtra={() =>
            void navigate({ to: '/users', search: {}, replace: true })
          }
          extraLeft={
            <Select
              value={productFilter}
              onValueChange={(v) =>
                void navigate({
                  to: '/users',
                  search: {
                    ...search,
                    productId: v === 'all' ? undefined : Number(v),
                  },
                  replace: true,
                })
              }
            >
              <SelectTrigger size='sm' className='w-[178px]'>
                <SelectValue placeholder='所属产品线' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='all'>全部产品线</SelectItem>
                {products.map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          }
          extraRight={
            <DataTableStatusTabs
              value={stateTab}
              onChange={(val) =>
                void navigate({
                  to: '/users',
                  search: {
                    ...search,
                    membershipState:
                      val === 'all'
                        ? undefined
                        : (val as
                            | 'active'
                            | 'trial'
                            | 'expiring30d'
                            | 'expired'
                            | 'disabled'),
                  },
                  replace: true,
                })
              }
              options={[
                { value: 'all', label: '全部', count: summary.total },
                {
                  value: 'active',
                  label: '正式生效',
                  count: summary.active,
                  dotColor: 'var(--success)',
                },
                {
                  value: 'trial',
                  label: '体验试用',
                  count: summary.trial,
                  dotColor: 'var(--primary)',
                },
                {
                  value: 'expiring30d',
                  label: '30天临期',
                  count: summary.expiring30d,
                  dotColor: 'var(--warning)',
                },
                {
                  value: 'expired',
                  label: '已到期',
                  count: summary.expired,
                  dotColor: 'var(--danger)',
                },
                { value: 'disabled', label: '已停用', count: summary.disabled },
              ]}
            />
          }
        />

        <DataTablePanel
          table={table}
          entityLabel='家终端客户'
          onRefresh={() => void loadAll()}
          columnLabels={{
            username: '客户账号与主体',
            planName: '会员套餐',
            creditsBalance: '算力余额',
            publishStats: '站点与发稿统计',
            lastLoginAt: '最近登录',
          }}
          actions={
            canCreate && (
              <Button size='sm' onClick={() => setCreateOpen(true)}>
                <Plus className='size-3.5' />
                新建终端客户
              </Button>
            )
          }
        />
      </Main>

      {/* 720px 5-Tab 客户全景治理抽屉 */}
      <ClientGovernanceSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        user={activeUser}
        onUpdated={(fresh) => {
          if (fresh) setActiveUser(fresh)
          void loadAll()
        }}
      />

      {/* 560px 算力充值调账弹窗 */}
      <CreditsAdjustDialog
        open={creditOpen}
        onOpenChange={setCreditOpen}
        user={creditUser}
        onSuccess={() => void loadAll()}
      />

      {/* 560px 新建终端客户弹窗 */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>新建终端客户账号</DialogTitle>
            <DialogDescription>
              POST /api/system/users · 若选择含配赠算力的套餐将自动记入首笔开户流水（选「0算力测试」可验证零流水清退）。
            </DialogDescription>
          </DialogHeader>
          <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2'>
            <div className='space-y-1.5'>
              <Label>登录账号 (username)</Label>
              <Input
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                placeholder='例如：nj_ruichi_tech'
                className='font-mono'
              />
            </div>
            <div className='space-y-1.5'>
              <Label>初始登录密码</Label>
              <PasswordInput
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div className='space-y-1.5'>
              <Label>绑定手机号</Label>
              <Input
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder='13800000000'
                className='font-mono'
              />
            </div>
            <div className='space-y-1.5'>
              <Label>初始会员套餐</Label>
              <Select value={newPlanId} onValueChange={setNewPlanId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {plans
                    .filter((p) => p.enabled)
                    .map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>
                        {p.name}（赠 {p.includedCredits} 算力）
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className='space-y-1.5 sm:col-span-2'>
              <Label>企业工商全称</Label>
              <Input
                value={newCompany}
                onChange={(e) => setNewCompany(e.target.value)}
                placeholder='例如：南京睿驰智能装备有限公司'
              />
            </div>
            <div className='space-y-1.5 sm:col-span-2'>
              <Label>企业地址（写入 company_profiles 地址字段）</Label>
              <Input
                value={newAddress}
                onChange={(e) => setNewAddress(e.target.value)}
                placeholder='省市区详细经营地址'
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setCreateOpen(false)}
            >
              取消
            </Button>
            <Button
              size='sm'
              loading={creating}
              onClick={() => void handleCreateUser()}
            >
              确认开户
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 30 秒一次性免密代登票据弹窗 */}
      <Dialog
        open={Boolean(ticketInfo)}
        onOpenChange={(op) => !op && setTicketInfo(null)}
      >
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>一次性客户端免密代登票据已签发</DialogTitle>
            <DialogDescription>
              票据为 64 位单次消费随机串，30 秒后或首次兑换后立即失效，已在操作日志登记留痕。
            </DialogDescription>
          </DialogHeader>
          {ticketInfo && (
            <div className='space-y-3 rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-3.5 text-xs'>
              <div className='flex items-center justify-between'>
                <span>
                  目标客户：<strong className='font-mono'>@{ticketInfo.username}</strong>
                </span>
                <Badge
                  variant={ticketInfo.remainSec > 5 ? 'success' : 'danger'}
                >
                  有效倒计时 {ticketInfo.remainSec}s
                </Badge>
              </div>
              <div className='break-all rounded-[6px] border border-[var(--surface-border)] bg-[var(--surface)] p-2.5 font-mono text-[11px] text-foreground tabular-nums'>
                {ticketInfo.ticket}
              </div>
              <div className='flex items-center justify-end gap-2'>
                <Button
                  variant='outline'
                  size='xs'
                  onClick={() =>
                    void copyToClipboard(
                      `http://localhost:5274/impersonate?ticket=${ticketInfo.ticket}`,
                      '已复制客户端免密代登直达链接'
                    )
                  }
                >
                  <Copy className='size-3.5' />
                  复制客户端代登 URL
                </Button>
                <Button
                  size='xs'
                  disabled={ticketInfo.remainSec <= 0}
                  onClick={() => {
                    appMessage.info(
                      `本地联调环境中将在 :5274 客户端工作台兑换票据 ${ticketInfo.ticket.slice(0, 12)}...`
                    )
                  }}
                >
                  <ExternalLink className='size-3.5' />
                  模拟打开客户端 (:5274)
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
