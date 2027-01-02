import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { type ColumnDef, useTable } from '@tanstack/react-table'
import {
  Activity,
  Calculator,
  CopyPlus,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Trash2,
  Zap,
} from 'lucide-react'
import {
  PLATFORM_MODEL_PRESETS,
  type PlatformBillingSettingItem,
  type PlatformCredentialItem,
  type PlatformModelCallLogItem,
  type PlatformModelChannelItem,
  type PlatformModelPoolItem,
  type PlatformProviderItem,
  type PlatformWorkDetailResp,
} from '@/contracts/admin-dto'
import { appMessage } from '@/lib/feedback'
import { extractAvatarChar } from '@/lib/formatters'
import { cn } from '@/lib/utils'
import {
  aiModelsAdminService,
  notifyAdminError,
  useHasAdminPerm,
} from '@/services/admin'
import { NumberStepper } from '@/components/biz'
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
import { PasswordInput } from '@/components/password-input'
import { Badge, StatusBadge } from '@/components/ui/badge'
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

export function AiModelsGovernanceHub() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/ai-models/' })
  const canManage = useHasAdminPerm('system:platform-model:manage')

  const activeTab = search.tab || 'channels'

  const [billing, setBilling] = useState<PlatformBillingSettingItem | null>(
    null
  )
  const [channels, setChannels] = useState<PlatformModelChannelItem[]>([])
  const [pools, setPools] = useState<PlatformModelPoolItem[]>([])
  const [credentials, setCredentials] = useState<PlatformCredentialItem[]>([])
  const [providers, setProviders] = useState<PlatformProviderItem[]>([])
  const [logs, setLogs] = useState<PlatformModelCallLogItem[]>([])
  const [latencyMap, setLatencyMap] = useState<Record<string, number>>({
    ch_deepseek_v3_main: 382,
    ch_doubao_seed_lite: 214,
    ch_deepseek_r1: 645,
  })

  // 15 项纵向体检抽屉
  const [workDetail, setWorkDetail] = useState<PlatformWorkDetailResp | null>(
    null
  )

  // 计费系数编辑弹窗
  const [billingOpen, setBillingOpen] = useState(false)
  const [blCreditsPerRmb, setBlCreditsPerRmb] = useState(100)
  const [blMultiplier, setBlMultiplier] = useState(2.5)
  const [blPreFreeze, setBlPreFreeze] = useState(20)
  const [blMinCredits, setBlMinCredits] = useState(5)
  const [blMaxSwitches, setBlMaxSwitches] = useState(3)

  // 通道编辑抽屉
  const [chOpen, setChOpen] = useState(false)
  const [editingCh, setEditingCh] = useState<PlatformModelChannelItem | null>(
    null
  )
  const [chName, setChName] = useState('')
  const [chProvider, setChProvider] = useState('deepseek')
  const [chModelCode, setChModelCode] = useState('deepseek-chat')
  const [chCredId, setChCredId] = useState<string>('inline')
  const [chApiKey, setChApiKey] = useState('')
  const [chInputPrice, setChInputPrice] = useState<string>('2.0')
  const [chOutputPrice, setChOutputPrice] = useState<string>('8.0')
  const [chWeight, setChWeight] = useState(100)
  const [chPriority, setChPriority] = useState(1)
  const [chConcurrency, setChConcurrency] = useState(40)
  const [chArticleEnabled, setChArticleEnabled] = useState(true)
  const [chAgentEnabled, setChAgentEnabled] = useState(false)
  const [chEnabled, setChEnabled] = useState(true)

  // 调度池编辑弹窗
  const [poolOpen, setPoolOpen] = useState(false)
  const [editingPool, setEditingPool] = useState<PlatformModelPoolItem | null>(
    null
  )
  const [plCode, setPlCode] = useState('')
  const [plName, setPlName] = useState('')
  const [plSwitches, setPlSwitches] = useState(3)
  const [plChannelIds, setPlChannelIds] = useState<string[]>([])

  // 共享凭据编辑弹窗
  const [credOpen, setCredOpen] = useState(false)
  const [editingCred, setEditingCred] =
    useState<PlatformCredentialItem | null>(null)
  const [crName, setCrName] = useState('')
  const [crProvider, setCrProvider] = useState('deepseek')
  const [crApiKey, setCrApiKey] = useState('')
  const [crDailyQuota, setCrDailyQuota] = useState(50000)

  // 供应商编辑弹窗
  const [prvOpen, setPrvOpen] = useState(false)
  const [editingPrv, setEditingPrv] = useState<PlatformProviderItem | null>(
    null
  )
  const [pvCode, setPvCode] = useState('')
  const [pvName, setPvName] = useState('')
  const [pvEndpoint, setPvEndpoint] = useState('')

  const loadAll = useCallback(async () => {
    try {
      const [bl, chs, pls, crs, pvs, lgs] = await Promise.all([
        aiModelsAdminService.getBilling(),
        aiModelsAdminService.listChannels(),
        aiModelsAdminService.listPools(),
        aiModelsAdminService.listCredentials(),
        aiModelsAdminService.listProviders(),
        aiModelsAdminService.listCallLogs({ page: 1, pageSize: 60 }),
      ])
      setBilling(bl)
      setChannels(chs)
      setPools(pls)
      setCredentials(crs)
      setProviders(pvs)
      setLogs(lgs.list)
    } catch (err) {
      notifyAdminError(err, '加载大模型调度池数据失败')
    }
  }, [])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  const openBillingModal = useCallback(() => {
    if (!billing) return
    setBlCreditsPerRmb(billing.creditsPerRmb)
    setBlMultiplier(billing.multiplier)
    setBlPreFreeze(billing.preFreezeCredits)
    setBlMinCredits(billing.minCreditsPerArticle)
    setBlMaxSwitches(billing.maxChannelSwitches)
    setBillingOpen(true)
  }, [billing])

  const openChannelDrawer = useCallback(
    (ch?: PlatformModelChannelItem, isCopy = false) => {
      if (ch) {
        setEditingCh(isCopy ? null : ch)
        setChName(isCopy ? `${ch.name}（副本）` : ch.name)
        setChProvider(ch.provider)
        setChModelCode(ch.modelCode)
        setChCredId(ch.credentialId || 'inline')
        setChApiKey('')
        setChInputPrice(String(ch.inputPrice))
        setChOutputPrice(String(ch.outputPrice))
        setChWeight(ch.weight)
        setChPriority(ch.priority)
        setChConcurrency(ch.concurrencyLimit)
        setChArticleEnabled(ch.articleEnabled)
        setChAgentEnabled(ch.agentEnabled)
        setChEnabled(isCopy ? false : ch.enabled)
      } else {
        setEditingCh(null)
        setChName('')
        setChProvider('deepseek')
        setChModelCode('deepseek-chat')
        setChCredId(credentials[0]?.id || 'inline')
        setChApiKey('')
        setChInputPrice('2.0')
        setChOutputPrice('8.0')
        setChWeight(80)
        setChPriority(1)
        setChConcurrency(40)
        setChArticleEnabled(true)
        setChAgentEnabled(false)
        setChEnabled(true)
      }
      setChOpen(true)
    },
    [credentials]
  )

  const handleTestChannel = useCallback(async (ch: PlatformModelChannelItem) => {
    try {
      const r = await aiModelsAdminService.testChannel(ch.id)
      setLatencyMap((prev) => ({ ...prev, [ch.id]: r.latencyMs }))
      appMessage.success(`通道测速完成（${r.latencyMs}ms）：${r.sampleReply}`)
    } catch (err) {
      notifyAdminError(err, '通道连通性测速未通过')
    }
  }, [])

  const handleSaveChannel = async () => {
    try {
      await aiModelsAdminService.saveChannel(
        {
          name: chName,
          provider: chProvider,
          modelCode: chModelCode,
          credentialId: chCredId === 'inline' ? null : chCredId,
          apiKey: chApiKey || undefined,
          inputPrice: Number(chInputPrice) || 0,
          outputPrice: Number(chOutputPrice) || 0,
          weight: chWeight,
          priority: chPriority,
          concurrencyLimit: chConcurrency,
          articleEnabled: chArticleEnabled,
          agentEnabled: chAgentEnabled,
          enabled: chEnabled,
        },
        editingCh?.id
      )
      appMessage.success('模型通道配置已保存并同步至资源池')
      setChOpen(false)
      await loadAll()
    } catch (err) {
      notifyAdminError(err, '保存通道未通过单价与凭据校验')
    }
  }

  /* ==================== Tab 1: 模型通道配置 7 列单行化 ==================== */
  const channelColumns = useMemo<
    ColumnDef<DataTableFeatures, PlatformModelChannelItem>[]
  >(
    () => [
      {
        id: 'channelEntity',
        accessorFn: (r) =>
          `${r.name} ${r.providerLabel} ${r.provider} ${r.modelCode}`,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='通道名称 / 模型编码' />
        ),
        cell: ({ row }) => {
          const ch = row.original
          return (
            <div className='flex max-w-[270px] min-w-[210px] items-center gap-2.5'>
              <span className='grid size-8 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
                {extractAvatarChar(ch.providerLabel, '模')}
              </span>
              <div className='flex min-w-0 flex-col gap-0.5'>
                <button
                  type='button'
                  onClick={() => openChannelDrawer(ch)}
                  className='truncate text-start text-[14px] leading-5 font-medium text-foreground underline-offset-3 hover:text-primary hover:underline'
                >
                  {ch.name}
                </button>
                <div className='truncate font-mono text-xs text-[var(--foreground-muted)]'>
                  {ch.provider} · {ch.modelCode}
                </div>
              </div>
            </div>
          )
        },
        enableHiding: false,
      },
      {
        accessorKey: 'credentialMode',
        header: () => <span>凭据来源</span>,
        cell: ({ row }) => {
          const ch = row.original
          return (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className='inline-flex cursor-default whitespace-nowrap'>
                  <Badge
                    variant={
                      ch.credentialMode === 'shared' ? 'primary' : 'neutral'
                    }
                  >
                    {ch.credentialMode === 'shared' ? '共享账号池' : '独立密钥'}
                  </Badge>
                </span>
              </TooltipTrigger>
              <TooltipContent className='text-xs'>
                {ch.credentialName} ({ch.apiKeyMasked})
              </TooltipContent>
            </Tooltip>
          )
        },
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        id: 'pricing',
        accessorFn: (r) => r.inputPrice + r.outputPrice,
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title='输入 / 输出单价'
            align='right'
          />
        ),
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const ch = row.original
          const unpriced = ch.inputPrice <= 0 && ch.outputPrice <= 0
          return (
            <Tooltip>
              <TooltipTrigger asChild>
                <span
                  className={cn(
                    'cursor-default font-mono text-[13px] whitespace-nowrap tabular-nums',
                    unpriced
                      ? 'font-medium text-[var(--danger-fg)]'
                      : 'text-foreground'
                  )}
                >
                  ¥{ch.inputPrice.toFixed(1)} / ¥{ch.outputPrice.toFixed(1)}
                </span>
              </TooltipTrigger>
              <TooltipContent className='text-xs'>
                计价单位：元 / 百万 Token
              </TooltipContent>
            </Tooltip>
          )
        },
      },
      {
        id: 'poolTags',
        accessorFn: (r) => {
          const tags: string[] = []
          if (r.articleEnabled) tags.push('article')
          if (r.agentEnabled) tags.push('agent')
          if (tags.length === 0) tags.push('none')
          return tags.join(',')
        },
        header: () => <span className='ps-5'>挂载资源池</span>,
        meta: { className: 'ps-5!' },
        cell: ({ row }) => {
          const ch = row.original
          const names: string[] = []
          if (ch.articleEnabled) names.push('主力写作池')
          if (ch.agentEnabled) names.push('智能体池')
          const summaryLabel =
            names.length === 0
              ? '未入池'
              : names.length === 1
                ? names[0]!
                : `${names[0]} +${names.length - 1}`

          return (
            <HoverCard openDelay={120}>
              <HoverCardTrigger asChild>
                <span className='inline-flex cursor-default whitespace-nowrap'>
                  <Badge variant={names.length > 0 ? 'info' : 'neutral'}>
                    {summaryLabel}
                  </Badge>
                </span>
              </HoverCardTrigger>
              <HoverCardContent className='w-56 p-3 text-xs'>
                <div className='mb-1.5 border-b border-[var(--row-border)] pb-1 font-medium text-[var(--foreground-strong)]'>
                  路由权重与并发配额
                </div>
                <div className='space-y-1'>
                  <div className='flex justify-between'>
                    <span className='text-[var(--foreground-tertiary)]'>
                      挂载池明细
                    </span>
                    <span className='text-foreground'>
                      {names.join('、') || '暂未入池'}
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-[var(--foreground-tertiary)]'>
                      路由优先级 / 权重
                    </span>
                    <span className='font-mono tabular-nums'>
                      P{ch.priority} · 权重 {ch.weight}
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-[var(--foreground-tertiary)]'>
                      并发槽位上限
                    </span>
                    <span className='font-mono tabular-nums'>
                      {ch.activeConcurrency} / {ch.concurrencyLimit} 路
                    </span>
                  </div>
                </div>
              </HoverCardContent>
            </HoverCard>
          )
        },
        filterFn: (row, _id, value) => {
          if (!Array.isArray(value) || value.length === 0) return true
          const ch = row.original
          return value.some(
            (v) =>
              (v === 'article' && ch.articleEnabled) ||
              (v === 'agent' && ch.agentEnabled) ||
              (v === 'none' && !ch.articleEnabled && !ch.agentEnabled)
          )
        },
      },
      {
        id: 'latency',
        accessorFn: (r) => latencyMap[r.id] ?? 9999,
        header: () => <span>连通延迟</span>,
        cell: ({ row }) => {
          const ch = row.original
          if (ch.cooldownUntil) {
            return (
              <span className='inline-flex items-center gap-1.5 text-xs whitespace-nowrap text-[var(--danger-fg)]'>
                <span className='size-1.5 rounded-full bg-[var(--danger)]' />
                冷却隔离中
              </span>
            )
          }
          const ms = latencyMap[ch.id]
          if (!ms) {
            return (
              <span className='inline-flex items-center gap-1.5 text-xs whitespace-nowrap text-[var(--foreground-muted)]'>
                <span className='size-1.5 rounded-full bg-[var(--g-400)]' />
                待测速
              </span>
            )
          }
          return (
            <span className='inline-flex items-center gap-1.5 font-mono text-xs whitespace-nowrap text-[var(--foreground-secondary)] tabular-nums'>
              <span
                className={cn(
                  'size-1.5 rounded-full',
                  ms < 500 ? 'bg-[var(--success)]' : 'bg-[var(--warning)]'
                )}
              />
              {ms}ms
            </span>
          )
        },
      },
      {
        id: 'enabledFilter',
        accessorFn: (r) =>
          r.cooldownUntil ? 'cooling' : r.enabled ? 'enabled' : 'disabled',
        header: () => <span>启用状态</span>,
        cell: ({ row }) => {
          const ch = row.original
          return (
            <div className='inline-flex items-center gap-2 whitespace-nowrap'>
              <Switch
                checked={ch.enabled}
                disabled={!canManage}
                onCheckedChange={async (checked) => {
                  try {
                    await aiModelsAdminService.saveChannel(
                      {
                        name: ch.name,
                        provider: ch.provider,
                        modelCode: ch.modelCode,
                        enabled: checked,
                      },
                      ch.id
                    )
                    appMessage.success(
                      `通道「${ch.name}」已${checked ? '启用' : '停用'}`
                    )
                    await loadAll()
                  } catch (err) {
                    notifyAdminError(err, '启用通道被单价核验规则拦截')
                  }
                }}
              />
            </div>
          )
        },
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        id: 'providerFilter',
        accessorKey: 'provider',
        header: () => <span>供应商</span>,
        cell: ({ row }) => (
          <span className='text-xs whitespace-nowrap'>
            {row.original.providerLabel}
          </span>
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        id: 'actions',
        header: () => <div className='text-end'>操作</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const ch = row.original
          return (
            <div className='flex items-center justify-end gap-0.5 whitespace-nowrap'>
              <Button
                variant='ghost'
                size='xs'
                className='h-7 px-2 font-normal text-[var(--foreground-secondary)] hover:bg-primary/8 hover:text-primary'
                onClick={() => openChannelDrawer(ch)}
              >
                编辑
              </Button>
              <Button
                variant='ghost'
                size='xs'
                className='h-7 px-2 font-normal text-[var(--foreground-secondary)] hover:bg-primary/8 hover:text-primary'
                onClick={() => void handleTestChannel(ch)}
              >
                测速
              </Button>
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button variant='ghost' size='icon-xs' aria-label='更多操作'>
                    <MoreHorizontal className='size-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-48'>
                  <DropdownMenuItem
                    onClick={async () => {
                      const wd = await aiModelsAdminService.getWorkDetail(ch.id)
                      setWorkDetail(wd)
                    }}
                  >
                    <Activity className='size-3.5' />
                    查看 15 项运行诊断
                  </DropdownMenuItem>
                  {canManage && (
                    <DropdownMenuItem onClick={openBillingModal}>
                      <Calculator className='size-3.5' />
                      调整全局计费倍率
                    </DropdownMenuItem>
                  )}
                  {ch.cooldownUntil && canManage && (
                    <DropdownMenuItem
                      onClick={async () => {
                        await aiModelsAdminService.clearChannelCooldown(ch.id)
                        appMessage.success('已解除通道冷却隔离')
                        await loadAll()
                      }}
                    >
                      <RotateCcw className='size-3.5' />
                      解除冷却隔离
                    </DropdownMenuItem>
                  )}
                  {canManage && (
                    <DropdownMenuItem
                      onClick={() => openChannelDrawer(ch, true)}
                    >
                      <CopyPlus className='size-3.5' />
                      复制新建通道
                    </DropdownMenuItem>
                  )}
                  {canManage && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        variant='destructive'
                        onClick={async () => {
                          try {
                            await aiModelsAdminService.deleteChannel(ch.id)
                            appMessage.success(`已删除模型通道「${ch.name}」`)
                            await loadAll()
                          } catch (err) {
                            notifyAdminError(err, '删除通道未通过')
                          }
                        }}
                      >
                        <Trash2 className='size-3.5' />
                        删除通道
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )
        },
        enableHiding: false,
      },
    ],
    [
      canManage,
      handleTestChannel,
      latencyMap,
      loadAll,
      openBillingModal,
      openChannelDrawer,
    ]
  )

  const channelTable = useTable({
    features: dataTableFeatures,
    data: channels,
    columns: channelColumns,
    initialState: {
      pagination: { pageIndex: 0, pageSize: 10 },
      columnVisibility: { providerFilter: false },
    },
  })

  /* ==================== Tab 2: 故障转移资源池 ==================== */
  const poolColumns = useMemo<
    ColumnDef<DataTableFeatures, PlatformModelPoolItem>[]
  >(
    () => [
      {
        id: 'poolEntity',
        accessorFn: (r) => `${r.name} ${r.code}`,
        header: () => <span>资源池名称 / 编码</span>,
        cell: ({ row }) => {
          const p = row.original
          return (
            <div className='flex items-center gap-2.5'>
              <span className='grid size-8 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
                {extractAvatarChar(p.name, '池')}
              </span>
              <div className='flex flex-col gap-0.5'>
                <span className='text-[14px] leading-5 font-medium text-foreground'>
                  {p.name}
                </span>
                <span className='font-mono text-xs text-[var(--foreground-muted)]'>
                  {p.code}
                </span>
              </div>
            </div>
          )
        },
        enableHiding: false,
      },
      {
        id: 'poolKind',
        accessorFn: (r) => (r.isCore ? 'core' : 'custom'),
        header: () => <span>池类型</span>,
        cell: ({ row }) => (
          <Badge
            variant={row.original.isCore ? 'warning' : 'neutral'}
            className='whitespace-nowrap'
          >
            {row.original.isCore ? '系统核心池' : '自定义扩展池'}
          </Badge>
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        id: 'members',
        accessorFn: (r) => r.channels.length,
        header: () => <span>挂载通道成员</span>,
        cell: ({ row }) => {
          const p = row.original
          return (
            <HoverCard openDelay={120}>
              <HoverCardTrigger asChild>
                <span className='cursor-default border-b border-dashed border-[var(--foreground-muted)]/45 text-[13px] whitespace-nowrap text-[var(--foreground-secondary)]'>
                  共 <span className='font-mono'>{p.channels.length}</span> 路通道
                </span>
              </HoverCardTrigger>
              <HoverCardContent className='w-64 p-3 text-xs'>
                <div className='mb-1.5 font-medium text-[var(--foreground-strong)]'>
                  故障转移优先级序列
                </div>
                <div className='space-y-1'>
                  {p.channels.map((m) => (
                    <div key={m.channelId} className='flex justify-between'>
                      <span className='truncate'>
                        {m.channelName || m.channelId}
                      </span>
                      <span className='font-mono text-[var(--foreground-tertiary)]'>
                        P{m.priority}
                      </span>
                    </div>
                  ))}
                </div>
              </HoverCardContent>
            </HoverCard>
          )
        },
      },
      {
        accessorKey: 'maxChannelSwitches',
        header: () => <div className='text-end'>最大容灾切路</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <span className='font-mono text-[13px] whitespace-nowrap tabular-nums'>
            {row.original.maxChannelSwitches} 次
          </span>
        ),
      },
      {
        id: 'actions',
        header: () => <div className='text-end'>操作</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const pool = row.original
          return (
            <div className='flex items-center justify-end gap-0.5 whitespace-nowrap'>
              <Button
                variant='ghost'
                size='xs'
                className='h-7 px-2 font-normal text-[var(--foreground-secondary)] hover:bg-primary/8 hover:text-primary'
                onClick={() => {
                  setEditingPool(pool)
                  setPlCode(pool.code)
                  setPlName(pool.name)
                  setPlSwitches(pool.maxChannelSwitches)
                  setPlChannelIds(pool.channels.map((m) => m.channelId))
                  setPoolOpen(true)
                }}
              >
                编排
              </Button>
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button variant='ghost' size='icon-xs' aria-label='池操作'>
                    <MoreHorizontal className='size-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-40'>
                  {canManage &&
                    (pool.isCore ? (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span tabIndex={0} className='block'>
                            <DropdownMenuItem variant='destructive' disabled>
                              <Trash2 className='size-3.5' />
                              删除资源池
                            </DropdownMenuItem>
                          </span>
                        </TooltipTrigger>
                        <TooltipContent side='left'>
                          系统核心资源池不可删除
                        </TooltipContent>
                      </Tooltip>
                    ) : (
                      <DropdownMenuItem
                        variant='destructive'
                        onClick={async () => {
                          await aiModelsAdminService.deletePool(pool.id)
                          appMessage.success('自定义资源池已删除')
                          await loadAll()
                        }}
                      >
                        <Trash2 className='size-3.5' />
                        删除资源池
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
    [canManage, loadAll]
  )

  const poolTable = useTable({
    features: dataTableFeatures,
    data: pools,
    columns: poolColumns,
    initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
  })

  /* ==================== Tab 3: 供应商共享账号（44px Progress 单行预算比值） ==================== */
  const credColumns = useMemo<
    ColumnDef<DataTableFeatures, PlatformCredentialItem>[]
  >(
    () => [
      {
        id: 'credEntity',
        accessorFn: (r) => `${r.name} ${r.providerLabel} ${r.apiKeyMasked}`,
        header: () => <span>共享账号名称 / 脱敏密钥</span>,
        cell: ({ row }) => {
          const cred = row.original
          return (
            <div className='flex items-center gap-2.5'>
              <span className='grid size-8 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
                {extractAvatarChar(cred.providerLabel, '钥')}
              </span>
              <div className='flex flex-col gap-0.5'>
                <span className='text-[14px] leading-5 font-medium text-foreground'>
                  {cred.name}
                </span>
                <span className='font-mono text-xs text-[var(--foreground-muted)]'>
                  {cred.apiKeyMasked}
                </span>
              </div>
            </div>
          )
        },
        enableHiding: false,
      },
      {
        accessorKey: 'providerCode',
        header: () => <span>所属供应商</span>,
        cell: ({ row }) => (
          <Badge variant='neutral' className='whitespace-nowrap'>
            {row.original.providerLabel}
          </Badge>
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        id: 'budgetUsage',
        accessorFn: (r) => r.usedToday,
        header: () => <span>今日预算消耗</span>,
        cell: ({ row }) => {
          const cred = row.original
          const pct =
            cred.dailyQuota > 0
              ? Math.min(100, Math.round((cred.usedToday / cred.dailyQuota) * 100))
              : 0
          const usedYuan = Math.round(cred.usedToday / 100)
          const quotaYuan = Math.round(cred.dailyQuota / 100)
          return (
            <HoverCard openDelay={120}>
              <HoverCardTrigger asChild>
                <div className='inline-flex cursor-default items-center gap-2 whitespace-nowrap'>
                  <Progress
                    value={pct}
                    tone={pct >= 85 ? 'warning' : 'primary'}
                    className='h-1.5 w-11'
                  />
                  <span className='font-mono text-xs text-[var(--foreground-secondary)] tabular-nums'>
                    ¥{usedYuan} / ¥{quotaYuan}
                  </span>
                </div>
              </HoverCardTrigger>
              <HoverCardContent className='w-56 p-3 text-xs'>
                <div className='space-y-1'>
                  <div className='flex justify-between'>
                    <span className='text-[var(--foreground-tertiary)]'>
                      已用算力点数
                    </span>
                    <span className='font-mono tabular-nums'>
                      {cred.usedToday.toLocaleString()} /{' '}
                      {cred.dailyQuota.toLocaleString()}
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-[var(--foreground-tertiary)]'>
                      并发 / 速率上限
                    </span>
                    <span className='font-mono tabular-nums'>
                      {cred.activeConcurrency}/{cred.concurrencyLimit} ·{' '}
                      {cred.rpmLimit} RPM
                    </span>
                  </div>
                </div>
              </HoverCardContent>
            </HoverCard>
          )
        },
      },
      {
        accessorKey: 'boundChannelCount',
        header: () => <div className='text-end'>绑定通道</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <span className='font-mono text-[13px] whitespace-nowrap tabular-nums'>
            {row.original.boundChannelCount} 路
          </span>
        ),
      },
      {
        id: 'credState',
        accessorFn: (r) => (r.enabled ? 'enabled' : 'disabled'),
        header: () => <span className='ps-5'>状态</span>,
        meta: { className: 'ps-5!' },
        cell: ({ row }) => (
          <StatusBadge
            tone={row.original.enabled ? 'success' : 'neutral'}
            label={row.original.enabled ? '正常供电' : '已停用'}
          />
        ),
      },
      {
        id: 'actions',
        header: () => <div className='text-end'>操作</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const cred = row.original
          return (
            <div className='flex items-center justify-end gap-0.5 whitespace-nowrap'>
              <Button
                variant='ghost'
                size='xs'
                className='h-7 px-2 font-normal text-[var(--foreground-secondary)] hover:bg-primary/8 hover:text-primary'
                onClick={() => {
                  setEditingCred(cred)
                  setCrName(cred.name)
                  setCrProvider(cred.providerCode)
                  setCrApiKey('')
                  setCrDailyQuota(cred.dailyQuota)
                  setCredOpen(true)
                }}
              >
                编辑
              </Button>
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button variant='ghost' size='icon-xs' aria-label='凭据操作'>
                    <MoreHorizontal className='size-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-44'>
                  {canManage &&
                    (cred.boundChannelCount > 0 ? (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span tabIndex={0} className='block'>
                            <DropdownMenuItem variant='destructive' disabled>
                              <Trash2 className='size-3.5' />
                              删除共享账号
                            </DropdownMenuItem>
                          </span>
                        </TooltipTrigger>
                        <TooltipContent side='left'>
                          仍被 {cred.boundChannelCount} 条通道引用，请先解绑
                        </TooltipContent>
                      </Tooltip>
                    ) : (
                      <DropdownMenuItem
                        variant='destructive'
                        onClick={async () => {
                          await aiModelsAdminService.deleteCredential(cred.id)
                          appMessage.success('共享账号凭据已删除')
                          await loadAll()
                        }}
                      >
                        <Trash2 className='size-3.5' />
                        删除共享账号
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
    [canManage, loadAll]
  )

  const credTable = useTable({
    features: dataTableFeatures,
    data: credentials,
    columns: credColumns,
    initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
  })

  /* ==================== Tab 4 & Tab 5: 供应商字典 & 调用日志 ==================== */
  const prvColumns = useMemo<
    ColumnDef<DataTableFeatures, PlatformProviderItem>[]
  >(
    () => [
      {
        id: 'prvEntity',
        accessorFn: (r) => `${r.name} ${r.code}`,
        header: () => <span>供应商名称 / 编码</span>,
        cell: ({ row }) => (
          <div className='flex items-center gap-2.5'>
            <span className='grid size-8 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
              {extractAvatarChar(row.original.name, '厂')}
            </span>
            <div className='flex flex-col gap-0.5'>
              <span className='text-[14px] leading-5 font-medium text-foreground'>
                {row.original.name}
              </span>
              <span className='font-mono text-xs text-[var(--foreground-muted)]'>
                {row.original.code}
              </span>
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'defaultEndpoint',
        header: () => <span>默认接口地址</span>,
        cell: ({ row }) => (
          <span className='font-mono text-xs whitespace-nowrap text-[var(--foreground-secondary)]'>
            {row.original.defaultEndpoint || '—'}
          </span>
        ),
      },
      {
        id: 'prvKind',
        accessorFn: (r) => (r.isBuiltin ? 'builtin' : 'custom'),
        header: () => <span>来源类型</span>,
        cell: ({ row }) => (
          <Badge variant={row.original.isBuiltin ? 'primary' : 'neutral'}>
            {row.original.isBuiltin ? '系统内置' : '自定义兼容'}
          </Badge>
        ),
      },
      {
        accessorKey: 'channelCount',
        header: () => <div className='text-end'>关联通道</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <span className='font-mono text-[13px] whitespace-nowrap tabular-nums'>
            {row.original.channelCount} 路
          </span>
        ),
      },
      {
        id: 'actions',
        header: () => <div className='text-end'>操作</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const pv = row.original
          return (
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant='ghost' size='icon-xs' aria-label='供应商操作'>
                  <MoreHorizontal className='size-4' />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align='end' className='w-40'>
                <DropdownMenuItem
                  disabled={pv.isBuiltin || pv.channelCount > 0 || !canManage}
                  variant='destructive'
                  onClick={async () => {
                    await aiModelsAdminService.deleteProvider(pv.id)
                    appMessage.success('自定义供应商已删除')
                    await loadAll()
                  }}
                >
                  <Trash2 className='size-3.5' />
                  删除供应商
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )
        },
      },
    ],
    [canManage, loadAll]
  )

  const prvTable = useTable({
    features: dataTableFeatures,
    data: providers,
    columns: prvColumns,
    initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
  })

  const logColumns = useMemo<
    ColumnDef<DataTableFeatures, PlatformModelCallLogItem>[]
  >(
    () => [
      {
        id: 'logEntity',
        accessorFn: (r) => `${r.callUid} ${r.companyName} ${r.channelName}`,
        header: () => <span>调用单号 / 时间</span>,
        cell: ({ row }) => (
          <div className='flex flex-col gap-0.5'>
            <span className='font-mono text-[13px] font-medium text-foreground'>
              {row.original.callUid}
            </span>
            <span className='font-mono text-xs text-[var(--foreground-muted)]'>
              {row.original.startedAt}
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'companyName',
        header: () => <span>归属客户</span>,
        cell: ({ row }) => (
          <span className='text-[13px] whitespace-nowrap text-[var(--foreground-secondary)]'>
            {row.original.companyName}
          </span>
        ),
      },
      {
        accessorKey: 'channelName',
        header: () => <span>命中通道</span>,
        cell: ({ row }) => (
          <span className='text-xs whitespace-nowrap text-foreground'>
            {row.original.channelName}
          </span>
        ),
      },
      {
        accessorKey: 'totalTokens',
        header: () => <div className='text-end'>消耗 Token</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <span className='font-mono text-[13px] whitespace-nowrap tabular-nums'>
            {row.original.totalTokens.toLocaleString()}
          </span>
        ),
      },
      {
        accessorKey: 'durationMs',
        header: () => <div className='text-end'>推理耗时</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <span className='font-mono text-xs whitespace-nowrap text-[var(--foreground-tertiary)] tabular-nums'>
            {(row.original.durationMs / 1000).toFixed(2)}s
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: () => <span className='ps-5'>状态</span>,
        meta: { className: 'ps-5!' },
        cell: ({ row }) => (
          <StatusBadge
            tone={row.original.status === 'succeeded' ? 'success' : 'danger'}
            label={row.original.status === 'succeeded' ? '成功' : '异常'}
          />
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
    ],
    []
  )

  const logTable = useTable({
    features: dataTableFeatures,
    data: logs,
    columns: logColumns,
    initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
  })

  return (
    <>
      <TopBar
        section='商业化与 AI 底座'
        title='大模型调度池'
        onRefresh={() => void loadAll()}
      />

      <Main>
        <Tabs
          value={activeTab}
          onValueChange={(v) =>
            void navigate({
              to: '/ai-models',
              search: {
                tab: v as
                  | 'channels'
                  | 'pools'
                  | 'credentials'
                  | 'providers'
                  | 'logs',
              },
              replace: true,
            })
          }
          className='gap-3.5'
        >
          <div className='flex flex-wrap items-center justify-between gap-2 border-b border-[var(--row-border)] pb-0.5'>
            <TabsList variant='underline' className='w-auto border-b-0'>
              <TabsTrigger value='channels'>模型通道配置</TabsTrigger>
              <TabsTrigger value='pools'>故障转移资源池</TabsTrigger>
              <TabsTrigger value='credentials'>供应商共享账号</TabsTrigger>
              <TabsTrigger value='providers'>供应商字典</TabsTrigger>
              <TabsTrigger value='logs'>调用实时台账</TabsTrigger>
            </TabsList>

            {billing && (
              <div className='flex items-center gap-2 pb-1.5 text-xs text-[var(--foreground-tertiary)]'>
                <span className='hidden font-mono sm:inline'>
                  计费基准：1元={billing.creditsPerRmb}点 × {billing.multiplier}x
                </span>
                {canManage && (
                  <Button
                    variant='outline'
                    size='xs'
                    onClick={openBillingModal}
                  >
                    <Calculator className='size-3.5' />
                    计费倍率配置
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* Tab 1: 模型通道配置 */}
          <TabsContent value='channels' className='space-y-3.5'>
            <DataTableFilterCard
              table={channelTable}
              searchKey='channelEntity'
              searchPlaceholder='搜索通道名称、供应商或模型编码...'
              extraLeft={
                <>
                  <DataTableFacetedFilter
                    column={channelTable.getColumn('providerFilter')}
                    title='供应商'
                    options={providers.map((p) => ({
                      label: p.name,
                      value: p.code,
                    }))}
                  />
                  <DataTableFacetedFilter
                    column={channelTable.getColumn('credentialMode')}
                    title='凭据模式'
                    options={[
                      { label: '共享账号池', value: 'shared' },
                      { label: '独立密钥', value: 'inline' },
                    ]}
                  />
                  <DataTableFacetedFilter
                    column={channelTable.getColumn('poolTags')}
                    title='所属资源池'
                    options={[
                      { label: '主力写作池', value: 'article' },
                      { label: '智能体池', value: 'agent' },
                      { label: '暂未入池', value: 'none' },
                    ]}
                  />
                </>
              }
              statusTabs={{
                columnId: 'enabledFilter',
                allValue: 'all',
                options: [
                  { value: 'all', label: '全部', count: channels.length },
                  {
                    value: 'enabled',
                    label: '在线服务',
                    count: channels.filter(
                      (c) => c.enabled && !c.cooldownUntil
                    ).length,
                    dotColor: 'var(--success)',
                  },
                  {
                    value: 'cooling',
                    label: '冷却隔离',
                    count: channels.filter((c) => Boolean(c.cooldownUntil))
                      .length,
                    dotColor: 'var(--danger)',
                  },
                  {
                    value: 'disabled',
                    label: '已停用',
                    count: channels.filter(
                      (c) => !c.enabled && !c.cooldownUntil
                    ).length,
                    dotColor: 'var(--g-400)',
                  },
                ],
              }}
            />

            <DataTablePanel
              table={channelTable}
              entityLabel='条模型推理通道'
              onRefresh={() => void loadAll()}
              columnLabels={{
                credentialMode: '凭据来源',
                pricing: '输入 / 输出单价',
                poolTags: '挂载资源池',
                latency: '连通延迟',
                enabledFilter: '启用状态',
                providerFilter: '供应商',
              }}
              actions={
                canManage && (
                  <Button size='sm' onClick={() => openChannelDrawer()}>
                    <Plus className='size-3.5' />
                    新建模型通道
                  </Button>
                )
              }
            />
          </TabsContent>

          {/* Tab 2: 故障转移资源池 */}
          <TabsContent value='pools' className='space-y-3.5'>
            <DataTableFilterCard
              table={poolTable}
              searchKey='poolEntity'
              searchPlaceholder='搜索资源池名称或编码...'
              extraLeft={
                <DataTableFacetedFilter
                  column={poolTable.getColumn('poolKind')}
                  title='池类型'
                  options={[
                    { label: '系统核心池', value: 'core' },
                    { label: '自定义扩展池', value: 'custom' },
                  ]}
                />
              }
            />
            <DataTablePanel
              table={poolTable}
              entityLabel='个路由资源池'
              onRefresh={() => void loadAll()}
              actions={
                canManage && (
                  <Button
                    size='sm'
                    onClick={() => {
                      setEditingPool(null)
                      setPlCode('')
                      setPlName('')
                      setPlSwitches(2)
                      setPlChannelIds([])
                      setPoolOpen(true)
                    }}
                  >
                    <Plus className='size-3.5' />
                    新建扩展资源池
                  </Button>
                )
              }
            />
          </TabsContent>

          {/* Tab 3: 供应商共享账号 */}
          <TabsContent value='credentials' className='space-y-3.5'>
            <DataTableFilterCard
              table={credTable}
              searchKey='credEntity'
              searchPlaceholder='搜索共享账号名称或脱敏密钥...'
              extraLeft={
                <DataTableFacetedFilter
                  column={credTable.getColumn('providerCode')}
                  title='供应商'
                  options={providers.map((p) => ({
                    label: p.name,
                    value: p.code,
                  }))}
                />
              }
            />
            <DataTablePanel
              table={credTable}
              entityLabel='个供应商共享账号'
              onRefresh={() => void loadAll()}
              actions={
                canManage && (
                  <Button
                    size='sm'
                    onClick={() => {
                      setEditingCred(null)
                      setCrName('')
                      setCrProvider('deepseek')
                      setCrApiKey('')
                      setCrDailyQuota(50000)
                      setCredOpen(true)
                    }}
                  >
                    <Plus className='size-3.5' />
                    录入共享账号
                  </Button>
                )
              }
            />
          </TabsContent>

          {/* Tab 4: 供应商字典 */}
          <TabsContent value='providers' className='space-y-3.5'>
            <DataTableFilterCard
              table={prvTable}
              searchKey='prvEntity'
              searchPlaceholder='搜索供应商名称或编码...'
            />
            <DataTablePanel
              table={prvTable}
              entityLabel='家模型供应商'
              onRefresh={() => void loadAll()}
              actions={
                canManage && (
                  <Button
                    size='sm'
                    onClick={() => {
                      setEditingPrv(null)
                      setPvCode('')
                      setPvName('')
                      setPvEndpoint('')
                      setPrvOpen(true)
                    }}
                  >
                    <Plus className='size-3.5' />
                    新增兼容供应商
                  </Button>
                )
              }
            />
          </TabsContent>

          {/* Tab 5: 调用实时台账 */}
          <TabsContent value='logs' className='space-y-3.5'>
            <DataTableFilterCard
              table={logTable}
              searchKey='logEntity'
              searchPlaceholder='搜索调用单号、企业客户或命中通道...'
              statusTabs={{
                columnId: 'status',
                allValue: 'all',
                options: [
                  { value: 'all', label: '全部', count: logs.length },
                  {
                    value: 'succeeded',
                    label: '成功',
                    count: logs.filter((l) => l.status === 'succeeded').length,
                    dotColor: 'var(--success)',
                  },
                  {
                    value: 'failed',
                    label: '异常',
                    count: logs.filter((l) => l.status !== 'succeeded').length,
                    dotColor: 'var(--danger)',
                  },
                ],
              }}
            />
            <DataTablePanel
              table={logTable}
              entityLabel='条实时调用记录'
              onRefresh={() => void loadAll()}
            />
          </TabsContent>
        </Tabs>
      </Main>

      {/* 720px 通道 15 项纵向实时诊断抽屉 */}
      <Sheet
        open={Boolean(workDetail)}
        onOpenChange={(op) => !op && setWorkDetail(null)}
      >
        <SheetContent size='lg'>
          <SheetHeader>
            <SheetTitle>
              通道 15 项运行实时诊断 · {workDetail?.channel.name}
            </SheetTitle>
            <SheetDescription className='font-mono'>
              采样时间：{workDetail?.sampledAt} · {workDetail?.channel.modelCode}
            </SheetDescription>
          </SheetHeader>
          {workDetail && (
            <div className='flex-1 space-y-4 overflow-y-auto p-5 text-xs'>
              <dl className='grid grid-cols-1 gap-2.5 rounded-[10px] border border-[var(--surface-border)] p-4 sm:grid-cols-2'>
                {[
                  [
                    '1. 通道并发水位',
                    `${workDetail.diagnostics.channelActive} / ${workDetail.diagnostics.channelConcurrencyLimit}`,
                  ],
                  [
                    '2. 活跃业务槽位分布',
                    `官网 ${workDetail.diagnostics.bizDistribution.website} · 自媒体 ${workDetail.diagnostics.bizDistribution.selfMedia} · 其他 ${workDetail.diagnostics.bizDistribution.other}`,
                  ],
                  ['3. 综合健康状态', workDetail.diagnostics.healthStatus],
                  ['4. 上游账号模式', workDetail.diagnostics.accountStatus],
                  ['5. 频控限流判定', workDetail.diagnostics.limitStatusText],
                  [
                    '6. 关联共享凭据',
                    workDetail.diagnostics.sharedCredential?.name || '独立密钥',
                  ],
                  [
                    '7. 同凭据绑定通道数',
                    `${workDetail.diagnostics.boundChannelCount} 条`,
                  ],
                  [
                    '8. 近 60s 请求窗口',
                    `${workDetail.diagnostics.last60sChannel.requests} / ${workDetail.diagnostics.last60sChannel.rpmLimit} RPM`,
                  ],
                  [
                    '9. 近 60s Token 窗口',
                    `${workDetail.diagnostics.last60sChannel.tokens.toLocaleString()} / ${workDetail.diagnostics.last60sChannel.tpmLimit.toLocaleString()} TPM`,
                  ],
                  [
                    '10. 近 24h 成功/失败',
                    `总 ${workDetail.diagnostics.last24h.total}（成 ${workDetail.diagnostics.last24h.succeeded} / 败 ${workDetail.diagnostics.last24h.failed}）`,
                  ],
                  [
                    '11. 最近成功响应',
                    workDetail.diagnostics.lastSuccessAt || '—',
                  ],
                  [
                    '12. 最近异常时刻',
                    workDetail.diagnostics.lastErrorAt || '无',
                  ],
                  [
                    '13. 通道冷却截止',
                    workDetail.diagnostics.channelCooldownUntil || '未冷却',
                  ],
                  ['14. 挂载资源池', workDetail.diagnostics.routePoolStatus],
                  ['15. 最近异常摘要', workDetail.diagnostics.lastErrorMessage],
                ].map(([k, v]) => (
                  <div
                    key={k}
                    className='rounded-[6px] bg-[var(--surface-muted)] px-3 py-2'
                  >
                    <dt className='text-[var(--foreground-tertiary)]'>{k}</dt>
                    <dd className='mt-0.5 font-mono font-medium text-foreground tabular-nums'>
                      {v}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className='text-[11px] text-[var(--foreground-muted)]'>
                {workDetail.diagnostics.countingNote}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* 720px 新建 / 编辑通道抽屉 */}
      <Sheet open={chOpen} onOpenChange={setChOpen}>
        <SheetContent size='lg'>
          <SheetHeader>
            <SheetTitle>
              {editingCh ? `编辑模型通道 · ${editingCh.name}` : '新建模型推理通道'}
            </SheetTitle>
            <SheetDescription>
              支持一键套用官方模型预设，开启双资源池挂载开关将自动同步更新路由池成员。
            </SheetDescription>
          </SheetHeader>
          <div className='flex-1 space-y-4 overflow-y-auto p-5'>
            <div className='space-y-1.5'>
              <Label>一键填充推荐模型预设</Label>
              <Select
                onValueChange={(val) => {
                  const preset = PLATFORM_MODEL_PRESETS.find(
                    (p) => p.value === val
                  )
                  if (preset) {
                    setChProvider(preset.provider)
                    setChModelCode(preset.modelCode)
                    if (!chName) setChName(preset.modelName)
                    setChInputPrice(String(preset.inputPrice ?? 1))
                    setChOutputPrice(String(preset.outputPrice ?? 2))
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder='选择预设快速填入模型编码与官方参考单价...' />
                </SelectTrigger>
                <SelectContent>
                  {PLATFORM_MODEL_PRESETS.map((p) => (
                    <SelectItem key={p.value} value={p.value}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2'>
              <div className='space-y-1.5'>
                <Label>通道显示名称</Label>
                <Input
                  value={chName}
                  onChange={(e) => setChName(e.target.value)}
                />
              </div>
              <div className='space-y-1.5'>
                <Label>所属供应商</Label>
                <Select value={chProvider} onValueChange={setChProvider}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {providers.map((p) => (
                      <SelectItem key={p.code} value={p.code}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className='space-y-1.5'>
                <Label>上游模型编码</Label>
                <Input
                  value={chModelCode}
                  onChange={(e) => setChModelCode(e.target.value)}
                  className='font-mono'
                />
              </div>
              <div className='space-y-1.5'>
                <Label>鉴权凭据来源</Label>
                <Select value={chCredId} onValueChange={setChCredId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='inline'>通道独立密钥（加密保存）</SelectItem>
                    {credentials.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        共享账号：{c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {chCredId === 'inline' && (
                <div className='space-y-1.5 sm:col-span-2'>
                  <Label>独立接口密钥（编辑时留空保持原密钥不变）</Label>
                  <PasswordInput
                    value={chApiKey}
                    onChange={(e) => setChApiKey(e.target.value)}
                    placeholder={
                      editingCh
                        ? `当前已存：${editingCh.apiKeyMasked}（留空不修改）`
                        : 'sk-...'
                    }
                  />
                </div>
              )}

              <div className='space-y-1.5'>
                <Label>输入单价（元 / 百万 Token）</Label>
                <Input
                  value={chInputPrice}
                  onChange={(e) => setChInputPrice(e.target.value)}
                  className='font-mono'
                />
              </div>
              <div className='space-y-1.5'>
                <Label>输出单价（元 / 百万 Token）</Label>
                <Input
                  value={chOutputPrice}
                  onChange={(e) => setChOutputPrice(e.target.value)}
                  className='font-mono'
                />
              </div>
              <div className='space-y-1.5'>
                <Label>路由优先级（1 最高）</Label>
                <NumberStepper
                  size='sm'
                  value={chPriority}
                  onChange={setChPriority}
                  min={1}
                  max={10}
                />
              </div>
              <div className='space-y-1.5'>
                <Label>同级负载权重 & 并发上限</Label>
                <div className='flex gap-2'>
                  <NumberStepper
                    size='sm'
                    value={chWeight}
                    onChange={setChWeight}
                    min={1}
                    max={1000}
                    step={10}
                  />
                  <NumberStepper
                    size='sm'
                    value={chConcurrency}
                    onChange={setChConcurrency}
                    min={1}
                    max={500}
                  />
                </div>
              </div>
            </div>

            <div className='space-y-2 rounded-[10px] border border-[var(--surface-border)] bg-[var(--surface-muted)] p-3.5 text-xs'>
              <div className='flex items-center justify-between'>
                <span>挂载至「平台文章生成主力调度池」</span>
                <Switch
                  checked={chArticleEnabled}
                  onCheckedChange={setChArticleEnabled}
                />
              </div>
              <div className='flex items-center justify-between'>
                <span>挂载至「AI 智能体与热点分析调度池」</span>
                <Switch
                  checked={chAgentEnabled}
                  onCheckedChange={setChAgentEnabled}
                />
              </div>
              <div className='flex items-center justify-between border-t border-[var(--row-border)] pt-2'>
                <span className='font-medium text-foreground'>
                  启用该通道参与线上调度（启用前自动核验单价大于 0）
                </span>
                <Switch checked={chEnabled} onCheckedChange={setChEnabled} />
              </div>
            </div>
          </div>
          <SheetFooter>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setChOpen(false)}
            >
              取消
            </Button>
            <Button size='sm' onClick={() => void handleSaveChannel()}>
              <Zap className='size-3.5' />
              保存通道配置
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* 计费汇率弹窗 */}
      <Dialog open={billingOpen} onOpenChange={setBillingOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>调整全局算力计费倍率与保底规则</DialogTitle>
            <DialogDescription>
              修改后对新提交的文章生成与智能体推理任务即时生效，历史已结算流水保持原快照不变。
            </DialogDescription>
          </DialogHeader>
          <div className='grid grid-cols-2 gap-3.5'>
            <div className='space-y-1.5'>
              <Label>1 元人民币折算算力点</Label>
              <NumberStepper
                size='sm'
                value={blCreditsPerRmb}
                onChange={setBlCreditsPerRmb}
                min={1}
                max={10000}
                step={10}
              />
            </div>
            <div className='space-y-1.5'>
              <Label>平台商业计费倍率</Label>
              <NumberStepper
                size='sm'
                value={blMultiplier}
                onChange={setBlMultiplier}
                min={1}
                max={20}
                step={0.5}
              />
            </div>
            <div className='space-y-1.5'>
              <Label>单篇生成前预冻结算力</Label>
              <NumberStepper
                size='sm'
                value={blPreFreeze}
                onChange={setBlPreFreeze}
                min={1}
                max={500}
              />
            </div>
            <div className='space-y-1.5'>
              <Label>单篇结算最低保底算力</Label>
              <NumberStepper
                size='sm'
                value={blMinCredits}
                onChange={setBlMinCredits}
                min={1}
                max={200}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setBillingOpen(false)}
            >
              取消
            </Button>
            <Button
              size='sm'
              onClick={async () => {
                if (!billing) return
                try {
                  await aiModelsAdminService.updateBilling({
                    creditsPerRmb: blCreditsPerRmb,
                    multiplier: blMultiplier,
                    preFreezeCredits: blPreFreeze,
                    minCreditsPerArticle: blMinCredits,
                    maxChannelSwitches: blMaxSwitches,
                    revision: billing.revision,
                  })
                  appMessage.success('全局算力计费系数已更新')
                  setBillingOpen(false)
                  await loadAll()
                } catch (err) {
                  notifyAdminError(err, '更新计费倍率失败')
                }
              }}
            >
              保存计费配置
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 调度池编排弹窗 */}
      <Dialog open={poolOpen} onOpenChange={setPoolOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>
              {editingPool ? `编排资源池 · ${editingPool.name}` : '新建扩展资源池'}
            </DialogTitle>
          </DialogHeader>
          <div className='space-y-3'>
            <div className='grid grid-cols-2 gap-3'>
              <div className='space-y-1.5'>
                <Label>资源池编码</Label>
                <Input
                  value={plCode}
                  disabled={Boolean(editingPool?.isCore)}
                  onChange={(e) => setPlCode(e.target.value)}
                  className='font-mono'
                />
              </div>
              <div className='space-y-1.5'>
                <Label>资源池名称</Label>
                <Input
                  value={plName}
                  onChange={(e) => setPlName(e.target.value)}
                />
              </div>
            </div>
            <div className='space-y-1.5'>
              <Label>勾选挂载通道成员</Label>
              <div className='space-y-1.5 rounded-[8px] border border-[var(--surface-border)] p-2.5'>
                {channels.map((ch) => {
                  const hit = plChannelIds.includes(ch.id)
                  return (
                    <label
                      key={ch.id}
                      className='flex cursor-pointer items-center gap-2 text-xs'
                    >
                      <Checkbox
                        checked={hit}
                        onCheckedChange={(v) =>
                          setPlChannelIds((prev) =>
                            v
                              ? [...prev, ch.id]
                              : prev.filter((x) => x !== ch.id)
                          )
                        }
                      />
                      <span className='font-medium'>{ch.name}</span>
                      <span className='ms-auto font-mono text-[var(--foreground-muted)]'>
                        P{ch.priority}
                      </span>
                    </label>
                  )
                })}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setPoolOpen(false)}
            >
              取消
            </Button>
            <Button
              size='sm'
              onClick={async () => {
                await aiModelsAdminService.savePool(
                  {
                    code: plCode,
                    name: plName,
                    maxChannelSwitches: plSwitches,
                    channels: plChannelIds.map((cid) => {
                      const ch = channels.find((c) => c.id === cid)
                      return {
                        channelId: cid,
                        channelName: ch?.name,
                        enabled: ch?.enabled ?? true,
                        priority: ch?.priority ?? 1,
                      }
                    }),
                  },
                  editingPool?.id
                )
                appMessage.success('资源池配置已保存')
                setPoolOpen(false)
                await loadAll()
              }}
            >
              保存资源池
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 共享凭据弹窗 */}
      <Dialog open={credOpen} onOpenChange={setCredOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>
              {editingCred ? '编辑共享账号凭据' : '录入供应商共享账号'}
            </DialogTitle>
          </DialogHeader>
          <div className='space-y-3'>
            <div className='space-y-1.5'>
              <Label>账号备注名称</Label>
              <Input
                value={crName}
                onChange={(e) => setCrName(e.target.value)}
              />
            </div>
            <div className='space-y-1.5'>
              <Label>所属供应商</Label>
              <Select value={crProvider} onValueChange={setCrProvider}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {providers.map((p) => (
                    <SelectItem key={p.code} value={p.code}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className='space-y-1.5'>
              <Label>接口密钥（编辑时留空不修改）</Label>
              <PasswordInput
                value={crApiKey}
                onChange={(e) => setCrApiKey(e.target.value)}
                placeholder={
                  editingCred ? editingCred.apiKeyMasked : '输入供应商密钥...'
                }
              />
            </div>
            <div className='space-y-1.5'>
              <Label>每日预算配额上限（算力点）</Label>
              <NumberStepper
                size='sm'
                value={crDailyQuota}
                onChange={setCrDailyQuota}
                min={1000}
                max={10000000}
                step={5000}
                inputWidthClassName='w-24'
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setCredOpen(false)}
            >
              取消
            </Button>
            <Button
              size='sm'
              onClick={async () => {
                try {
                  await aiModelsAdminService.saveCredential(
                    {
                      name: crName,
                      providerCode: crProvider,
                      apiKey: crApiKey || undefined,
                      dailyQuota: crDailyQuota,
                    },
                    editingCred?.id
                  )
                  appMessage.success('共享账号凭据已保存')
                  setCredOpen(false)
                  await loadAll()
                } catch (err) {
                  notifyAdminError(err, '保存凭据失败')
                }
              }}
            >
              保存凭据
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 供应商弹窗 */}
      <Dialog open={prvOpen} onOpenChange={setPrvOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>新增自定义兼容供应商</DialogTitle>
          </DialogHeader>
          <div className='space-y-3'>
            <div className='space-y-1.5'>
              <Label>供应商编码</Label>
              <Input
                value={pvCode}
                onChange={(e) => setPvCode(e.target.value)}
                placeholder='azure_openai_cn'
                className='font-mono'
              />
            </div>
            <div className='space-y-1.5'>
              <Label>供应商显示名称</Label>
              <Input
                value={pvName}
                onChange={(e) => setPvName(e.target.value)}
              />
            </div>
            <div className='space-y-1.5'>
              <Label>默认接口地址</Label>
              <Input
                value={pvEndpoint}
                onChange={(e) => setPvEndpoint(e.target.value)}
                placeholder='https://api.example.com/v1'
                className='font-mono'
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setPrvOpen(false)}
            >
              取消
            </Button>
            <Button
              size='sm'
              onClick={async () => {
                await aiModelsAdminService.saveProvider(
                  {
                    code: pvCode,
                    name: pvName,
                    defaultEndpoint: pvEndpoint,
                  },
                  editingPrv?.id
                )
                appMessage.success('兼容供应商已保存')
                setPrvOpen(false)
                await loadAll()
              }}
            >
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
