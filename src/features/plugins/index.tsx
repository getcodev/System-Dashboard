import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { type ColumnDef, useTable } from '@tanstack/react-table'
import {
  Ban,
  Edit3,
  MoreHorizontal,
  Plus,
  RotateCcw,
  ShieldBan,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-react'
import {
  type AdminPluginCategory,
  type AdminPluginItem,
  type AdminPluginSubscriptionItem,
  type AdminUserListItem,
  type PluginItemType,
  type PluginSkuSpec,
  type PluginUnlockMode,
  type PromptAgentInputField,
  type SkillRole,
} from '@/contracts/admin-dto'
import { appMessage } from '@/lib/feedback'
import { extractAvatarChar, formatShortDate } from '@/lib/formatters'
import {
  notifyAdminError,
  pluginsAdminService,
  useHasAdminPerm,
  usersAdminService,
} from '@/services/admin'
import {
  NumberStepper,
  PromptSlotEditor,
  type PromptSlotItem,
} from '@/components/biz'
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
import { Textarea } from '@/components/ui/textarea'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

const UNLOCK_MODE_LABELS: Record<PluginUnlockMode, string> = {
  free: '全员免费',
  plan_included: '套餐内含',
  credits_unlock: '多规格订阅',
  admin_grant: '特批开通',
}

function resolveRuntimeBadge(plg: AdminPluginItem): {
  label: string
  variant: 'info' | 'warning' | 'primary'
} {
  if (plg.runtimeType === 'code_plugin') {
    return { label: '原生代码插件', variant: 'warning' }
  }
  if (plg.itemType === 'skill') {
    return { label: '自动化技能', variant: 'primary' }
  }
  return { label: 'Prompt 智能体', variant: 'info' }
}

export function PluginsAndHotspotHub() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/plugins/' })

  const canManage = useHasAdminPerm('system:plugins:manage')
  const canGrant = useHasAdminPerm([
    'system:plugins:grant',
    'system:plugins:manage',
  ])

  const rawTab = search.tab || 'catalog'
  const activeTab = rawTab === 'hotspot' ? 'catalog' : rawTab

  // 热点源编排已按设计规范提升为「词库与指令模板」第 3 个平行 Tab，保留旧链接自动跳转兼容
  useEffect(() => {
    if (search.tab === 'hotspot') {
      void navigate({
        to: '/content-templates',
        search: { tab: 'hotspot' as never },
        replace: true,
      })
    }
  }, [navigate, search.tab])

  const [plugins, setPlugins] = useState<AdminPluginItem[]>([])
  const [categories, setCategories] = useState<AdminPluginCategory[]>([])
  const [subs, setSubs] = useState<AdminPluginSubscriptionItem[]>([])
  const [users, setUsers] = useState<AdminUserListItem[]>([])

  // 720px PromptAgent & Plugin Orchestration Sheet
  const [agentSheetOpen, setAgentSheetOpen] = useState(false)
  const [isCreatingPlugin, setIsCreatingPlugin] = useState(true)
  const [agCode, setAgCode] = useState('')
  const [agName, setAgName] = useState('')
  const [agItemType, setAgItemType] = useState<PluginItemType>('agent')
  const [agRuntimeType, setAgRuntimeType] = useState<
    'code_plugin' | 'prompt_agent'
  >('prompt_agent')
  const [agRole, setAgRole] = useState<SkillRole>('seo_writer')
  const [agCategory, setAgCategory] = useState('seo_growth')
  const [agSummary, setAgSummary] = useState('')
  const [agUnlockMode, setAgUnlockMode] =
    useState<PluginUnlockMode>('credits_unlock')
  const [agTrialUses, setAgTrialUses] = useState(3)
  const [agRunCredits, setAgRunCredits] = useState(8)
  const [agStatus, setAgStatus] = useState<'published' | 'disabled'>(
    'published'
  )
  const [agSystemPrompt, setAgSystemPrompt] = useState('')
  const [agUserPrompt, setAgUserPrompt] = useState('')
  const [agFields, setAgFields] = useState<PromptAgentInputField[]>([])
  const [agSkus, setAgSkus] = useState<PluginSkuSpec[]>([])
  const [saving, setSaving] = useState(false)

  // Category Modal
  const [catModalOpen, setCatModalOpen] = useState(false)
  const [catId, setCatId] = useState<number | undefined>(undefined)
  const [catCode, setCatCode] = useState('')
  const [catName, setCatName] = useState('')
  const [catSort, setCatSort] = useState(20)

  // Grant Subscription Modal
  const [grantOpen, setGrantOpen] = useState(false)
  const [grantUserId, setGrantUserId] = useState<number>(1001)
  const [grantPluginCode, setGrantPluginCode] = useState('hotspot_radar_pro')
  const [grantDays, setGrantDays] = useState(30)

  const loadWorkspace = useCallback(async () => {
    try {
      const [plgRes, catRes, subRes, usrRes] = await Promise.all([
        pluginsAdminService.list(),
        pluginsAdminService.listCategories(),
        pluginsAdminService.listSubscriptions({ page: 1, pageSize: 100 }),
        usersAdminService.list({ page: 1, pageSize: 200 }),
      ])
      setPlugins(plgRes)
      setCategories(catRes)
      setSubs(subRes.list)
      setUsers(usrRes.list)
    } catch (err) {
      notifyAdminError(err, '加载技能与插件中心失败')
    }
  }, [])

  useEffect(() => {
    void loadWorkspace()
  }, [loadWorkspace])

  const openCreateAgent = () => {
    setIsCreatingPlugin(true)
    setAgCode('')
    setAgName('')
    setAgItemType('agent')
    setAgRuntimeType('prompt_agent')
    setAgRole('seo_writer')
    setAgCategory(categories[0]?.code || 'seo_growth')
    setAgSummary('')
    setAgUnlockMode('credits_unlock')
    setAgTrialUses(3)
    setAgRunCredits(8)
    setAgStatus('published')
    setAgSystemPrompt('你是深耕企业获客与内容合规的行业顾问智能体。')
    setAgUserPrompt(
      '请围绕核心词【{keyword}】与客户服务区域（参考企业地址：{地址}）生成结构化分析方案。'
    )
    setAgFields([
      {
        key: 'keyword',
        label: '核心产品或业务词',
        type: 'text',
        required: true,
        placeholder: '输入主营产品关键词',
      },
    ])
    setAgSkus([
      {
        code: 'sku_month',
        label: '月度解锁',
        durationDays: 30,
        creditsCost: 300,
        priceInCents: 4900,
      },
    ])
    setAgentSheetOpen(true)
  }

  const openEditPlugin = useCallback((item: AdminPluginItem) => {
    setIsCreatingPlugin(false)
    setAgCode(item.code)
    setAgName(item.name)
    setAgItemType(item.itemType)
    setAgRuntimeType(item.runtimeType)
    setAgRole(item.skillRole)
    setAgCategory(item.categoryCode)
    setAgSummary(item.summary)
    setAgUnlockMode(item.unlockMode)
    setAgTrialUses(item.trialUses)
    setAgRunCredits(item.runCreditsCost)
    setAgStatus(item.status)
    setAgSystemPrompt(item.runtimeConfig?.systemPrompt || '')
    setAgUserPrompt(item.runtimeConfig?.userPromptTemplate || '')
    setAgFields(
      item.runtimeConfig?.inputFields ? [...item.runtimeConfig.inputFields] : []
    )
    setAgSkus([...item.skus])
    setAgentSheetOpen(true)
  }, [])

  const handleTogglePluginStatus = useCallback(
    async (plg: AdminPluginItem) => {
      const nextStatus = plg.status === 'published' ? 'disabled' : 'published'
      try {
        await pluginsAdminService.update(plg.code, {
          name: plg.name,
          status: nextStatus,
        })
        appMessage.success(
          `「${plg.name}」已${nextStatus === 'published' ? '重新上架' : '下架停用'}`
        )
        await loadWorkspace()
      } catch (err) {
        notifyAdminError(err, '更新插件状态失败')
      }
    },
    [loadWorkspace]
  )

  const handleSavePlugin = async () => {
    setSaving(true)
    try {
      const payload: Partial<AdminPluginItem> & { code: string; name: string } =
        {
          code: agCode.trim(),
          name: agName.trim(),
          itemType: agItemType,
          runtimeType: agRuntimeType,
          skillRole: agRole,
          categoryCode: agCategory,
          summary: agSummary,
          unlockMode: agUnlockMode,
          trialUses: agTrialUses,
          runCreditsCost: agRunCredits,
          status: agStatus,
          skus: agSkus,
          creditsCost: agSkus[0]?.creditsCost ?? 0,
          priceInCents: agSkus[0]?.priceInCents ?? 0,
          runtimeConfig:
            agRuntimeType === 'prompt_agent'
              ? {
                  systemPrompt: agSystemPrompt,
                  userPromptTemplate: agUserPrompt,
                  inputFields: agFields,
                  modelPoolCode: 'ai_agent',
                  injectBrandProfile: true,
                  outputFormat: 'markdown',
                }
              : null,
        }
      if (isCreatingPlugin) {
        await pluginsAdminService.create(payload)
        appMessage.success(`智能体「${agName}」已发布上架`)
      } else {
        await pluginsAdminService.update(agCode, payload)
        appMessage.success(`「${agName}」配置已更新`)
      }
      setAgentSheetOpen(false)
      await loadWorkspace()
    } catch (err) {
      notifyAdminError(err, '保存插件配置失败')
    } finally {
      setSaving(false)
    }
  }

  const dynamicSlots: PromptSlotItem[] = [
    ...agFields
      .filter((f) => f.key.trim())
      .map((f) => ({
        token: `{${f.key.trim()}}`,
        label: `{${f.key.trim()}} (${f.label || '输入变量'})`,
      })),
    {
      token: '{地址}',
      guarded: true,
      guardReason:
        '受业务红线保护占位符（自动注入客户企业经营地址，不可移除）',
    },
  ]

  /* ==================== Tab 1: 插件与智能体 7 列单行化 ==================== */
  const catalogColumns = useMemo<ColumnDef<DataTableFeatures, AdminPluginItem>[]>(
    () => [
      {
        id: 'pluginEntity',
        accessorFn: (r) => `${r.name} ${r.code} ${r.categoryName} ${r.summary}`,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='名称 / 唯一编码' />
        ),
        cell: ({ row }) => {
          const plg = row.original
          return (
            <div className='flex max-w-[270px] min-w-[210px] items-center gap-2.5'>
              <span className='grid size-8 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
                {extractAvatarChar(plg.name, '技')}
              </span>
              <div className='flex min-w-0 flex-col gap-0.5'>
                <button
                  type='button'
                  onClick={() => openEditPlugin(plg)}
                  className='truncate text-start text-[14px] leading-5 font-medium text-foreground underline-offset-3 hover:text-primary hover:underline'
                >
                  {plg.name}
                </button>
                <div className='truncate font-mono text-xs text-[var(--foreground-muted)]'>
                  {plg.code} · {plg.categoryName}
                </div>
              </div>
            </div>
          )
        },
        enableHiding: false,
      },
      {
        id: 'runtimeType',
        accessorKey: 'runtimeType',
        header: () => <span>形态与引擎</span>,
        cell: ({ row }) => {
          const meta = resolveRuntimeBadge(row.original)
          return (
            <span className='whitespace-nowrap'>
              <Badge variant={meta.variant}>{meta.label}</Badge>
            </span>
          )
        },
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        accessorKey: 'unlockMode',
        header: () => <span>商业解锁</span>,
        cell: ({ row }) => {
          const plg = row.original
          return (
            <HoverCard openDelay={120}>
              <HoverCardTrigger asChild>
                <span className='cursor-default border-b border-dashed border-[var(--foreground-muted)]/45 text-[13px] whitespace-nowrap text-[var(--foreground-secondary)]'>
                  {UNLOCK_MODE_LABELS[plg.unlockMode] || plg.unlockMode}
                </span>
              </HoverCardTrigger>
              <HoverCardContent className='w-60 p-3 text-xs'>
                <div className='mb-1.5 border-b border-[var(--row-border)] pb-1 font-medium text-[var(--foreground-strong)]'>
                  商业化解锁与试用规则
                </div>
                <div className='space-y-1'>
                  <div className='flex justify-between'>
                    <span className='text-[var(--foreground-tertiary)]'>
                      未解锁免费试用
                    </span>
                    <span className='font-mono tabular-nums'>
                      {plg.trialUses} 次
                    </span>
                  </div>
                  {plg.skus.length > 0 ? (
                    plg.skus.map((sku) => (
                      <div key={sku.code} className='flex justify-between'>
                        <span className='text-[var(--foreground-tertiary)]'>
                          {sku.label} ({sku.durationDays}天)
                        </span>
                        <span className='font-mono tabular-nums'>
                          {sku.creditsCost} 点
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className='text-[var(--foreground-tertiary)]'>
                      无独立付费周期规格
                    </div>
                  )}
                </div>
              </HoverCardContent>
            </HoverCard>
          )
        },
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        accessorKey: 'runCreditsCost',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='单次消耗' align='right' />
        ),
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <span className='font-mono text-[13px] whitespace-nowrap tabular-nums'>
            {row.original.runCreditsCost} 点/次
          </span>
        ),
      },
      {
        accessorKey: 'activeSubscriptionCount',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='活跃订阅' align='right' />
        ),
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const plg = row.original
          return (
            <HoverCard openDelay={120}>
              <HoverCardTrigger asChild>
                <span className='cursor-default border-b border-dashed border-[var(--foreground-muted)]/45 font-mono text-[13px] whitespace-nowrap text-foreground tabular-nums'>
                  {plg.activeSubscriptionCount} 家
                </span>
              </HoverCardTrigger>
              <HoverCardContent align='end' className='w-52 p-3 text-xs'>
                <div className='flex justify-between'>
                  <span className='text-[var(--foreground-tertiary)]'>
                    历史累计调用
                  </span>
                  <span className='font-mono font-medium tabular-nums'>
                    {plg.useCount.toLocaleString()} 次
                  </span>
                </div>
              </HoverCardContent>
            </HoverCard>
          )
        },
      },
      {
        accessorKey: 'status',
        header: () => <span className='ps-5'>状态</span>,
        meta: { className: 'ps-5!' },
        cell: ({ row }) => (
          <span className='whitespace-nowrap'>
            <StatusBadge
              tone={row.original.status === 'published' ? 'success' : 'neutral'}
              label={row.original.status === 'published' ? '已上架' : '已下架'}
            />
          </span>
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        id: 'itemType',
        accessorKey: 'itemType',
        header: () => <span>能力形态</span>,
        cell: ({ row }) => (
          <span className='text-xs whitespace-nowrap'>
            {row.original.itemType}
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
          const plg = row.original
          return (
            <div className='flex items-center justify-end gap-0.5 whitespace-nowrap'>
              <Button
                variant='ghost'
                size='xs'
                className='h-7 px-2 font-normal text-[var(--foreground-secondary)] hover:bg-primary/8 hover:text-primary'
                onClick={() => openEditPlugin(plg)}
              >
                配置
              </Button>
              {canGrant && (
                <Button
                  variant='ghost'
                  size='xs'
                  className='h-7 px-2 font-normal text-[var(--foreground-secondary)] hover:bg-primary/8 hover:text-primary'
                  onClick={() => {
                    setGrantPluginCode(plg.code)
                    setGrantOpen(true)
                  }}
                >
                  授权
                </Button>
              )}
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button variant='ghost' size='icon-xs' aria-label='更多操作'>
                    <MoreHorizontal className='size-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-44'>
                  <DropdownMenuItem onClick={() => openEditPlugin(plg)}>
                    <Edit3 className='size-3.5' />
                    编排提示词与规格
                  </DropdownMenuItem>
                  {canManage && (
                    <DropdownMenuItem
                      onClick={() => void handleTogglePluginStatus(plg)}
                    >
                      {plg.status === 'published' ? (
                        <>
                          <Ban className='size-3.5' />
                          下架停用
                        </>
                      ) : (
                        <>
                          <RotateCcw className='size-3.5' />
                          重新上架
                        </>
                      )}
                    </DropdownMenuItem>
                  )}
                  {canManage && (
                    <>
                      <DropdownMenuSeparator />
                      {plg.runtimeType === 'code_plugin' ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span tabIndex={0} className='block'>
                              <DropdownMenuItem variant='destructive' disabled>
                                <Trash2 className='size-3.5' />
                                删除
                              </DropdownMenuItem>
                            </span>
                          </TooltipTrigger>
                          <TooltipContent side='left' className='max-w-[230px]'>
                            原生代码插件与核心引擎绑定，仅支持下架停用，不可物理删除。
                          </TooltipContent>
                        </Tooltip>
                      ) : (
                        <DropdownMenuItem
                          variant='destructive'
                          onClick={async () => {
                            await pluginsAdminService.remove(plg.code)
                            appMessage.success(`已删除智能体「${plg.name}」`)
                            await loadWorkspace()
                          }}
                        >
                          <Trash2 className='size-3.5' />
                          删除
                        </DropdownMenuItem>
                      )}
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
      canGrant,
      canManage,
      handleTogglePluginStatus,
      loadWorkspace,
      openEditPlugin,
    ]
  )

  const catalogTable = useTable({
    features: dataTableFeatures,
    data: plugins,
    columns: catalogColumns,
    initialState: {
      pagination: { pageIndex: 0, pageSize: 10 },
      columnVisibility: { itemType: false },
    },
  })

  /* ==================== Tab 2: 插件分类字典 ==================== */
  const categoryColumns = useMemo<
    ColumnDef<DataTableFeatures, AdminPluginCategory>[]
  >(
    () => [
      {
        id: 'catEntity',
        accessorFn: (r) => `${r.name} ${r.code}`,
        header: () => <span>分类名称 / 编码</span>,
        cell: ({ row }) => (
          <div className='flex items-center gap-2.5'>
            <span className='grid size-8 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
              {extractAvatarChar(row.original.name, '类')}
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
        enableHiding: false,
      },
      {
        accessorKey: 'pluginCount',
        header: () => <div className='text-end'>挂载能力数</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <span className='font-mono text-[13px] whitespace-nowrap tabular-nums'>
            {row.original.pluginCount} 款
          </span>
        ),
      },
      {
        accessorKey: 'sort',
        header: () => <div className='text-end'>排序权重</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <span className='font-mono text-[13px] whitespace-nowrap tabular-nums'>
            {row.original.sort}
          </span>
        ),
      },
      {
        id: 'catStatus',
        accessorFn: (r) => (r.enabled ? 'enabled' : 'disabled'),
        header: () => <span className='ps-5'>状态</span>,
        meta: { className: 'ps-5!' },
        cell: ({ row }) => (
          <span className='whitespace-nowrap'>
            <StatusBadge
              tone={row.original.enabled ? 'success' : 'neutral'}
              label={row.original.enabled ? '显示中' : '已隐藏'}
            />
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
          const cat = row.original
          return (
            <div className='flex items-center justify-end gap-0.5 whitespace-nowrap'>
              <Button
                variant='ghost'
                size='xs'
                className='h-7 px-2 font-normal text-[var(--foreground-secondary)] hover:bg-primary/8 hover:text-primary'
                onClick={() => {
                  setCatId(cat.id)
                  setCatCode(cat.code)
                  setCatName(cat.name)
                  setCatSort(cat.sort)
                  setCatModalOpen(true)
                }}
              >
                编辑
              </Button>
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button variant='ghost' size='icon-xs' aria-label='分类操作'>
                    <MoreHorizontal className='size-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-40'>
                  {canManage &&
                    (cat.pluginCount > 0 ? (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span tabIndex={0} className='block'>
                            <DropdownMenuItem variant='destructive' disabled>
                              <Trash2 className='size-3.5' />
                              删除分类
                            </DropdownMenuItem>
                          </span>
                        </TooltipTrigger>
                        <TooltipContent side='left'>
                          分类下挂载 {cat.pluginCount} 款插件，无法直接删除
                        </TooltipContent>
                      </Tooltip>
                    ) : (
                      <DropdownMenuItem
                        variant='destructive'
                        onClick={async () => {
                          await pluginsAdminService.deleteCategory(cat.id)
                          appMessage.success('空分类已删除')
                          await loadWorkspace()
                        }}
                      >
                        <Trash2 className='size-3.5' />
                        删除分类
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
    [canManage, loadWorkspace]
  )

  const categoryTable = useTable({
    features: dataTableFeatures,
    data: categories,
    columns: categoryColumns,
    initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
  })

  /* ==================== Tab 3: 客户订阅与手工授权 ==================== */
  const subColumns = useMemo<
    ColumnDef<DataTableFeatures, AdminPluginSubscriptionItem>[]
  >(
    () => [
      {
        id: 'subEntity',
        accessorFn: (r) =>
          `${r.pluginName || r.pluginCode} ${r.username} ${r.phone || ''}`,
        header: () => <span>授权插件 / 客户账号</span>,
        cell: ({ row }) => {
          const sub = row.original
          return (
            <div className='flex items-center gap-2.5'>
              <span className='grid size-8 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
                {extractAvatarChar(sub.pluginName || sub.pluginCode, '授')}
              </span>
              <div className='flex flex-col gap-0.5'>
                <span className='text-[14px] leading-5 font-medium text-foreground'>
                  {sub.pluginName || sub.pluginCode}
                </span>
                <span className='font-mono text-xs text-[var(--foreground-muted)]'>
                  @{sub.username} · {sub.pluginCode}
                </span>
              </div>
            </div>
          )
        },
        enableHiding: false,
      },
      {
        accessorKey: 'grantSource',
        header: () => <span>授权来源</span>,
        cell: ({ row }) => (
          <Badge variant='primary' className='whitespace-nowrap'>
            {row.original.grantSource === 'admin_grant'
              ? '管理员特批'
              : row.original.grantSource === 'credits_exchange'
                ? '算力兑换'
                : row.original.grantSource}
          </Badge>
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        accessorKey: 'unlockedAt',
        header: () => <span>开通日期</span>,
        cell: ({ row }) => (
          <span className='font-mono text-[13px] whitespace-nowrap text-[var(--foreground-tertiary)] tabular-nums'>
            {formatShortDate(row.original.unlockedAt)}
          </span>
        ),
      },
      {
        accessorKey: 'expiresAt',
        header: () => <span>到期日期</span>,
        cell: ({ row }) => (
          <span className='font-mono text-[13px] whitespace-nowrap text-[var(--foreground-tertiary)] tabular-nums'>
            {row.original.expiresAt
              ? formatShortDate(row.original.expiresAt)
              : '长期有效'}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: () => <span>状态</span>,
        cell: ({ row }) => (
          <span className='whitespace-nowrap'>
            <StatusBadge
              tone={row.original.status === 'active' ? 'success' : 'neutral'}
              label={row.original.status === 'active' ? '生效中' : '已失效'}
            />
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
          const sub = row.original
          return (
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant='ghost' size='icon-xs' aria-label='授权操作'>
                  <MoreHorizontal className='size-4' />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align='end' className='w-40'>
                <DropdownMenuItem
                  disabled={!canGrant || sub.status !== 'active'}
                  variant='destructive'
                  onClick={async () => {
                    await pluginsAdminService.revokeSubscription(
                      sub.userId,
                      sub.pluginCode
                    )
                    appMessage.success('已吊销该客户插件授权')
                    await loadWorkspace()
                  }}
                >
                  <ShieldBan className='size-3.5' />
                  吊销插件授权
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )
        },
        enableHiding: false,
      },
    ],
    [canGrant, loadWorkspace]
  )

  const subTable = useTable({
    features: dataTableFeatures,
    data: subs,
    columns: subColumns,
    initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
  })

  return (
    <>
      <TopBar
        section='商业化与 AI 底座'
        title='技能与插件中心'
        onRefresh={() => void loadWorkspace()}
      />

      <Main>
        <Tabs
          value={activeTab}
          onValueChange={(v) =>
            void navigate({
              to: '/plugins',
              search: {
                tab: v as 'catalog' | 'categories' | 'subscriptions',
              },
              replace: true,
            })
          }
          className='gap-3.5'
        >
          <div className='border-b border-[var(--row-border)] pb-0.5'>
            <TabsList variant='underline' className='w-auto border-b-0'>
              <TabsTrigger value='catalog'>插件与智能体</TabsTrigger>
              <TabsTrigger value='categories'>插件分类字典</TabsTrigger>
              <TabsTrigger value='subscriptions'>
                客户订阅与手工授权
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Tab 1: 插件与智能体 */}
          <TabsContent value='catalog' className='space-y-3.5'>
            <DataTableFilterCard
              table={catalogTable}
              searchKey='pluginEntity'
              searchPlaceholder='搜索插件名称、唯一编码或分类...'
              extraLeft={
                <>
                  <DataTableFacetedFilter
                    column={catalogTable.getColumn('itemType')}
                    title='形态'
                    options={[
                      { label: '行业智能体', value: 'agent' },
                      { label: '功能插件', value: 'plugin' },
                      { label: '单项技能', value: 'skill' },
                    ]}
                  />
                  <DataTableFacetedFilter
                    column={catalogTable.getColumn('runtimeType')}
                    title='运行引擎'
                    options={[
                      { label: 'Prompt 智能体', value: 'prompt_agent' },
                      { label: '原生代码插件', value: 'code_plugin' },
                    ]}
                  />
                  <DataTableFacetedFilter
                    column={catalogTable.getColumn('unlockMode')}
                    title='解锁模式'
                    options={Object.entries(UNLOCK_MODE_LABELS).map(
                      ([k, lbl]) => ({ label: lbl, value: k })
                    )}
                  />
                </>
              }
              statusTabs={{
                columnId: 'status',
                allValue: 'all',
                options: [
                  { value: 'all', label: '全部', count: plugins.length },
                  {
                    value: 'published',
                    label: '已上架',
                    count: plugins.filter((p) => p.status === 'published')
                      .length,
                    dotColor: 'var(--success)',
                  },
                  {
                    value: 'disabled',
                    label: '已下架',
                    count: plugins.filter((p) => p.status !== 'published')
                      .length,
                    dotColor: 'var(--g-400)',
                  },
                ],
              }}
            />

            <DataTablePanel
              table={catalogTable}
              entityLabel='款插件与智能体'
              onRefresh={() => void loadWorkspace()}
              columnLabels={{
                runtimeType: '形态与引擎',
                unlockMode: '商业解锁',
                runCreditsCost: '单次消耗',
                activeSubscriptionCount: '活跃订阅',
                status: '状态',
                itemType: '能力形态',
              }}
              actions={
                canManage && (
                  <Button size='sm' onClick={openCreateAgent}>
                    <Sparkles className='size-3.5' />
                    新建智能体
                  </Button>
                )
              }
            />
          </TabsContent>

          {/* Tab 2: 插件分类字典 */}
          <TabsContent value='categories' className='space-y-3.5'>
            <DataTableFilterCard
              table={categoryTable}
              searchKey='catEntity'
              searchPlaceholder='搜索分类名称或编码...'
              extraLeft={
                <DataTableFacetedFilter
                  column={categoryTable.getColumn('catStatus')}
                  title='展示状态'
                  options={[
                    { label: '显示中', value: 'enabled' },
                    { label: '已隐藏', value: 'disabled' },
                  ]}
                />
              }
            />

            <DataTablePanel
              table={categoryTable}
              entityLabel='个插件分类'
              onRefresh={() => void loadWorkspace()}
              actions={
                canManage && (
                  <Button
                    size='sm'
                    onClick={() => {
                      setCatId(undefined)
                      setCatCode('')
                      setCatName('')
                      setCatSort(50)
                      setCatModalOpen(true)
                    }}
                  >
                    <Plus className='size-3.5' />
                    新建插件分类
                  </Button>
                )
              }
            />
          </TabsContent>

          {/* Tab 3: 客户订阅与手工授权 */}
          <TabsContent value='subscriptions' className='space-y-3.5'>
            <DataTableFilterCard
              table={subTable}
              searchKey='subEntity'
              searchPlaceholder='搜索插件名称或 @客户账号...'
              extraLeft={
                <DataTableFacetedFilter
                  column={subTable.getColumn('grantSource')}
                  title='授权来源'
                  options={[
                    { label: '管理员特批', value: 'admin_grant' },
                    { label: '算力兑换', value: 'credits_exchange' },
                  ]}
                />
              }
              statusTabs={{
                columnId: 'status',
                allValue: 'all',
                options: [
                  { value: 'all', label: '全部', count: subs.length },
                  {
                    value: 'active',
                    label: '生效中',
                    count: subs.filter((s) => s.status === 'active').length,
                    dotColor: 'var(--success)',
                  },
                  {
                    value: 'revoked',
                    label: '已吊销',
                    count: subs.filter((s) => s.status !== 'active').length,
                    dotColor: 'var(--g-400)',
                  },
                ],
              }}
            />

            <DataTablePanel
              table={subTable}
              entityLabel='条客户订阅记录'
              onRefresh={() => void loadWorkspace()}
              actions={
                canGrant && (
                  <Button size='sm' onClick={() => setGrantOpen(true)}>
                    <UserPlus className='size-3.5' />
                    手工授权客户
                  </Button>
                )
              }
            />
          </TabsContent>
        </Tabs>
      </Main>

      {/* 720px 零代码智能体与插件编排抽屉 */}
      <Sheet open={agentSheetOpen} onOpenChange={setAgentSheetOpen}>
        <SheetContent size='lg'>
          <SheetHeader>
            <SheetTitle>
              {isCreatingPlugin
                ? '新建声明式行业智能体'
                : `配置插件与智能体 · ${agName}`}
            </SheetTitle>
            <SheetDescription>
              通过声明输入表单变量与包含受保护 <code className='font-mono'>{`{地址}`}</code> 的提示词模板即时发布至客户端市场。
            </SheetDescription>
          </SheetHeader>

          <div className='flex-1 space-y-4 overflow-y-auto p-5'>
            <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2'>
              <div className='space-y-1.5'>
                <Label>唯一英文编码</Label>
                <Input
                  value={agCode}
                  disabled={!isCreatingPlugin}
                  onChange={(e) => setAgCode(e.target.value)}
                  placeholder='industry_faq_generator'
                  className='font-mono'
                />
              </div>
              <div className='space-y-1.5'>
                <Label>能力显示名称</Label>
                <Input
                  value={agName}
                  onChange={(e) => setAgName(e.target.value)}
                  placeholder='例如：B2B 产品技术问答生成官'
                />
              </div>
              <div className='space-y-1.5'>
                <Label>所属市场分类</Label>
                <Select value={agCategory} onValueChange={setAgCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.code} value={c.code}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className='space-y-1.5'>
                <Label>商业解锁模式</Label>
                <Select
                  value={agUnlockMode}
                  onValueChange={(v) => setAgUnlockMode(v as PluginUnlockMode)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='free'>全员免费开放</SelectItem>
                    <SelectItem value='plan_included'>随付费套餐内含</SelectItem>
                    <SelectItem value='credits_unlock'>
                      多规格算力兑换订阅
                    </SelectItem>
                    <SelectItem value='admin_grant'>仅管理员特批开通</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className='space-y-1.5'>
                <Label>未解锁免费试用次数</Label>
                <NumberStepper
                  size='sm'
                  value={agTrialUses}
                  onChange={setAgTrialUses}
                  min={0}
                  max={50}
                />
              </div>
              <div className='space-y-1.5'>
                <Label>单次执行消耗算力</Label>
                <NumberStepper
                  size='sm'
                  value={agRunCredits}
                  onChange={setAgRunCredits}
                  min={0}
                  max={500}
                />
              </div>
              <div className='space-y-1.5 sm:col-span-2'>
                <Label>一句话价值简介</Label>
                <Input
                  value={agSummary}
                  onChange={(e) => setAgSummary(e.target.value)}
                />
              </div>
            </div>

            <div className='space-y-2 rounded-[10px] border border-[var(--surface-border)] p-3.5'>
              <div className='flex items-center justify-between'>
                <span className='text-xs font-medium text-[var(--foreground-strong)]'>
                  周期订阅规格列表
                </span>
                <Button
                  type='button'
                  variant='outline'
                  size='xs'
                  onClick={() =>
                    setAgSkus((prev) => [
                      ...prev,
                      {
                        code: `sku_${prev.length + 1}`,
                        label: '季度订阅',
                        durationDays: 90,
                        creditsCost: 800,
                        priceInCents: 12900,
                      },
                    ])
                  }
                >
                  <Plus className='size-3' />
                  添加规格
                </Button>
              </div>
              {agSkus.map((sku, idx) => (
                <div
                  key={idx}
                  className='grid grid-cols-4 items-center gap-2 text-xs'
                >
                  <Input
                    size='sm'
                    value={sku.label}
                    onChange={(e) =>
                      setAgSkus((prev) =>
                        prev.map((s, i) =>
                          i === idx ? { ...s, label: e.target.value } : s
                        )
                      )
                    }
                    placeholder='规格名称'
                  />
                  <Input
                    size='sm'
                    value={String(sku.durationDays)}
                    onChange={(e) =>
                      setAgSkus((prev) =>
                        prev.map((s, i) =>
                          i === idx
                            ? { ...s, durationDays: Number(e.target.value) || 30 }
                            : s
                        )
                      )
                    }
                    placeholder='有效天数'
                    className='font-mono'
                  />
                  <Input
                    size='sm'
                    value={String(sku.creditsCost)}
                    onChange={(e) =>
                      setAgSkus((prev) =>
                        prev.map((s, i) =>
                          i === idx
                            ? { ...s, creditsCost: Number(e.target.value) || 0 }
                            : s
                        )
                      )
                    }
                    placeholder='兑换算力'
                    className='font-mono'
                  />
                  <Button
                    type='button'
                    variant='ghost'
                    size='xs'
                    onClick={() =>
                      setAgSkus((prev) => prev.filter((_, i) => i !== idx))
                    }
                  >
                    移除
                  </Button>
                </div>
              ))}
            </div>

            {agRuntimeType === 'prompt_agent' && (
              <>
                <div className='space-y-2 rounded-[10px] border border-[var(--surface-border)] p-3.5'>
                  <div className='flex items-center justify-between'>
                    <span className='text-xs font-medium text-[var(--foreground-strong)]'>
                      客户端动态输入表单字段
                    </span>
                    <Button
                      type='button'
                      variant='outline'
                      size='xs'
                      onClick={() =>
                        setAgFields((prev) => [
                          ...prev,
                          {
                            key: `field_${prev.length + 1}`,
                            label: '补充业务参数',
                            type: 'text',
                            required: false,
                          },
                        ])
                      }
                    >
                      <Plus className='size-3' />
                      新增字段
                    </Button>
                  </div>
                  {agFields.map((fld, idx) => (
                    <div
                      key={idx}
                      className='grid grid-cols-1 gap-2 rounded-[6px] bg-[var(--surface-muted)] p-2 sm:grid-cols-4'
                    >
                      <Input
                        size='sm'
                        value={fld.key}
                        onChange={(e) =>
                          setAgFields((prev) =>
                            prev.map((f, i) =>
                              i === idx ? { ...f, key: e.target.value } : f
                            )
                          )
                        }
                        placeholder='变量名'
                        className='font-mono'
                      />
                      <Input
                        size='sm'
                        value={fld.label}
                        onChange={(e) =>
                          setAgFields((prev) =>
                            prev.map((f, i) =>
                              i === idx ? { ...f, label: e.target.value } : f
                            )
                          )
                        }
                        placeholder='显示标签'
                      />
                      <Select
                        value={fld.type}
                        onValueChange={(v) =>
                          setAgFields((prev) =>
                            prev.map((f, i) =>
                              i === idx
                                ? {
                                    ...f,
                                    type: v as 'text' | 'textarea' | 'select',
                                  }
                                : f
                            )
                          )
                        }
                      >
                        <SelectTrigger size='sm'>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value='text'>单行输入</SelectItem>
                          <SelectItem value='textarea'>多行文本</SelectItem>
                          <SelectItem value='select'>下拉单选</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button
                        type='button'
                        variant='ghost'
                        size='xs'
                        onClick={() =>
                          setAgFields((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                      >
                        删除字段
                      </Button>
                    </div>
                  ))}
                </div>

                <div className='space-y-1.5'>
                  <Label>角色系统提示词设定</Label>
                  <Textarea
                    rows={2}
                    value={agSystemPrompt}
                    onChange={(e) => setAgSystemPrompt(e.target.value)}
                  />
                </div>

                <div className='space-y-1.5'>
                  <Label>
                    业务指令模板（支持点击插入上方表单变量及受保护{' '}
                    <code className='font-mono'>{`{地址}`}</code> 占位符）
                  </Label>
                  <PromptSlotEditor
                    value={agUserPrompt}
                    onChange={setAgUserPrompt}
                    slots={dynamicSlots}
                    minRows={4}
                  />
                </div>
              </>
            )}

            <div className='flex items-center justify-between rounded-[8px] border border-[var(--row-border)] px-3.5 py-2.5 text-xs'>
              <span className='font-medium'>客户端市场上架状态</span>
              <Switch
                checked={agStatus === 'published'}
                onCheckedChange={(v) =>
                  setAgStatus(v ? 'published' : 'disabled')
                }
              />
            </div>
          </div>

          <SheetFooter>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setAgentSheetOpen(false)}
            >
              取消
            </Button>
            {canManage && (
              <Button
                size='sm'
                loading={saving}
                onClick={() => void handleSavePlugin()}
              >
                保存并发布
              </Button>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* 分类编辑弹窗 */}
      <Dialog open={catModalOpen} onOpenChange={setCatModalOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>{catId ? '编辑插件分类' : '新建插件分类'}</DialogTitle>
          </DialogHeader>
          <div className='space-y-3'>
            <div className='space-y-1.5'>
              <Label>分类编码</Label>
              <Input
                value={catCode}
                onChange={(e) => setCatCode(e.target.value)}
                className='font-mono'
              />
            </div>
            <div className='space-y-1.5'>
              <Label>分类名称</Label>
              <Input
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
              />
            </div>
            <div className='space-y-1.5'>
              <Label>排序权重</Label>
              <NumberStepper
                size='sm'
                value={catSort}
                onChange={setCatSort}
                min={1}
                max={999}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setCatModalOpen(false)}
            >
              取消
            </Button>
            <Button
              size='sm'
              onClick={async () => {
                await pluginsAdminService.saveCategory({
                  id: catId,
                  code: catCode,
                  name: catName,
                  sort: catSort,
                })
                appMessage.success('插件分类已保存')
                setCatModalOpen(false)
                await loadWorkspace()
              }}
            >
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 手工授权客户插件弹窗 */}
      <Dialog open={grantOpen} onOpenChange={setGrantOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>手工授权客户解锁插件</DialogTitle>
            <DialogDescription>
              为指定企业客户直接开通插件或智能体使用权，授权记录同步写入安全审计台账。
            </DialogDescription>
          </DialogHeader>
          <div className='space-y-3'>
            <div className='space-y-1.5'>
              <Label>目标企业客户</Label>
              <Select
                value={String(grantUserId)}
                onValueChange={(v) => setGrantUserId(Number(v))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {users.map((u) => (
                    <SelectItem key={u.id} value={String(u.id)}>
                      {u.companyName || `@${u.username}`} (@{u.username})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className='space-y-1.5'>
              <Label>授权插件 / 智能体</Label>
              <Select
                value={grantPluginCode}
                onValueChange={setGrantPluginCode}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {plugins.map((p) => (
                    <SelectItem key={p.code} value={p.code}>
                      {p.name} ({p.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className='space-y-1.5'>
              <Label>授权有效天数（0 表示长期有效）</Label>
              <NumberStepper
                size='sm'
                value={grantDays}
                onChange={setGrantDays}
                min={0}
                max={3650}
                step={30}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setGrantOpen(false)}
            >
              取消
            </Button>
            <Button
              size='sm'
              onClick={async () => {
                await pluginsAdminService.grantSubscription({
                  userId: grantUserId,
                  pluginCode: grantPluginCode,
                  durationDays: grantDays || null,
                })
                appMessage.success('客户插件授权已生效')
                setGrantOpen(false)
                await loadWorkspace()
              }}
            >
              确认授权
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
