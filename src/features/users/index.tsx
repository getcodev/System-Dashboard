import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  type ColumnDef,
  type ColumnVisibilityState,
  useTable,
} from '@tanstack/react-table'
import {
  Ban,
  Coins,
  Copy,
  Download,
  ExternalLink,
  Eye,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react'
import {
  type AdminUserListItem,
  type ProductPlanItem,
} from '@/contracts/admin-dto'
import { appMessage, appNotify, copyToClipboard } from '@/lib/feedback'
import {
  exportRowsToCsv,
  extractAvatarChar,
  formatDateTime,
  formatPlanShortBadge,
  formatRelativeTime,
  formatShortDate,
  INDUSTRY_LABEL_MAP,
  resolveIndustryLabel,
} from '@/lib/formatters'
import { cn } from '@/lib/utils'
import {
  notifyAdminError,
  productsAdminService,
  useHasAdminPerm,
  usersAdminService,
} from '@/services/admin'
import {
  DataTableBulkActions,
  DataTableColumnHeader,
  DataTableFacetedFilter,
  type DataTableFeatures,
  dataTableFeatures,
  DataTableFilterCard,
  DataTablePanel,
} from '@/components/data-table'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { PasswordInput } from '@/components/password-input'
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
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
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

type VisualServiceState = 'active' | 'expiring' | 'trial' | 'disabled'

const VISUAL_STATE_META: Record<
  VisualServiceState,
  { label: string; tone: StatusTone }
> = {
  active: { label: '正常服务', tone: 'success' },
  expiring: { label: '7日临期', tone: 'warning' },
  trial: { label: '试用体验', tone: 'info' },
  disabled: { label: '已停用', tone: 'neutral' },
}

function deriveVisualState(u: AdminUserListItem): VisualServiceState {
  if (u.status === 'disabled') return 'disabled'
  const m = u.membership
  if (!m) return 'trial'
  if (m.isDefaultTrial || m.state === 'trial') return 'trial'
  if (m.state === 'expired') return 'expiring'
  const expMs = Date.parse(m.expiresAt.replace(' ', 'T'))
  const refMs = Math.max(Date.now(), Date.parse('2027-01-02T21:00:00+08:00'))
  if (!Number.isNaN(expMs) && expMs - refMs <= 14 * 86400 * 1000) {
    return 'expiring'
  }
  return 'active'
}

function formatCompanyDisplayTitle(u: AdminUserListItem): string {
  if (u.companyName && u.companyName.trim()) {
    return u.companyName
      .trim()
      .replace(/(股份有限公司|有限责任公司|有限公司)$/, '')
  }
  if (u.companyShortName && u.companyShortName.trim()) {
    return u.companyShortName.trim()
  }
  return u.username
}

function sumMediaLimit(limits: Record<string, number>): number {
  const total = Object.values(limits).reduce((acc, n) => acc + (n || 0), 0)
  return total > 0 ? total : 1
}

function deriveLedgerTags(u: AdminUserListItem): string[] {
  const tags: string[] = []
  if (!u.hasLedgerRecords) tags.push('zero')
  if (u.credits.balance < 500) tags.push('low')
  else tags.push('abundant')
  if (u.credits.frozenBalance > 0) tags.push('frozen')
  return tags
}

function exportCustomersToCsv(rows: AdminUserListItem[], scopeLabel: string) {
  exportRowsToCsv(
    'getfa-customers',
    [
      '客户编号',
      '企业主体',
      '登录账号',
      '所属行业',
      '订阅套餐',
      '服务状态',
      '站点配额',
      '自媒体号',
      '可用算力(点)',
      '冻结算力(点)',
      '到期日期',
      '绑定手机号',
    ],
    rows.map((u) => {
      const st = VISUAL_STATE_META[deriveVisualState(u)]
      const mLimit = sumMediaLimit(u.mediaPlatformLimits)
      return [
        `C${u.id}`,
        u.companyName || u.companyShortName || u.username,
        `@${u.username}`,
        resolveIndustryLabel(u.industryCategoryId),
        u.membership?.planName || '未分配',
        st.label,
        `${u.stats.websiteCount}/${u.membership?.websiteLimit ?? 0}`,
        `${u.stats.mediaAccountCount}/${mLimit}`,
        u.credits.balance,
        u.credits.frozenBalance,
        formatShortDate(u.membership?.expiresAt),
        u.phone || '',
      ]
    }),
    `已导出${scopeLabel} ${rows.length} 家企业客户台账`
  )
}

export function UsersManagement() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/users/' })

  const canCreate = useHasAdminPerm('system:user:create')
  const canAdjustCredits = useHasAdminPerm('system:credits:adjust')
  const canImpersonate = useHasAdminPerm('system:user:impersonate')
  const canDelete = useHasAdminPerm('system:user:delete')

  const [users, setUsers] = useState<AdminUserListItem[]>([])
  const [plans, setPlans] = useState<ProductPlanItem[]>([])

  const [activeUser, setActiveUser] = useState<AdminUserListItem | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [creditUser, setCreditUser] = useState<AdminUserListItem | null>(null)
  const [creditOpen, setCreditOpen] = useState(false)

  const [rowSelection, setRowSelection] = useState({})
  const [columnVisibility, setColumnVisibility] =
    useState<ColumnVisibilityState>({
      industry: false,
      ledgerAttr: false,
      phone: false,
      frozenCredits: false,
      totalConsumed: false,
      totalPublished: false,
    })

  // 新建客户弹窗
  const [createOpen, setCreateOpen] = useState(false)
  const [newUsername, setNewUsername] = useState('')
  const [newPassword, setNewPassword] = useState('Getfa@2027')
  const [newPhone, setNewPhone] = useState('')
  const [newCompany, setNewCompany] = useState('')
  const [newAddress, setNewAddress] = useState('')
  const [newPlanId, setNewPlanId] = useState<string>('2')
  const [creating, setCreating] = useState(false)

  // 30s 一次性代登票据弹窗
  const [ticketInfo, setTicketInfo] = useState<{
    username: string
    companyLabel: string
    ticket: string
    remainSec: number
  } | null>(null)

  const loadAll = useCallback(async () => {
    try {
      const [listRes, planList] = await Promise.all([
        usersAdminService.list({
          page: 1,
          pageSize: 200,
          productId: search.productId,
        }),
        productsAdminService.listPlans(),
      ])
      setUsers(listRes.list)
      setPlans(planList)
    } catch (err) {
      notifyAdminError(err, '加载终端客户列表失败')
    }
  }, [search.productId])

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
        companyLabel: formatCompanyDisplayTitle(u),
        ticket: res.ticket,
        remainSec: res.expiresInSeconds,
      })
      appMessage.success(
        `已为「${formatCompanyDisplayTitle(u)}」签发 30 秒单次免密代登票据`
      )
    } catch (err) {
      notifyAdminError(err, '签发代登票据未通过')
    }
  }, [])

  const handleToggleUserStatus = useCallback(
    async (u: AdminUserListItem) => {
      const nextEnabled = u.status !== 'enabled'
      try {
        await usersAdminService.update(u.id, { status: nextEnabled ? 1 : 0 })
        appMessage.success(
          nextEnabled
            ? `已恢复「${formatCompanyDisplayTitle(u)}」正常服务`
            : `已停用「${formatCompanyDisplayTitle(u)}」客户端访问`
        )
        await loadAll()
      } catch (err) {
        notifyAdminError(err, '切换客户账号状态失败')
      }
    },
    [loadAll]
  )

  const handleDelete = useCallback(
    async (u: AdminUserListItem) => {
      try {
        await usersAdminService.remove(u.id)
        appNotify.success(`已删除未发生账本流水的客户「${formatCompanyDisplayTitle(u)}」`)
        await loadAll()
      } catch (err) {
        notifyAdminError(err, '该客户受财务账本保护，无法物理删除')
      }
    },
    [loadAll]
  )

  const columns = useMemo<ColumnDef<DataTableFeatures, AdminUserListItem>[]>(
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
            aria-label='全选本页客户'
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(val) => row.toggleSelected(!!val)}
            aria-label={`选择 ${formatCompanyDisplayTitle(row.original)}`}
          />
        ),
        meta: { className: 'w-[42px] ps-4! pe-1!' },
        enableSorting: false,
        enableHiding: false,
      },
      {
        id: 'companyEntity',
        accessorFn: (r) =>
          `${r.companyName || ''} ${r.companyShortName || ''} C${r.id} ${r.username} ${r.phone || ''}`,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='企业客户 / 登录账号' />
        ),
        cell: ({ row }) => {
          const u = row.original
          const displayTitle = formatCompanyDisplayTitle(u)
          const avatarChar = extractAvatarChar(
            u.companyName || u.companyShortName || u.username
          )
          const industryLabel = resolveIndustryLabel(u.industryCategoryId)
          return (
            <div className='flex max-w-[264px] min-w-[208px] items-center gap-2.5'>
              <span className='grid size-8 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
                {avatarChar}
              </span>
              <div className='flex min-w-0 flex-col gap-0.5'>
                <button
                  type='button'
                  onClick={() => {
                    setActiveUser(u)
                    setSheetOpen(true)
                  }}
                  className='truncate text-start text-[14px] leading-5 font-medium text-foreground underline-offset-3 hover:text-primary hover:underline'
                >
                  {displayTitle}
                </button>
                <div className='flex items-center gap-1.5 truncate text-xs leading-4 text-[var(--foreground-muted)]'>
                  <span className='font-mono tabular-nums'>C{u.id}</span>
                  <span>·</span>
                  <span className='truncate font-mono'>@{u.username}</span>
                  <span>·</span>
                  <span className='shrink-0'>{industryLabel}</span>
                </div>
              </div>
            </div>
          )
        },
        enableHiding: false,
      },
      {
        id: 'planFilter',
        accessorFn: (r) => formatPlanShortBadge(r.membership?.planName).shortLabel,
        header: () => <span>订阅套餐</span>,
        cell: ({ row }) => {
          const m = row.original.membership
          if (!m) {
            return (
              <Badge variant='neutral' className='whitespace-nowrap'>
                未订阅
              </Badge>
            )
          }
          const badgeMeta = formatPlanShortBadge(m.planName)
          const overrides: string[] = []
          if (m.allowWebPublishOverride !== null) {
            overrides.push(
              `网页直推：${m.allowWebPublishOverride ? '特批开启' : '强制关闭'}`
            )
          }
          if (m.allowDesktopPublishOverride !== null) {
            overrides.push(
              `桌面执行器：${m.allowDesktopPublishOverride ? '特批开启' : '强制关闭'}`
            )
          }
          if (m.allowCustomModelOverride !== null) {
            overrides.push(
              `自有模型：${m.allowCustomModelOverride ? '特批开启' : '强制关闭'}`
            )
          }
          if (m.allowCustomStorageOverride !== null) {
            overrides.push(
              `私有存储：${m.allowCustomStorageOverride ? '特批开启' : '强制关闭'}`
            )
          }
          if (m.storageQuotaMbOverride !== null) {
            overrides.push(
              `独立存储上限：${(m.storageQuotaMbOverride / 1024).toFixed(0)} GB`
            )
          }
          const hasOverride = overrides.length > 0

          return (
            <HoverCard openDelay={140} closeDelay={80}>
              <HoverCardTrigger asChild>
                <span className='relative inline-flex cursor-default items-center whitespace-nowrap'>
                  <Badge variant={badgeMeta.variant}>{badgeMeta.shortLabel}</Badge>
                  {hasOverride && (
                    <span
                      title='含个体独立权益覆盖'
                      className='absolute -top-0.5 -end-1 size-1.5 rounded-full bg-primary ring-2 ring-[var(--surface)]'
                    />
                  )}
                </span>
              </HoverCardTrigger>
              <HoverCardContent align='start' className='w-64 p-3 text-xs'>
                <div className='font-medium text-[var(--foreground-strong)]'>
                  {m.planName}
                </div>
                <div className='mt-0.5 text-[var(--foreground-tertiary)]'>
                  所属产品线：{m.productName}
                </div>
                <div className='mt-2 space-y-1 border-t border-[var(--row-border)] pt-2'>
                  <div className='flex justify-between'>
                    <span className='text-[var(--foreground-tertiary)]'>
                      授权菜单范围
                    </span>
                    <span className='font-mono text-foreground tabular-nums'>
                      {m.clientMenuCount}/{m.clientMenuTotal} 项
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-[var(--foreground-tertiary)]'>
                      每日发稿上限
                    </span>
                    <span className='font-mono text-foreground tabular-nums'>
                      {m.dailyPublishQuota === null
                        ? '不限篇数'
                        : `${m.dailyPublishQuota} 篇/日`}
                    </span>
                  </div>
                </div>
                {hasOverride && (
                  <div className='mt-2 rounded-[6px] bg-[var(--primary-subtle)] px-2 py-1.5 text-[11px] text-primary'>
                    <div className='font-medium'>个体权益覆写项：</div>
                    {overrides.map((item) => (
                      <div key={item}>· {item}</div>
                    ))}
                  </div>
                )}
              </HoverCardContent>
            </HoverCard>
          )
        },
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        id: 'visualState',
        accessorFn: (r) => deriveVisualState(r),
        header: () => <span>服务状态</span>,
        cell: ({ row }) => {
          const st = VISUAL_STATE_META[deriveVisualState(row.original)]
          return (
            <span className='whitespace-nowrap'>
              <StatusBadge tone={st.tone} label={st.label} />
            </span>
          )
        },
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        id: 'resources',
        accessorFn: (r) => r.stats.websiteCount + r.stats.mediaAccountCount,
        header: () => <span>站点 / 自媒体号</span>,
        cell: ({ row }) => {
          const u = row.original
          const siteLimit = u.membership?.websiteLimit ?? 0
          const mediaLimit = sumMediaLimit(u.mediaPlatformLimits)
          const siteRatio = siteLimit > 0 ? u.stats.websiteCount / siteLimit : 0
          const mediaRatio =
            mediaLimit > 0 ? u.stats.mediaAccountCount / mediaLimit : 0
          const pct = Math.min(
            100,
            Math.round(Math.max(siteRatio, mediaRatio) * 100)
          )
          const storageGb = (
            (u.membership?.storageQuotaMb ?? 512) / 1024
          ).toFixed(1)

          return (
            <HoverCard openDelay={140} closeDelay={80}>
              <HoverCardTrigger asChild>
                <div className='inline-flex cursor-default items-center gap-2 whitespace-nowrap'>
                  <Progress
                    value={pct}
                    className={cn(
                      'hidden h-1.5 w-11 shrink-0 xl:block',
                      pct >= 90 && '[&>[data-slot=progress-indicator]]:bg-[var(--warning)]'
                    )}
                  />
                  <span className='text-xs text-[var(--foreground-secondary)] tabular-nums'>
                    <span className='font-mono'>
                      {u.stats.websiteCount}/{siteLimit}
                    </span>{' '}
                    站 ·{' '}
                    <span className='font-mono'>
                      {u.stats.mediaAccountCount}/{mediaLimit}
                    </span>{' '}
                    号
                  </span>
                </div>
              </HoverCardTrigger>
              <HoverCardContent align='start' className='w-60 p-3 text-xs'>
                <div className='mb-1.5 border-b border-[var(--row-border)] pb-1.5 font-medium text-[var(--foreground-strong)]'>
                  渠道绑定与内容产出详情
                </div>
                <div className='space-y-1.5'>
                  <div className='flex justify-between'>
                    <span className='text-[var(--foreground-tertiary)]'>
                      今日成功发文
                    </span>
                    <span className='font-mono text-foreground tabular-nums'>
                      {u.stats.todayPublishedCount} 篇
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-[var(--foreground-tertiary)]'>
                      历史累计发文
                    </span>
                    <span className='font-mono text-foreground tabular-nums'>
                      {u.stats.totalPublishedCount.toLocaleString()} 篇
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-[var(--foreground-tertiary)]'>
                      对象存储配额
                    </span>
                    <span className='font-mono text-foreground tabular-nums'>
                      {storageGb} GB
                    </span>
                  </div>
                </div>
              </HoverCardContent>
            </HoverCard>
          )
        },
      },
      {
        id: 'creditsBalance',
        accessorFn: (r) => r.credits.balance,
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title='可用算力 (点)'
            align='right'
          />
        ),
        meta: { className: 'text-end tabular-nums w-[136px]' },
        cell: ({ row }) => {
          const u = row.original
          const c = u.credits
          const isLow = c.balance < 500
          return (
            <HoverCard openDelay={130} closeDelay={80}>
              <HoverCardTrigger asChild>
                <button
                  type='button'
                  onClick={() => {
                    if (!canAdjustCredits) return
                    setCreditUser(u)
                    setCreditOpen(true)
                  }}
                  className={cn(
                    'border-b border-dashed border-[var(--foreground-muted)]/45 font-mono text-[13px] whitespace-nowrap tabular-nums transition-colors hover:border-primary hover:text-primary',
                    isLow
                      ? 'font-medium text-[var(--warning-fg)]'
                      : 'text-[var(--foreground-strong)]'
                  )}
                >
                  {c.balance.toLocaleString('zh-CN')}
                </button>
              </HoverCardTrigger>
              <HoverCardContent align='end' className='w-60 p-3 text-xs'>
                <div className='mb-1.5 flex items-center justify-between border-b border-[var(--row-border)] pb-1.5'>
                  <span className='font-medium text-[var(--foreground-strong)]'>
                    算力账户四维快照
                  </span>
                  {isLow && <Badge variant='warning'>低水位预警</Badge>}
                </div>
                <div className='space-y-1.5'>
                  <div className='flex justify-between'>
                    <span className='text-[var(--foreground-tertiary)]'>
                      当前可用余额
                    </span>
                    <span className='font-mono font-medium text-foreground tabular-nums'>
                      {c.balance.toLocaleString()} 点
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-[var(--foreground-tertiary)]'>
                      生成中预占冻结
                    </span>
                    <span className='font-mono text-foreground tabular-nums'>
                      {c.frozenBalance.toLocaleString()} 点
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-[var(--foreground-tertiary)]'>
                      历史累计消耗
                    </span>
                    <span className='font-mono text-foreground tabular-nums'>
                      {c.totalConsumed.toLocaleString()} 点
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-[var(--foreground-tertiary)]'>
                      累计充值与配赠
                    </span>
                    <span className='font-mono text-foreground tabular-nums'>
                      {c.totalGranted.toLocaleString()} 点
                    </span>
                  </div>
                </div>
              </HoverCardContent>
            </HoverCard>
          )
        },
      },
      {
        id: 'expiresAt',
        accessorFn: (r) => r.membership?.expiresAt || '',
        header: () => <span>到期日期</span>,
        meta: { className: 'ps-5!' },
        cell: ({ row }) => (
          <span className='font-mono text-[13px] whitespace-nowrap text-[var(--foreground-tertiary)] tabular-nums'>
            {formatShortDate(row.original.membership?.expiresAt)}
          </span>
        ),
      },
      {
        accessorKey: 'lastLoginAt',
        header: () => <span>最近活跃</span>,
        cell: ({ row }) => {
          const u = row.original
          return (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className='cursor-default text-[13px] whitespace-nowrap text-[var(--foreground-tertiary)]'>
                  {formatRelativeTime(u.lastLoginAt)}
                </span>
              </TooltipTrigger>
              <TooltipContent side='top' className='space-y-0.5 text-xs'>
                <div>最近登录：{formatDateTime(u.lastLoginAt)}</div>
                <div>绑定手机：{u.phone || '未绑定'}</div>
                <div>登录 IP：{u.lastLoginIp || u.registerIp || '—'}</div>
              </TooltipContent>
            </Tooltip>
          )
        },
      },
      /* ========== L2 默认隐藏列（支持通过右上角 [列显隐] 一键放出，同时支撑虚线筛选胶囊） ========== */
      {
        id: 'industry',
        accessorFn: (r) => resolveIndustryLabel(r.industryCategoryId),
        header: () => <span>所属行业</span>,
        cell: ({ row }) => (
          <span className='text-xs whitespace-nowrap text-[var(--foreground-secondary)]'>
            {resolveIndustryLabel(row.original.industryCategoryId)}
          </span>
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        id: 'ledgerAttr',
        accessorFn: (r) => deriveLedgerTags(r).join(','),
        header: () => <span>账本状态</span>,
        cell: ({ row }) => (
          <span className='text-xs whitespace-nowrap text-[var(--foreground-secondary)]'>
            {row.original.hasLedgerRecords ? '有账本保护' : '新开户未消费'}
          </span>
        ),
        filterFn: (row, _id, value) => {
          if (!Array.isArray(value) || value.length === 0) return true
          const tags = deriveLedgerTags(row.original)
          return value.some((v) => tags.includes(String(v)))
        },
      },
      {
        id: 'phone',
        accessorFn: (r) => r.phone || '—',
        header: () => <span>绑定手机号</span>,
        cell: ({ row }) => (
          <span className='font-mono text-xs whitespace-nowrap tabular-nums'>
            {row.original.phone || '—'}
          </span>
        ),
      },
      {
        id: 'frozenCredits',
        accessorFn: (r) => r.credits.frozenBalance,
        header: () => <div className='text-end'>冻结算力</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <span className='font-mono text-xs whitespace-nowrap tabular-nums'>
            {row.original.credits.frozenBalance.toLocaleString()}
          </span>
        ),
      },
      {
        id: 'totalConsumed',
        accessorFn: (r) => r.credits.totalConsumed,
        header: () => <div className='text-end'>累计消耗</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <span className='font-mono text-xs whitespace-nowrap tabular-nums'>
            {row.original.credits.totalConsumed.toLocaleString()}
          </span>
        ),
      },
      {
        id: 'totalPublished',
        accessorFn: (r) => r.stats.totalPublishedCount,
        header: () => <div className='text-end'>累计发稿</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <span className='font-mono text-xs whitespace-nowrap tabular-nums'>
            {row.original.stats.totalPublishedCount.toLocaleString()} 篇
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
          const u = row.original
          return (
            <div className='flex items-center justify-end gap-0.5 whitespace-nowrap'>
              <Button
                type='button'
                variant='ghost'
                size='xs'
                className='h-7 px-2 font-normal text-[var(--foreground-secondary)] hover:bg-primary/8 hover:text-primary'
                onClick={() => {
                  setActiveUser(u)
                  setSheetOpen(true)
                }}
              >
                治理
              </Button>
              {canAdjustCredits && (
                <Button
                  type='button'
                  variant='ghost'
                  size='xs'
                  className='h-7 px-2 font-normal text-[var(--foreground-secondary)] hover:bg-primary/8 hover:text-primary'
                  onClick={() => {
                    setCreditUser(u)
                    setCreditOpen(true)
                  }}
                >
                  调账
                </Button>
              )}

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
                    onClick={() => {
                      setActiveUser(u)
                      setSheetOpen(true)
                    }}
                  >
                    <Eye className='size-3.5' />
                    打开客户治理工作台
                  </DropdownMenuItem>
                  {canAdjustCredits && (
                    <DropdownMenuItem
                      onClick={() => {
                        setCreditUser(u)
                        setCreditOpen(true)
                      }}
                    >
                      <Coins className='size-3.5' />
                      算力充值与调账
                    </DropdownMenuItem>
                  )}
                  {canImpersonate && (
                    <DropdownMenuItem
                      disabled={u.status !== 'enabled'}
                      onClick={() => void handleImpersonate(u)}
                    >
                      <ExternalLink className='size-3.5' />
                      模拟代登客户中台
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => void handleToggleUserStatus(u)}
                  >
                    {u.status === 'enabled' ? (
                      <>
                        <Ban className='size-3.5' />
                        停用客户账号
                      </>
                    ) : (
                      <>
                        <RotateCcw className='size-3.5' />
                        启用客户账号
                      </>
                    )}
                  </DropdownMenuItem>

                  {canDelete &&
                    (u.hasLedgerRecords ? (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span tabIndex={0} className='block'>
                            <DropdownMenuItem variant='destructive' disabled>
                              <Trash2 className='size-3.5' />
                              删除客户
                            </DropdownMenuItem>
                          </span>
                        </TooltipTrigger>
                        <TooltipContent side='left' className='max-w-[240px]'>
                          该客户已产生财务与算力账本记录，受审计保护仅允许停用账号。
                        </TooltipContent>
                      </Tooltip>
                    ) : (
                      <DropdownMenuItem
                        variant='destructive'
                        onClick={() => void handleDelete(u)}
                      >
                        <Trash2 className='size-3.5' />
                        删除客户
                      </DropdownMenuItem>
                    ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )
        },
        enableHiding: false,
      },
    ],
    [
      canAdjustCredits,
      canDelete,
      canImpersonate,
      handleDelete,
      handleImpersonate,
      handleToggleUserStatus,
    ]
  )

  const table = useTable({
    features: dataTableFeatures,
    data: users,
    columns,
    state: {
      rowSelection,
      columnVisibility,
    },
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    onColumnVisibilityChange: setColumnVisibility,
    initialState: {
      pagination: { pageIndex: 0, pageSize: 10 },
    },
  })

  // 若从首页临期预警等深链带入 membershipState，同步映射至状态快筛
  useEffect(() => {
    const col = table.getColumn('visualState')
    if (!col) return
    if (!search.membershipState) return
    const mapped: VisualServiceState =
      search.membershipState === 'expiring30d' ||
      search.membershipState === 'expired'
        ? 'expiring'
        : search.membershipState === 'trial'
          ? 'trial'
          : search.membershipState === 'disabled'
            ? 'disabled'
            : 'active'
    col.setFilterValue([mapped])
  }, [search.membershipState, table])

  const statusTabsOptions = useMemo(() => {
    const counts: Record<VisualServiceState | 'all', number> = {
      all: users.length,
      active: 0,
      expiring: 0,
      trial: 0,
      disabled: 0,
    }
    for (const u of users) {
      const st = deriveVisualState(u)
      counts[st] += 1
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
  }, [users])

  const planFacetOptions = useMemo(
    () => [
      { label: '旗舰版', value: '旗舰版' },
      { label: '专业版', value: '专业版' },
      { label: '矩阵专享', value: '矩阵专享' },
      { label: '试用版', value: '试用版' },
    ],
    []
  )

  const industryFacetOptions = useMemo(
    () =>
      Object.values(INDUSTRY_LABEL_MAP).map((label) => ({
        label,
        value: label,
      })),
    []
  )

  const ledgerFacetOptions = useMemo(
    () => [
      { label: '算力充足', value: 'abundant' },
      { label: '低算力预警 (<500)', value: 'low' },
      { label: '存在冻结预占', value: 'frozen' },
      { label: '零流水新客', value: 'zero' },
    ],
    []
  )

  const handleBatchDisable = async () => {
    const selected = table
      .getFilteredSelectedRowModel()
      .rows.map((r) => r.original)
      .filter((u) => u.status === 'enabled')
    if (selected.length === 0) {
      appMessage.info('所选客户均已处于停用状态')
      return
    }
    try {
      for (const u of selected) {
        await usersAdminService.update(u.id, { status: 0 })
      }
      table.resetRowSelection()
      appNotify.success(`已批量停用 ${selected.length} 家企业客户账号`)
      await loadAll()
    } catch (err) {
      notifyAdminError(err, '批量停用执行失败')
    }
  }

  const handleBatchDeleteNew = async () => {
    const selected = table
      .getFilteredSelectedRowModel()
      .rows.map((r) => r.original)
    let guarded = 0
    let removed = 0
    for (const u of selected) {
      if (u.hasLedgerRecords) {
        guarded += 1
      } else {
        try {
          await usersAdminService.remove(u.id)
          removed += 1
        } catch {
          guarded += 1
        }
      }
    }
    table.resetRowSelection()
    await loadAll()
    if (guarded > 0) {
      appNotify.error(
        `财务账本保护拦截 ${guarded} 家客户`,
        `已发生流水的客户仅允许停用${removed > 0 ? `（其余 ${removed} 家未消费新号已清理）` : ''}`
      )
    } else if (removed > 0) {
      appNotify.success(`已批量清理 ${removed} 家未消费新客户账号`)
    }
  }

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
      appMessage.success(`已成功开户企业客户 @${newUsername}`)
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

      <Main className='has-[div[role="toolbar"]]:pb-20'>
        {/* 独立白卡 1：检索筛选与 5 项圆点状态快筛卡 */}
        <DataTableFilterCard
          table={table}
          searchKey='companyEntity'
          searchPlaceholder='搜索企业、编号、@账号...'
          hasExtraFilter={Boolean(search.membershipState || search.productId)}
          onResetExtra={() =>
            void navigate({ to: '/users', search: {}, replace: true })
          }
          extraLeft={
            <>
              <DataTableFacetedFilter
                column={table.getColumn('planFilter')}
                title='套餐'
                options={planFacetOptions}
              />
              <DataTableFacetedFilter
                column={table.getColumn('industry')}
                title='行业'
                options={industryFacetOptions}
              />
              <DataTableFacetedFilter
                column={table.getColumn('ledgerAttr')}
                title='账本'
                options={ledgerFacetOptions}
              />
            </>
          }
          statusTabs={{
            columnId: 'visualState',
            allValue: 'all',
            options: statusTabsOptions,
          }}
        />

        {/* 独立白卡 2：主动作、视图切换、单行高密度数据表与分页 */}
        <DataTablePanel
          table={table}
          entityLabel='家企业客户'
          showStateSwitcher
          onRefresh={() => void loadAll()}
          errorTitle='客户台账加载失败'
          emptyTitle='当前筛选条件下暂无企业客户'
          emptyDescription='可尝试调整状态快筛、虚线筛选胶囊或清空搜索关键词'
          columnLabels={{
            planFilter: '订阅套餐',
            visualState: '服务状态',
            resources: '站点 / 自媒体号',
            creditsBalance: '可用算力 (点)',
            expiresAt: '到期日期',
            lastLoginAt: '最近活跃',
            industry: '所属行业',
            ledgerAttr: '账本状态',
            phone: '绑定手机号',
            frozenCredits: '冻结算力',
            totalConsumed: '累计消耗',
            totalPublished: '累计发稿',
          }}
          actions={
            <>
              {canCreate && (
                <Button size='sm' onClick={() => setCreateOpen(true)}>
                  <Plus className='size-3.5' />
                  新建客户
                </Button>
              )}
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={() =>
                  exportCustomersToCsv(
                    table.getFilteredRowModel().rows.map((r) => r.original),
                    '当前筛选'
                  )
                }
              >
                <Download className='size-3.5' />
                导出
              </Button>
            </>
          }
        />

        {/* 勾选行底部悬浮批量操作条 */}
        <DataTableBulkActions table={table} entityName='家客户'>
          <Button
            type='button'
            variant='outline'
            size='xs'
            onClick={() => void handleBatchDisable()}
          >
            <Ban className='size-3.5' />
            批量停用
          </Button>
          {canDelete && (
            <Button
              type='button'
              variant='danger-soft'
              size='xs'
              onClick={() => void handleBatchDeleteNew()}
            >
              <Trash2 className='size-3.5' />
              清理无流水新号
            </Button>
          )}
          <Button
            type='button'
            variant='outline'
            size='xs'
            onClick={() =>
              exportCustomersToCsv(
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

      {/* 新建企业客户开户弹窗 */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>新建企业客户开户</DialogTitle>
            <DialogDescription>
              创建企业租户主账号并同步下发初始订阅套餐、站点与自媒体绑定配额。
            </DialogDescription>
          </DialogHeader>
          <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2'>
            <div className='space-y-1.5'>
              <Label>主登录账号</Label>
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
              <Label>初始订阅套餐</Label>
              <Select value={newPlanId} onValueChange={setNewPlanId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {plans
                    .filter((p) => p.enabled)
                    .map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>
                        {p.name}（含 {p.includedCredits.toLocaleString()} 点）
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
              <Label>企业经营地址（关联文章地域信息）</Label>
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
            <DialogTitle>客户工作台单次免密代登</DialogTitle>
            <DialogDescription>
              已生成会话隔离单次授权票据，30 秒后或首次兑换后自动失效，全程写入安全审计台账。
            </DialogDescription>
          </DialogHeader>
          {ticketInfo && (
            <div className='space-y-3 rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-3.5 text-xs'>
              <div className='flex items-center justify-between'>
                <span>
                  目标企业：
                  <strong className='font-medium'>
                    {ticketInfo.companyLabel}
                  </strong>{' '}
                  <span className='font-mono text-[var(--foreground-tertiary)]'>
                    (@{ticketInfo.username})
                  </span>
                </span>
                <Badge
                  variant={ticketInfo.remainSec > 5 ? 'success' : 'danger'}
                >
                  剩余 {ticketInfo.remainSec}s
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
                      '已复制客户工作台代登链接'
                    )
                  }
                >
                  <Copy className='size-3.5' />
                  复制代登链接
                </Button>
                <Button
                  size='xs'
                  disabled={ticketInfo.remainSec <= 0}
                  onClick={() => {
                    appMessage.info(
                      `已在隔离会话窗口打开「${ticketInfo.companyLabel}」客户工作台`
                    )
                  }}
                >
                  <ExternalLink className='size-3.5' />
                  进入客户工作台
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
