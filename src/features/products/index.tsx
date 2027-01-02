import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { type ColumnDef, useTable } from '@tanstack/react-table'
import {
  Ban,
  CheckSquare,
  CopyPlus,
  Edit3,
  Lock,
  MoreHorizontal,
  Plus,
  RotateCcw,
  ShieldAlert,
  Trash2,
} from 'lucide-react'
import {
  type AdminPluginItem,
  ALL_CLIENT_MENU_KEYS,
  buildDefaultPlatformLimits,
  CLIENT_MENU_GROUPS,
  CLIENT_MENU_PRESETS,
  type ProductItem,
  type ProductPlanItem,
  type SavePlanDto,
} from '@/contracts/admin-dto'
import { appMessage } from '@/lib/feedback'
import { extractAvatarChar } from '@/lib/formatters'
import { MEDIA_PLATFORM_VISUALS } from '@/lib/platform-icons'
import {
  notifyAdminError,
  pluginsAdminService,
  productsAdminService,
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
import { Alert, AlertDescription } from '@/components/ui/alert'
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
import { StatusIcon } from '@/components/ui/status-icon'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

function formatPlanCycleLabel(pl: ProductPlanItem): string {
  if (pl.durationUnit === 'day') return `${pl.durationValue} 天`
  if (pl.durationValue === 12) return '年'
  if (pl.durationValue === 3) return '季'
  if (pl.durationValue === 1) return '月'
  return `${pl.durationValue} 个月`
}

function resolveCycleCode(pl: ProductPlanItem): string {
  if (pl.durationUnit === 'day') return 'trial_day'
  if (pl.durationValue >= 12) return 'year'
  if (pl.durationValue === 3) return 'quarter'
  return 'month'
}

function resolveGateTags(pl: ProductPlanItem): string[] {
  const out: string[] = []
  if (pl.allowWebPublish) out.push('web')
  if (pl.allowDesktopPublish) out.push('desktop')
  if (pl.allowCustomModel) out.push('custom_model')
  if (pl.allowCustomStorage) out.push('custom_storage')
  return out
}

export function ProductsAndPlansHub() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/products/' })

  const canUpdate = useHasAdminPerm('system:product:update')
  const canDelete = useHasAdminPerm('system:product:delete')

  const activeTab = search.tab || 'plans'

  const [products, setProducts] = useState<ProductItem[]>([])
  const [plans, setPlans] = useState<ProductPlanItem[]>([])
  const [plugins, setPlugins] = useState<AdminPluginItem[]>([])

  // 720px 4-Tab 套餐编排抽屉
  const [planSheetOpen, setPlanSheetOpen] = useState(false)
  const [editingPlan, setEditingPlan] = useState<ProductPlanItem | null>(null)
  const [planDrawerTab, setPlanDrawerTab] = useState('quota')
  const [saving, setSaving] = useState(false)

  // Plan Form Drafts
  const [plProductId, setPlProductId] = useState<number>(1)
  const [plCode, setPlCode] = useState('')
  const [plName, setPlName] = useState('')
  const [plPriceYuan, setPlPriceYuan] = useState<number>(399)
  const [plDurationUnit, setPlDurationUnit] = useState<'day' | 'month'>('month')
  const [plDurationValue, setPlDurationValue] = useState<number>(1)
  const [plWebsiteLimit, setPlWebsiteLimit] = useState<number>(5)
  const [plDailyUnlimited, setPlDailyUnlimited] = useState(false)
  const [plDailyQuota, setPlDailyQuota] = useState<number>(40)
  const [plCredits, setPlCredits] = useState<number>(5000)
  const [plStorageMb, setPlStorageMb] = useState<number>(5120)
  const [plAllowWeb, setPlAllowWeb] = useState(true)
  const [plAllowDesk, setPlAllowDesk] = useState(true)
  const [plAllowModel, setPlAllowModel] = useState(false)
  const [plAllowStorage, setPlAllowStorage] = useState(false)
  const [plMenuKeys, setPlMenuKeys] = useState<string[]>([
    ...ALL_CLIENT_MENU_KEYS,
  ])
  const [plPluginCodes, setPlPluginCodes] = useState<string[]>([])
  const [plPlatformLimits, setPlPlatformLimits] = useState<
    Record<string, number>
  >(buildDefaultPlatformLimits())
  const [plDesc, setPlDesc] = useState('')
  const [plSort, setPlSort] = useState(20)
  const [plEnabled, setPlEnabled] = useState(true)

  // 560px 产品线编辑弹窗
  const [prodDialogOpen, setProdDialogOpen] = useState(false)
  const [editingProd, setEditingProd] = useState<ProductItem | null>(null)
  const [prCode, setPrCode] = useState('')
  const [prName, setPrName] = useState('')
  const [prGroup, setPrGroup] = useState('核心 SaaS 产品线')
  const [prDesc, setPrDesc] = useState('')
  const [prSort, setPrSort] = useState(10)
  const [prEnabled, setPrEnabled] = useState(true)

  const loadAll = useCallback(async () => {
    try {
      const [prodRes, planRes, plgRes] = await Promise.all([
        productsAdminService.listProducts(),
        productsAdminService.listPlans(),
        pluginsAdminService.list(),
      ])
      setProducts(prodRes)
      setPlans(planRes)
      setPlugins(plgRes)
    } catch (err) {
      notifyAdminError(err, '加载产品与套餐数据失败')
    }
  }, [])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  const openCreatePlan = useCallback(
    (seedFrom?: ProductPlanItem) => {
      setEditingPlan(null)
      setPlanDrawerTab('quota')
      if (seedFrom) {
        setPlProductId(seedFrom.productId || products[0]?.id || 1)
        setPlCode(`${seedFrom.code}_copy`)
        setPlName(`${seedFrom.name}（副本）`)
        setPlPriceYuan(Math.round(seedFrom.priceInCents / 100))
        setPlDurationUnit(seedFrom.durationUnit)
        setPlDurationValue(seedFrom.durationValue)
        setPlWebsiteLimit(seedFrom.includedWebsiteLimit)
        setPlDailyUnlimited(seedFrom.dailyPublishQuota === null)
        setPlDailyQuota(seedFrom.dailyPublishQuota ?? 40)
        setPlCredits(seedFrom.includedCredits)
        setPlStorageMb(seedFrom.storageQuotaMb)
        setPlAllowWeb(seedFrom.allowWebPublish)
        setPlAllowDesk(seedFrom.allowDesktopPublish)
        setPlAllowModel(seedFrom.allowCustomModel)
        setPlAllowStorage(seedFrom.allowCustomStorage)
        setPlMenuKeys([...seedFrom.clientMenuKeys])
        setPlPluginCodes([...seedFrom.includedPluginCodes])
        setPlPlatformLimits({ ...seedFrom.defaultMediaPlatformLimits })
        setPlDesc(seedFrom.description)
        setPlSort(seedFrom.sort + 5)
        setPlEnabled(true)
      } else {
        setPlProductId(search.productId || products[0]?.id || 1)
        setPlCode('')
        setPlName('')
        setPlPriceYuan(399)
        setPlDurationUnit('month')
        setPlDurationValue(1)
        setPlWebsiteLimit(5)
        setPlDailyUnlimited(false)
        setPlDailyQuota(40)
        setPlCredits(5000)
        setPlStorageMb(5120)
        setPlAllowWeb(true)
        setPlAllowDesk(true)
        setPlAllowModel(false)
        setPlAllowStorage(false)
        setPlMenuKeys([...ALL_CLIENT_MENU_KEYS])
        setPlPluginCodes([])
        setPlPlatformLimits(buildDefaultPlatformLimits())
        setPlDesc('')
        setPlSort(50)
        setPlEnabled(true)
      }
      setPlanSheetOpen(true)
    },
    [products, search.productId]
  )

  const openEditPlan = useCallback(
    (plan: ProductPlanItem, tab = 'quota') => {
      setEditingPlan(plan)
      setPlanDrawerTab(tab)
      setPlProductId(plan.productId || products[0]?.id || 1)
      setPlCode(plan.code)
      setPlName(plan.name)
      setPlPriceYuan(Math.round(plan.priceInCents / 100))
      setPlDurationUnit(plan.durationUnit)
      setPlDurationValue(plan.durationValue)
      setPlWebsiteLimit(plan.includedWebsiteLimit)
      setPlDailyUnlimited(plan.dailyPublishQuota === null)
      setPlDailyQuota(plan.dailyPublishQuota ?? 40)
      setPlCredits(plan.includedCredits)
      setPlStorageMb(plan.storageQuotaMb)
      setPlAllowWeb(plan.allowWebPublish)
      setPlAllowDesk(plan.allowDesktopPublish)
      setPlAllowModel(plan.allowCustomModel)
      setPlAllowStorage(plan.allowCustomStorage)
      setPlMenuKeys([...plan.clientMenuKeys])
      setPlPluginCodes([...plan.includedPluginCodes])
      setPlPlatformLimits({ ...plan.defaultMediaPlatformLimits })
      setPlDesc(plan.description)
      setPlSort(plan.sort)
      setPlEnabled(plan.enabled)
      setPlanSheetOpen(true)
    },
    [products]
  )

  const buildDtoFromPlan = (
    plan: ProductPlanItem,
    nextEnabled: boolean
  ): SavePlanDto => ({
    productId: plan.productId || 1,
    code: plan.code,
    name: plan.name,
    priceInCents: plan.priceInCents,
    durationUnit: plan.durationUnit,
    durationValue: plan.durationValue,
    includedWebsiteLimit: plan.includedWebsiteLimit,
    dailyPublishQuota: plan.dailyPublishQuota,
    allowWebPublish: plan.allowWebPublish,
    allowDesktopPublish: plan.allowDesktopPublish,
    allowCustomModel: plan.allowCustomModel,
    allowCustomStorage: plan.allowCustomStorage,
    includedCredits: plan.includedCredits,
    storageQuotaMb: plan.storageQuotaMb,
    clientMenuKeys: plan.clientMenuKeys,
    includedPluginCodes: plan.includedPluginCodes,
    defaultMediaPlatformLimits: plan.defaultMediaPlatformLimits,
    description: plan.description,
    sort: plan.sort,
    enabled: nextEnabled ? 1 : 0,
  })

  const handleTogglePlan = useCallback(
    async (plan: ProductPlanItem) => {
      try {
        await productsAdminService.updatePlan(
          plan.id,
          buildDtoFromPlan(plan, !plan.enabled)
        )
        appMessage.success(
          `套餐「${plan.name}」已${plan.enabled ? '下架停售' : '重新上架'}`
        )
        await loadAll()
      } catch (err) {
        notifyAdminError(err, '切换套餐上下架状态失败')
      }
    },
    [loadAll]
  )

  const handleSavePlan = async () => {
    if (!plCode.trim() || !plName.trim()) {
      appMessage.warning('请填写套餐唯一编码与显示名称')
      return
    }
    const dto: SavePlanDto = {
      productId: plProductId,
      code: plCode.trim(),
      name: plName.trim(),
      priceInCents: Math.round(plPriceYuan * 100),
      durationUnit: plDurationUnit,
      durationValue: plDurationValue,
      includedWebsiteLimit: plWebsiteLimit,
      dailyPublishQuota: plDailyUnlimited ? null : plDailyQuota,
      allowWebPublish: plAllowWeb,
      allowDesktopPublish: plAllowDesk,
      allowCustomModel: plAllowModel,
      allowCustomStorage: plAllowStorage,
      includedCredits: plCredits,
      storageQuotaMb: plStorageMb,
      clientMenuKeys: plMenuKeys,
      includedPluginCodes: plPluginCodes,
      defaultMediaPlatformLimits: plPlatformLimits,
      description: plDesc,
      sort: plSort,
      enabled: plEnabled ? 1 : 0,
    }

    setSaving(true)
    try {
      if (editingPlan) {
        await productsAdminService.updatePlan(editingPlan.id, dto)
        appMessage.success(`会员套餐「${plName}」配置已更新并同步生效`)
      } else {
        await productsAdminService.createPlan(dto)
        appMessage.success(`新会员套餐「${plName}」已创建`)
      }
      setPlanSheetOpen(false)
      await loadAll()
    } catch (err) {
      notifyAdminError(err, '保存会员套餐失败')
    } finally {
      setSaving(false)
    }
  }

  const openProdModal = useCallback((prod?: ProductItem) => {
    if (prod) {
      setEditingProd(prod)
      setPrCode(prod.code)
      setPrName(prod.name)
      setPrGroup(prod.groupName)
      setPrDesc(prod.description)
      setPrSort(prod.sort)
      setPrEnabled(prod.enabled)
    } else {
      setEditingProd(null)
      setPrCode('')
      setPrName('')
      setPrGroup('核心 SaaS 产品线')
      setPrDesc('')
      setPrSort(40)
      setPrEnabled(true)
    }
    setProdDialogOpen(true)
  }, [])

  const handleSaveProd = async () => {
    setSaving(true)
    try {
      if (editingProd) {
        await productsAdminService.updateProduct(editingProd.id, {
          code: prCode,
          name: prName,
          groupName: prGroup,
          description: prDesc,
          sort: prSort,
          enabled: prEnabled ? 1 : 0,
        })
        appMessage.success('产品线信息已更新')
      } else {
        await productsAdminService.createProduct({
          code: prCode,
          name: prName,
          groupName: prGroup,
          description: prDesc,
          sort: prSort,
          enabled: prEnabled ? 1 : 0,
        })
        appMessage.success('新产品线已创建')
      }
      setProdDialogOpen(false)
      await loadAll()
    } catch (err) {
      notifyAdminError(err, '保存产品线失败')
    } finally {
      setSaving(false)
    }
  }

  /* ==================== Tab 1: 会员套餐配置 7 列单行化 ==================== */
  const planColumns = useMemo<ColumnDef<DataTableFeatures, ProductPlanItem>[]>(
    () => [
      {
        id: 'planEntity',
        accessorFn: (r) => `${r.name} ${r.code} ${r.productName || ''}`,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='套餐名称 / 编码' />
        ),
        cell: ({ row }) => {
          const pl = row.original
          return (
            <div className='flex max-w-[270px] min-w-[210px] items-center gap-2.5'>
              <span className='grid size-8 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
                {extractAvatarChar(pl.name, '套')}
              </span>
              <div className='flex min-w-0 flex-col gap-0.5'>
                <div className='flex items-center gap-1.5'>
                  <button
                    type='button'
                    onClick={() => openEditPlan(pl)}
                    className='truncate text-start text-[14px] leading-5 font-medium text-foreground underline-offset-3 hover:text-primary hover:underline'
                  >
                    {pl.name}
                  </button>
                  {pl.isDefaultTrial && (
                    <span className='shrink-0 rounded-[4px] bg-[var(--warning-bg)] px-1.5 py-0.5 text-[11px] leading-none text-[var(--warning-fg)]'>
                      默认试用
                    </span>
                  )}
                </div>
                <div className='truncate font-mono text-xs text-[var(--foreground-muted)]'>
                  {pl.code} · {pl.productName || '未分组'}
                </div>
              </div>
            </div>
          )
        },
        enableHiding: false,
      },
      {
        accessorKey: 'priceInCents',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='销售定价' align='right' />
        ),
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const pl = row.original
          if (pl.priceInCents === 0) {
            return (
              <span className='text-[13px] whitespace-nowrap text-[var(--foreground-secondary)]'>
                免费试用 ({pl.durationValue}天)
              </span>
            )
          }
          return (
            <span className='font-mono text-[13px] font-medium whitespace-nowrap text-foreground tabular-nums'>
              ¥{(pl.priceInCents / 100).toLocaleString()} /{' '}
              {formatPlanCycleLabel(pl)}
            </span>
          )
        },
      },
      {
        id: 'coreQuotas',
        accessorFn: (r) => r.includedCredits,
        header: () => <span className='ps-5'>核心配额</span>,
        meta: { className: 'ps-5!' },
        cell: ({ row }) => {
          const pl = row.original
          return (
            <HoverCard openDelay={120}>
              <HoverCardTrigger asChild>
                <span className='cursor-default border-b border-dashed border-[var(--foreground-muted)]/40 font-mono text-[13px] whitespace-nowrap text-[var(--foreground-secondary)] tabular-nums'>
                  {pl.includedCredits.toLocaleString()} 点 ·{' '}
                  {pl.includedWebsiteLimit} 站
                </span>
              </HoverCardTrigger>
              <HoverCardContent align='start' className='w-64 p-3 text-xs'>
                <div className='mb-1.5 border-b border-[var(--row-border)] pb-1.5 font-medium text-[var(--foreground-strong)]'>
                  配额与能力门禁摘要
                </div>
                <div className='space-y-1.5'>
                  <div className='flex justify-between'>
                    <span className='text-[var(--foreground-tertiary)]'>
                      对象存储空间
                    </span>
                    <span className='font-mono tabular-nums'>
                      {(pl.storageQuotaMb / 1024).toFixed(1)} GB
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-[var(--foreground-tertiary)]'>
                      单日发文上限
                    </span>
                    <span className='font-mono tabular-nums'>
                      {pl.dailyPublishQuota === null
                        ? '不限篇数'
                        : `${pl.dailyPublishQuota} 篇/日`}
                    </span>
                  </div>
                  <div className='flex flex-wrap gap-1 pt-1'>
                    {pl.allowWebPublish && (
                      <Badge variant='primary'>网页直推</Badge>
                    )}
                    {pl.allowDesktopPublish && (
                      <Badge variant='info'>桌面执行器</Badge>
                    )}
                    {pl.allowCustomModel && (
                      <Badge variant='success'>自有模型</Badge>
                    )}
                    {pl.allowCustomStorage && (
                      <Badge variant='neutral'>私有存储</Badge>
                    )}
                  </div>
                </div>
              </HoverCardContent>
            </HoverCard>
          )
        },
      },
      {
        id: 'menuCount',
        accessorFn: (r) => r.clientMenuCount,
        header: () => <span>授权菜单</span>,
        cell: ({ row }) => {
          const pl = row.original
          return (
            <HoverCard openDelay={120}>
              <HoverCardTrigger asChild>
                <button
                  type='button'
                  onClick={() => openEditPlan(pl, 'menus')}
                  className='border-b border-dashed border-[var(--foreground-muted)]/45 text-[13px] whitespace-nowrap text-[var(--foreground-secondary)] hover:border-primary hover:text-primary'
                >
                  <span className='font-mono tabular-nums'>
                    {pl.clientMenuCount}
                  </span>{' '}
                  项权限
                </button>
              </HoverCardTrigger>
              <HoverCardContent className='w-60 p-3 text-xs'>
                <div className='font-medium text-[var(--foreground-strong)]'>
                  客户端菜单授权 ({pl.clientMenuCount}/{pl.clientMenuTotal})
                </div>
                <div className='mt-1.5 text-[var(--foreground-tertiary)]'>
                  随套餐免解锁内置插件：{pl.includedPluginCodes.length} 款
                </div>
              </HoverCardContent>
            </HoverCard>
          )
        },
      },
      {
        accessorKey: 'clientCount',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='在用客户' align='right' />
        ),
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <span className='font-mono text-[13px] whitespace-nowrap tabular-nums'>
            {row.original.clientCount} 家
          </span>
        ),
      },
      {
        id: 'statusFilter',
        accessorFn: (r) => (r.enabled ? 'enabled' : 'disabled'),
        header: () => <span className='ps-5'>状态</span>,
        meta: { className: 'ps-5!' },
        cell: ({ row }) => (
          <span className='whitespace-nowrap'>
            <StatusBadge
              tone={row.original.enabled ? 'success' : 'neutral'}
              label={row.original.enabled ? '在售中' : '已下架'}
            />
          </span>
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      /* L2 默认隐藏辅助筛选列 */
      {
        id: 'productLine',
        accessorFn: (r) => String(r.productId || ''),
        header: () => <span>所属产品线</span>,
        cell: ({ row }) => (
          <span className='text-xs whitespace-nowrap'>
            {row.original.productName || '—'}
          </span>
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        id: 'billingCycle',
        accessorFn: (r) => resolveCycleCode(r),
        header: () => <span>计费周期</span>,
        cell: ({ row }) => (
          <span className='text-xs whitespace-nowrap'>
            {formatPlanCycleLabel(row.original)}
          </span>
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        id: 'gateFeatures',
        accessorFn: (r) => resolveGateTags(r).join(','),
        header: () => <span>门禁特性</span>,
        cell: ({ row }) => (
          <span className='text-xs whitespace-nowrap'>
            {resolveGateTags(row.original).length} 项特性
          </span>
        ),
        filterFn: (row, _id, value) => {
          if (!Array.isArray(value) || value.length === 0) return true
          const tags = resolveGateTags(row.original)
          return value.some((v) => tags.includes(String(v)))
        },
      },
      {
        id: 'actions',
        header: () => <div className='text-end'>操作</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const pl = row.original
          const deleteBlocked = pl.isDefaultTrial || pl.clientCount > 0
          return (
            <div className='flex items-center justify-end gap-0.5 whitespace-nowrap'>
              <Button
                variant='ghost'
                size='xs'
                className='h-7 px-2 font-normal text-[var(--foreground-secondary)] hover:bg-primary/8 hover:text-primary'
                onClick={() => openEditPlan(pl)}
              >
                编辑
              </Button>
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant='ghost'
                    size='icon-xs'
                    aria-label='更多套餐操作'
                  >
                    <MoreHorizontal className='size-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-44'>
                  <DropdownMenuItem onClick={() => openEditPlan(pl)}>
                    <Edit3 className='size-3.5' />
                    编排完整套餐权益
                  </DropdownMenuItem>
                  {canUpdate && (
                    <DropdownMenuItem onClick={() => openCreatePlan(pl)}>
                      <CopyPlus className='size-3.5' />
                      复制新建套餐
                    </DropdownMenuItem>
                  )}
                  {canUpdate && !pl.isDefaultTrial && (
                    <DropdownMenuItem onClick={() => void handleTogglePlan(pl)}>
                      {pl.enabled ? (
                        <>
                          <Ban className='size-3.5' />
                          下架停售套餐
                        </>
                      ) : (
                        <>
                          <RotateCcw className='size-3.5' />
                          重新上架销售
                        </>
                      )}
                    </DropdownMenuItem>
                  )}
                  {canDelete && (
                    <>
                      <DropdownMenuSeparator />
                      {deleteBlocked ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span tabIndex={0} className='block'>
                              <DropdownMenuItem variant='destructive' disabled>
                                <Trash2 className='size-3.5' />
                                删除套餐
                              </DropdownMenuItem>
                            </span>
                          </TooltipTrigger>
                          <TooltipContent side='left' className='max-w-[230px]'>
                            {pl.isDefaultTrial
                              ? '系统默认体验套餐用于新客开户兜底，不可下架或删除。'
                              : `当前仍有 ${pl.clientCount} 家在用客户关联此套餐，无法删除。`}
                          </TooltipContent>
                        </Tooltip>
                      ) : (
                        <DropdownMenuItem
                          variant='destructive'
                          onClick={async () => {
                            await productsAdminService.deletePlan(pl.id)
                            appMessage.success(`已删除套餐「${pl.name}」`)
                            await loadAll()
                          }}
                        >
                          <Trash2 className='size-3.5' />
                          删除套餐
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
    [canDelete, canUpdate, handleTogglePlan, loadAll, openCreatePlan, openEditPlan]
  )

  const planTable = useTable({
    features: dataTableFeatures,
    data: plans,
    columns: planColumns,
    initialState: {
      pagination: { pageIndex: 0, pageSize: 10 },
      columnVisibility: {
        productLine: false,
        billingCycle: false,
        gateFeatures: false,
      },
    },
  })

  useEffect(() => {
    const col = planTable.getColumn('productLine')
    if (!col) return
    col.setFilterValue(search.productId ? [String(search.productId)] : undefined)
  }, [planTable, search.productId])

  /* ==================== Tab 2: 商业产品线 7 列单行化 ==================== */
  const prodColumns = useMemo<ColumnDef<DataTableFeatures, ProductItem>[]>(
    () => [
      {
        id: 'prodEntity',
        accessorFn: (r) => `${r.name} ${r.code} ${r.groupName}`,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='产品线名称 / 编码' />
        ),
        cell: ({ row }) => {
          const prod = row.original
          return (
            <div className='flex max-w-[270px] min-w-[210px] items-center gap-2.5'>
              <span className='grid size-8 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
                {extractAvatarChar(prod.name, '产')}
              </span>
              <div className='flex min-w-0 flex-col gap-0.5'>
                <button
                  type='button'
                  onClick={() => openProdModal(prod)}
                  className='truncate text-start text-[14px] leading-5 font-medium text-foreground underline-offset-3 hover:text-primary hover:underline'
                >
                  {prod.name}
                </button>
                <div className='truncate font-mono text-xs text-[var(--foreground-muted)]'>
                  {prod.code} · 排序 {prod.sort}
                </div>
              </div>
            </div>
          )
        },
        enableHiding: false,
      },
      {
        accessorKey: 'groupName',
        header: () => <span>业务分组</span>,
        cell: ({ row }) => (
          <Badge variant='neutral' className='whitespace-nowrap'>
            {row.original.groupName}
          </Badge>
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        accessorKey: 'description',
        header: () => <span>产品定位说明</span>,
        cell: ({ row }) => (
          <span className='block max-w-[250px] truncate text-xs text-[var(--foreground-secondary)]'>
            {row.original.description || '—'}
          </span>
        ),
      },
      {
        accessorKey: 'planCount',
        header: () => <div className='text-end'>下属套餐</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const prod = row.original
          return (
            <button
              type='button'
              onClick={() =>
                void navigate({
                  to: '/products',
                  search: { tab: 'plans', productId: prod.id },
                })
              }
              className='border-b border-dashed border-primary/45 font-mono text-[13px] whitespace-nowrap text-primary tabular-nums hover:border-primary'
            >
              {prod.planCount} 个套餐
            </button>
          )
        },
      },
      {
        accessorKey: 'clientCount',
        header: () => <div className='text-end'>在用客户</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <span className='font-mono text-[13px] whitespace-nowrap tabular-nums'>
            {row.original.clientCount} 家
          </span>
        ),
      },
      {
        id: 'prodStatus',
        accessorFn: (r) => (r.enabled ? 'enabled' : 'disabled'),
        header: () => <span className='ps-5'>状态</span>,
        meta: { className: 'ps-5!' },
        cell: ({ row }) => (
          <span className='whitespace-nowrap'>
            <StatusBadge
              tone={row.original.enabled ? 'success' : 'neutral'}
              label={row.original.enabled ? '启用中' : '已归档'}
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
          const prod = row.original
          return (
            <div className='flex items-center justify-end gap-0.5 whitespace-nowrap'>
              <Button
                variant='ghost'
                size='xs'
                className='h-7 px-2 font-normal text-[var(--foreground-secondary)] hover:bg-primary/8 hover:text-primary'
                onClick={() => openProdModal(prod)}
              >
                编辑
              </Button>
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant='ghost'
                    size='icon-xs'
                    aria-label='更多产品线操作'
                  >
                    <MoreHorizontal className='size-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-44'>
                  <DropdownMenuItem
                    onClick={() =>
                      void navigate({
                        to: '/products',
                        search: { tab: 'plans', productId: prod.id },
                      })
                    }
                  >
                    查看下属套餐 ({prod.planCount})
                  </DropdownMenuItem>
                  {canDelete && (
                    <>
                      <DropdownMenuSeparator />
                      {prod.planCount > 0 ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span tabIndex={0} className='block'>
                              <DropdownMenuItem variant='destructive' disabled>
                                <Trash2 className='size-3.5' />
                                删除产品线
                              </DropdownMenuItem>
                            </span>
                          </TooltipTrigger>
                          <TooltipContent side='left'>
                            该产品线下挂载 {prod.planCount} 个套餐，请先清理下属套餐。
                          </TooltipContent>
                        </Tooltip>
                      ) : (
                        <DropdownMenuItem
                          variant='destructive'
                          onClick={async () => {
                            await productsAdminService.deleteProduct(prod.id)
                            appMessage.success(`已删除产品线「${prod.name}」`)
                            await loadAll()
                          }}
                        >
                          <Trash2 className='size-3.5' />
                          删除产品线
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
    [canDelete, loadAll, navigate, openProdModal]
  )

  const prodTable = useTable({
    features: dataTableFeatures,
    data: products,
    columns: prodColumns,
    initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
  })

  return (
    <>
      <TopBar
        section='商业化与 AI 底座'
        title='产品与套餐体系'
        onRefresh={() => void loadAll()}
      />

      <Main>
        <Tabs
          value={activeTab}
          onValueChange={(v) =>
            void navigate({
              to: '/products',
              search: {
                tab: v as 'plans' | 'products',
                productId: v === 'plans' ? search.productId : undefined,
              },
              replace: true,
            })
          }
          className='gap-3.5'
        >
          <div className='border-b border-[var(--row-border)] pb-0.5'>
            <TabsList variant='underline' className='w-auto border-b-0'>
              <TabsTrigger value='plans'>会员套餐配置</TabsTrigger>
              <TabsTrigger value='products'>商业产品线</TabsTrigger>
            </TabsList>
          </div>

          {/* Tab 1: 会员套餐配置 */}
          <TabsContent value='plans' className='space-y-3.5'>
            <DataTableFilterCard
              table={planTable}
              searchKey='planEntity'
              searchPlaceholder='搜索套餐名称、编码或产品线...'
              hasExtraFilter={Boolean(search.productId)}
              onResetExtra={() =>
                void navigate({
                  to: '/products',
                  search: { tab: 'plans' },
                  replace: true,
                })
              }
              extraLeft={
                <>
                  <DataTableFacetedFilter
                    column={planTable.getColumn('productLine')}
                    title='所属产品线'
                    options={products.map((p) => ({
                      label: p.name,
                      value: String(p.id),
                    }))}
                  />
                  <DataTableFacetedFilter
                    column={planTable.getColumn('billingCycle')}
                    title='计费周期'
                    options={[
                      { label: '体验天卡', value: 'trial_day' },
                      { label: '月度订阅', value: 'month' },
                      { label: '季度订阅', value: 'quarter' },
                      { label: '年度订阅', value: 'year' },
                    ]}
                  />
                  <DataTableFacetedFilter
                    column={planTable.getColumn('gateFeatures')}
                    title='门禁特性'
                    options={[
                      { label: '网页端直推', value: 'web' },
                      { label: '桌面执行器', value: 'desktop' },
                      { label: '自有模型密钥', value: 'custom_model' },
                      { label: '私有对象存储', value: 'custom_storage' },
                    ]}
                  />
                </>
              }
              statusTabs={{
                columnId: 'statusFilter',
                allValue: 'all',
                options: [
                  { value: 'all', label: '全部', count: plans.length },
                  {
                    value: 'enabled',
                    label: '在售中',
                    count: plans.filter((p) => p.enabled).length,
                    dotColor: 'var(--success)',
                  },
                  {
                    value: 'disabled',
                    label: '已下架',
                    count: plans.filter((p) => !p.enabled).length,
                    dotColor: 'var(--g-400)',
                  },
                ],
              }}
            />

            <DataTablePanel
              table={planTable}
              entityLabel='套会员套餐'
              onRefresh={() => void loadAll()}
              columnLabels={{
                priceInCents: '销售定价',
                coreQuotas: '核心配额',
                menuCount: '授权菜单',
                clientCount: '在用客户',
                statusFilter: '状态',
                productLine: '所属产品线',
                billingCycle: '计费周期',
                gateFeatures: '门禁特性',
              }}
              actions={
                canUpdate && (
                  <Button size='sm' onClick={() => openCreatePlan()}>
                    <Plus className='size-3.5' />
                    新建会员套餐
                  </Button>
                )
              }
            />
          </TabsContent>

          {/* Tab 2: 商业产品线 */}
          <TabsContent value='products' className='space-y-3.5'>
            <DataTableFilterCard
              table={prodTable}
              searchKey='prodEntity'
              searchPlaceholder='搜索产品线名称、编码或业务分组...'
              extraLeft={
                <DataTableFacetedFilter
                  column={prodTable.getColumn('groupName')}
                  title='业务分组'
                  options={Array.from(
                    new Set(products.map((p) => p.groupName))
                  ).map((g) => ({ label: g, value: g }))}
                />
              }
              statusTabs={{
                columnId: 'prodStatus',
                allValue: 'all',
                options: [
                  { value: 'all', label: '全部', count: products.length },
                  {
                    value: 'enabled',
                    label: '启用中',
                    count: products.filter((p) => p.enabled).length,
                    dotColor: 'var(--success)',
                  },
                  {
                    value: 'disabled',
                    label: '已归档',
                    count: products.filter((p) => !p.enabled).length,
                    dotColor: 'var(--g-400)',
                  },
                ],
              }}
            />

            <DataTablePanel
              table={prodTable}
              entityLabel='条商业产品线'
              onRefresh={() => void loadAll()}
              columnLabels={{
                groupName: '业务分组',
                description: '产品定位说明',
                planCount: '下属套餐',
                clientCount: '在用客户',
                prodStatus: '状态',
              }}
              actions={
                canUpdate && (
                  <Button size='sm' onClick={() => openProdModal()}>
                    <Plus className='size-3.5' />
                    新建产品线
                  </Button>
                )
              }
            />
          </TabsContent>
        </Tabs>
      </Main>

      {/* 720px 4-Tab 会员套餐全量权益编排抽屉 */}
      <Sheet open={planSheetOpen} onOpenChange={setPlanSheetOpen}>
        <SheetContent size='lg'>
          <SheetHeader>
            <SheetTitle>
              {editingPlan
                ? `编排会员套餐 · ${editingPlan.name}`
                : '新建商业会员套餐'}
            </SheetTitle>
            <SheetDescription>
              统一配置套餐定价、算力配赠、客户端菜单权限矩阵、14 平台账号上限与随套餐免费内置插件。
            </SheetDescription>
          </SheetHeader>

          <Tabs
            value={planDrawerTab}
            onValueChange={setPlanDrawerTab}
            className='flex min-h-0 flex-1 flex-col gap-0'
          >
            <div className='border-b border-[var(--row-border)] px-5 pt-1'>
              <TabsList variant='underline' className='border-b-0'>
                <TabsTrigger value='quota'>1. 定价与核心配额</TabsTrigger>
                <TabsTrigger value='menus'>
                  2. 客户端菜单 ({plMenuKeys.length}/16)
                </TabsTrigger>
                <TabsTrigger value='platforms'>3. 14 平台上限</TabsTrigger>
                <TabsTrigger value='plugins'>
                  4. 内置插件 ({plPluginCodes.length})
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent
              value='quota'
              className='flex-1 space-y-4 overflow-y-auto p-5'
            >
              {editingPlan?.isDefaultTrial && (
                <Alert variant='warning' className='py-2.5'>
                  <StatusIcon tone='warning' size={16} />
                  <AlertDescription className='mt-0 flex items-center gap-1.5 text-xs'>
                    <ShieldAlert className='size-3.5 shrink-0' />
                    <span>
                      当前套餐为新注册客户默认体验兜底方案，支持调整体验天数与赠送算力，不可下架或删除。
                    </span>
                  </AlertDescription>
                </Alert>
              )}

              <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2'>
                <div className='space-y-1.5'>
                  <Label>所属产品线</Label>
                  <Select
                    value={String(plProductId)}
                    onValueChange={(v) => setPlProductId(Number(v))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {products.map((p) => (
                        <SelectItem key={p.id} value={String(p.id)}>
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className='space-y-1.5'>
                  <Label>套餐唯一编码</Label>
                  <Input
                    value={plCode}
                    disabled={Boolean(editingPlan)}
                    onChange={(e) => setPlCode(e.target.value)}
                    placeholder='例如：enterprise_half_year'
                    className='font-mono'
                  />
                </div>

                <div className='space-y-1.5'>
                  <Label>套餐商业名称</Label>
                  <Input
                    value={plName}
                    onChange={(e) => setPlName(e.target.value)}
                    placeholder='例如：企业尊享半年卡'
                  />
                </div>

                <div className='space-y-1.5'>
                  <Label>销售价格（人民币元）</Label>
                  <div>
                    <NumberStepper
                      value={plPriceYuan}
                      onChange={setPlPriceYuan}
                      min={0}
                      max={999999}
                      step={100}
                      inputWidthClassName='w-24'
                    />
                  </div>
                </div>

                <div className='space-y-1.5'>
                  <Label>有效期时长与单位</Label>
                  <div className='flex items-center gap-2'>
                    <NumberStepper
                      value={plDurationValue}
                      onChange={setPlDurationValue}
                      min={1}
                      max={120}
                    />
                    <Select
                      value={plDurationUnit}
                      onValueChange={(v) =>
                        setPlDurationUnit(v as 'day' | 'month')
                      }
                    >
                      <SelectTrigger className='w-24'>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value='month'>个月</SelectItem>
                        <SelectItem value='day'>天</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className='space-y-1.5'>
                  <Label>开通/续费配赠算力点数</Label>
                  <div>
                    <NumberStepper
                      value={plCredits}
                      onChange={setPlCredits}
                      min={0}
                      max={10000000}
                      step={1000}
                      inputWidthClassName='w-24'
                    />
                  </div>
                </div>

                <div className='space-y-1.5'>
                  <Label>可绑定企业网站上限</Label>
                  <div>
                    <NumberStepper
                      value={plWebsiteLimit}
                      onChange={setPlWebsiteLimit}
                      min={0}
                      max={500}
                    />
                  </div>
                </div>

                <div className='space-y-1.5'>
                  <div className='flex items-center justify-between'>
                    <Label>每日发布文章总上限</Label>
                    <label className='flex items-center gap-1.5 text-xs'>
                      <Switch
                        checked={plDailyUnlimited}
                        onCheckedChange={setPlDailyUnlimited}
                      />
                      <span>不限额度</span>
                    </label>
                  </div>
                  <div>
                    <NumberStepper
                      value={plDailyQuota}
                      onChange={setPlDailyQuota}
                      min={0}
                      max={10000}
                      step={10}
                      disabled={plDailyUnlimited}
                    />
                  </div>
                </div>

                <div className='space-y-1.5'>
                  <Label>平台素材存储空间配额 (MB)</Label>
                  <div>
                    <NumberStepper
                      value={plStorageMb}
                      onChange={setPlStorageMb}
                      min={128}
                      max={1024000}
                      step={1024}
                      inputWidthClassName='w-24'
                    />
                  </div>
                </div>

                <div className='space-y-1.5'>
                  <Label>列表排序权重</Label>
                  <div>
                    <NumberStepper
                      value={plSort}
                      onChange={setPlSort}
                      min={1}
                      max={999}
                    />
                  </div>
                </div>
              </div>

              <div className='grid grid-cols-1 gap-2.5 rounded-[10px] border border-[var(--surface-border)] bg-[var(--surface-muted)] p-3.5 sm:grid-cols-2'>
                {[
                  {
                    label: '允许网页端云端直推发布',
                    val: plAllowWeb,
                    set: setPlAllowWeb,
                  },
                  {
                    label: '允许桌面客户端授权执行',
                    val: plAllowDesk,
                    set: setPlAllowDesk,
                  },
                  {
                    label: '开放客户接入自有大模型密钥',
                    val: plAllowModel,
                    set: setPlAllowModel,
                  },
                  {
                    label: '开放客户接入私有对象存储',
                    val: plAllowStorage,
                    set: setPlAllowStorage,
                  },
                ].map((sw) => (
                  <div
                    key={sw.label}
                    className='flex items-center justify-between rounded-[6px] bg-[var(--surface)] px-3 py-2 text-xs'
                  >
                    <span className='font-medium text-foreground'>
                      {sw.label}
                    </span>
                    <Switch checked={sw.val} onCheckedChange={sw.set} />
                  </div>
                ))}
              </div>

              <div className='space-y-1.5'>
                <Label>套餐权益说明</Label>
                <Textarea
                  rows={2}
                  value={plDesc}
                  onChange={(e) => setPlDesc(e.target.value)}
                />
              </div>

              <div className='flex items-center justify-between rounded-[8px] border border-[var(--row-border)] px-3.5 py-2.5'>
                <span className='text-xs font-medium'>套餐上架销售状态</span>
                <Switch
                  checked={plEnabled}
                  disabled={editingPlan?.isDefaultTrial}
                  onCheckedChange={setPlEnabled}
                />
              </div>
            </TabsContent>

            <TabsContent
              value='menus'
              className='flex-1 space-y-3.5 overflow-y-auto p-5'
            >
              <div className='flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] px-3 py-2'>
                <span className='text-xs text-[var(--foreground-secondary)]'>
                  快捷套用菜单授权方案：
                </span>
                <div className='flex flex-wrap gap-1.5'>
                  {CLIENT_MENU_PRESETS.map((preset) => (
                    <Button
                      key={preset.key}
                      type='button'
                      variant='outline'
                      size='xs'
                      onClick={() => setPlMenuKeys([...preset.menuKeys])}
                    >
                      <CheckSquare className='size-3' />
                      {preset.label} ({preset.menuKeys.length})
                    </Button>
                  ))}
                </div>
              </div>

              <div className='space-y-2.5'>
                {CLIENT_MENU_GROUPS.map((grp) => {
                  const grpKeys = grp.items.map((i) => i.key)
                  const allHit = grpKeys.every((k) => plMenuKeys.includes(k))
                  return (
                    <div
                      key={grp.key}
                      className='rounded-[8px] border border-[var(--surface-border)] p-3'
                    >
                      <div className='mb-2 flex items-center justify-between border-b border-[var(--row-border)] pb-1.5'>
                        <span className='text-[13px] font-medium text-[var(--foreground-strong)]'>
                          {grp.title}
                        </span>
                        <button
                          type='button'
                          onClick={() => {
                            if (allHit) {
                              setPlMenuKeys((prev) =>
                                prev.filter((k) => !grpKeys.includes(k))
                              )
                            } else {
                              setPlMenuKeys((prev) =>
                                Array.from(new Set([...prev, ...grpKeys]))
                              )
                            }
                          }}
                          className='text-xs text-primary hover:underline'
                        >
                          {allHit ? '取消本组' : '全选本组'}
                        </button>
                      </div>
                      <div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
                        {grp.items.map((item) => {
                          const checked = plMenuKeys.includes(item.key)
                          return (
                            <label
                              key={item.key}
                              className='flex cursor-pointer items-center gap-2 rounded-[6px] px-2 py-1 text-xs hover:bg-[var(--surface-hover)]'
                            >
                              <Checkbox
                                checked={checked}
                                onCheckedChange={(v) =>
                                  setPlMenuKeys((prev) =>
                                    v
                                      ? [...prev, item.key]
                                      : prev.filter((k) => k !== item.key)
                                  )
                                }
                              />
                              <span className='font-medium text-foreground'>
                                {item.title}
                              </span>
                            </label>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            </TabsContent>

            <TabsContent
              value='platforms'
              className='flex-1 space-y-3 overflow-y-auto p-5'
            >
              <div className='grid grid-cols-1 gap-2.5 sm:grid-cols-2'>
                {MEDIA_PLATFORM_VISUALS.map((pf) => (
                  <div
                    key={pf.key}
                    className='flex items-center justify-between rounded-[8px] border border-[var(--surface-border)] px-3 py-2.5'
                  >
                    <div className='flex items-center gap-2'>
                      <img
                        src={pf.icon}
                        alt={pf.name}
                        className='size-5 rounded-[4px] object-contain'
                      />
                      <span className='text-[13px] font-medium'>{pf.name}</span>
                    </div>
                    {pf.supported ? (
                      <NumberStepper
                        size='xs'
                        value={plPlatformLimits[pf.key] ?? pf.defaultBindLimit}
                        min={0}
                        max={200}
                        onChange={(next) =>
                          setPlPlatformLimits((prev) => ({
                            ...prev,
                            [pf.key]: next,
                          }))
                        }
                        inputWidthClassName='w-11'
                      />
                    ) : (
                      <Badge variant='neutral'>
                        <Lock className='size-3' />
                        即将支持
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            </TabsContent>

            <TabsContent
              value='plugins'
              className='flex-1 space-y-2.5 overflow-y-auto p-5'
            >
              <div className='text-xs text-[var(--foreground-tertiary)]'>
                勾选后，订阅此套餐的企业客户可在有效期内免解锁费直接使用以下技能插件或智能体：
              </div>
              {plugins.map((plg) => {
                const checked = plPluginCodes.includes(plg.code)
                return (
                  <label
                    key={plg.code}
                    className='flex cursor-pointer items-start gap-2.5 rounded-[8px] border border-[var(--surface-border)] p-3 hover:bg-[var(--surface-hover)]'
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(v) =>
                        setPlPluginCodes((prev) =>
                          v
                            ? [...prev, plg.code]
                            : prev.filter((c) => c !== plg.code)
                        )
                      }
                      className='mt-0.5'
                    />
                    <div className='min-w-0 flex-1'>
                      <div className='flex items-center gap-2'>
                        <span className='text-[13px] font-medium text-foreground'>
                          {plg.name}
                        </span>
                        <Badge variant='neutral'>{plg.categoryName}</Badge>
                      </div>
                      <div className='mt-0.5 text-xs text-[var(--foreground-tertiary)]'>
                        {plg.summary}
                      </div>
                    </div>
                  </label>
                )
              })}
            </TabsContent>
          </Tabs>

          <SheetFooter>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setPlanSheetOpen(false)}
            >
              取消
            </Button>
            {canUpdate && (
              <Button
                size='sm'
                loading={saving}
                onClick={() => void handleSavePlan()}
              >
                保存套餐配置
              </Button>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* 560px 产品线编辑弹窗 */}
      <Dialog open={prodDialogOpen} onOpenChange={setProdDialogOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>
              {editingProd ? '编辑商业产品线' : '新建商业产品线'}
            </DialogTitle>
            <DialogDescription>
              按目标客群或交付形态对多套会员套餐做产品线分组归档。
            </DialogDescription>
          </DialogHeader>
          <div className='space-y-3.5'>
            <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
              <div className='space-y-1.5'>
                <Label>产品线编码</Label>
                <Input
                  value={prCode}
                  onChange={(e) => setPrCode(e.target.value)}
                  placeholder='getfa_industry_pro'
                  className='font-mono'
                />
              </div>
              <div className='space-y-1.5'>
                <Label>业务分组名</Label>
                <Input
                  value={prGroup}
                  onChange={(e) => setPrGroup(e.target.value)}
                />
              </div>
            </div>
            <div className='space-y-1.5'>
              <Label>产品线名称</Label>
              <Input
                value={prName}
                onChange={(e) => setPrName(e.target.value)}
              />
            </div>
            <div className='space-y-1.5'>
              <Label>产品定位描述</Label>
              <Textarea
                rows={2}
                value={prDesc}
                onChange={(e) => setPrDesc(e.target.value)}
              />
            </div>
            <div className='flex items-center justify-between'>
              <div className='flex items-center gap-2'>
                <Label>排序权重</Label>
                <NumberStepper
                  size='sm'
                  value={prSort}
                  onChange={setPrSort}
                  min={1}
                  max={999}
                />
              </div>
              <label className='flex items-center gap-2 text-xs'>
                <span>启用产品线</span>
                <Switch checked={prEnabled} onCheckedChange={setPrEnabled} />
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setProdDialogOpen(false)}
            >
              取消
            </Button>
            <Button
              size='sm'
              loading={saving}
              onClick={() => void handleSaveProd()}
            >
              保存产品线
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
