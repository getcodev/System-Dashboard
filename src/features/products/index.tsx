import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  CheckSquare,
  Edit3,
  Lock,
  Plus,
  Search as SearchIcon,
  ShieldAlert,
  Trash2,
  X,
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
import { MEDIA_PLATFORM_VISUALS } from '@/lib/platform-icons'
import {
  notifyAdminError,
  pluginsAdminService,
  productsAdminService,
  useHasAdminPerm,
} from '@/services/admin'
import { NumberStepper } from '@/components/biz'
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { StatusIcon } from '@/components/ui/status-icon'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

export function ProductsAndPlansHub() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/products/' })

  const canUpdate = useHasAdminPerm('system:product:update')
  const canDelete = useHasAdminPerm('system:product:delete')

  // 修正 3 硬约束：默认激活 ?tab=plans（会员套餐编排），Tab 2 为 products（产品线目录）
  const activeTab = search.tab || 'plans'
  const productFilter = search.productId ? String(search.productId) : 'all'

  const [keyword, setKeyword] = useState('')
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
        productsAdminService.listProducts({
          keyword: activeTab === 'products' ? keyword : undefined,
        }),
        productsAdminService.listPlans({
          productId: search.productId,
          keyword: activeTab === 'plans' ? keyword : undefined,
        }),
        pluginsAdminService.list(),
      ])
      setProducts(prodRes)
      setPlans(planRes)
      setPlugins(plgRes)
    } catch (err) {
      notifyAdminError(err, '加载产品与套餐数据失败')
    }
  }, [activeTab, keyword, search.productId])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  const openCreatePlan = () => {
    setEditingPlan(null)
    setPlanDrawerTab('quota')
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
    setPlanSheetOpen(true)
  }

  const openEditPlan = (plan: ProductPlanItem) => {
    setEditingPlan(plan)
    setPlanDrawerTab('quota')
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
  }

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
        appMessage.success(`会员套餐「${plName}」已更新并实时同步关联客户基线`)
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

  const openProdModal = (prod?: ProductItem) => {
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
  }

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

  return (
    <>
      <TopBar
        section='商业化与 AI 底座'
        title='产品与套餐体系'
        onRefresh={() => void loadAll()}
      />

      <Main>
        {/* 修正 4 硬约束：列表型多 Tab 页将 TabsList 内聚融合于首张检索白卡顶栏 */}
        <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] shadow-[var(--shadow-card)]'>
          <div className='border-b border-[var(--row-border)] px-4 pt-1'>
            <Tabs
              value={activeTab}
              onValueChange={(v) => {
                setKeyword('')
                void navigate({
                  to: '/products',
                  search: {
                    tab: v as 'plans' | 'products',
                    productId:
                      v === 'plans' ? search.productId : undefined,
                  },
                  replace: true,
                })
              }}
            >
              <TabsList variant='underline' className='border-b-0'>
                <TabsTrigger value='plans'>
                  会员套餐编排（16 页菜单树 & 14 平台配额）
                </TabsTrigger>
                <TabsTrigger value='products'>
                  商业化产品线目录
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <div className='flex flex-wrap items-center justify-between gap-2.5 px-4 py-3'>
            <div className='flex flex-wrap items-center gap-2'>
              <div className='relative flex w-[250px] items-center'>
                <SearchIcon className='pointer-events-none absolute start-2.5 size-3.5 text-[var(--foreground-muted)]' />
                <Input
                  size='sm'
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder={
                    activeTab === 'plans'
                      ? '搜索套餐名称、编码、描述...'
                      : '搜索产品线名称、编码、分组...'
                  }
                  className='ps-8 pe-7'
                />
                {keyword && (
                  <button
                    type='button'
                    onClick={() => setKeyword('')}
                    aria-label='清空'
                    className='absolute end-1.5 grid size-5 place-items-center text-[var(--foreground-muted)] hover:text-foreground'
                  >
                    <X className='size-3' />
                  </button>
                )}
              </div>

              {activeTab === 'plans' && (
                <Select
                  value={productFilter}
                  onValueChange={(v) =>
                    void navigate({
                      to: '/products',
                      search: {
                        tab: 'plans',
                        productId: v === 'all' ? undefined : Number(v),
                      },
                      replace: true,
                    })
                  }
                >
                  <SelectTrigger size='sm' className='w-[196px]'>
                    <SelectValue placeholder='按所属产品线筛选' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='all'>全部所属产品线</SelectItem>
                    {products.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            {canUpdate && (
              <div>
                {activeTab === 'plans' ? (
                  <Button size='sm' onClick={openCreatePlan}>
                    <Plus className='size-3.5' />
                    新建会员套餐
                  </Button>
                ) : (
                  <Button size='sm' onClick={() => openProdModal()}>
                    <Plus className='size-3.5' />
                    新建产品线
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* 下卡：数据工作台 */}
        <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] shadow-[var(--shadow-card)]'>
          {activeTab === 'plans' ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>套餐名称与编码</TableHead>
                  <TableHead>所属产品线</TableHead>
                  <TableHead className='text-end'>定价 / 周期</TableHead>
                  <TableHead className='text-end'>赠送算力 / 存储</TableHead>
                  <TableHead className='ps-6'>核心门禁与菜单数</TableHead>
                  <TableHead className='text-end'>在用客户</TableHead>
                  <TableHead className='ps-5'>状态</TableHead>
                  <TableHead className='text-end'>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {plans.map((pl) => {
                  const deleteBlocked =
                    pl.isDefaultTrial || pl.clientCount > 0
                  return (
                    <TableRow key={pl.id}>
                      <TableCell>
                        <div className='flex items-center gap-1.5'>
                          <span className='text-[13px] font-medium text-foreground'>
                            {pl.name}
                          </span>
                          {pl.isDefaultTrial && (
                            <Badge variant='warning'>默认兜底体验版</Badge>
                          )}
                        </div>
                        <div className='font-mono text-xs text-[var(--foreground-muted)]'>
                          {pl.code}
                        </div>
                      </TableCell>
                      <TableCell className='text-xs text-[var(--foreground-secondary)]'>
                        {pl.productName}
                      </TableCell>
                      <TableCell className='text-end font-mono tabular-nums'>
                        <div className='font-medium text-foreground'>
                          ¥{(pl.priceInCents / 100).toLocaleString()}
                        </div>
                        <div className='text-xs text-[var(--foreground-muted)]'>
                          {pl.durationValue}{' '}
                          {pl.durationUnit === 'month' ? '个月' : '天'}
                        </div>
                      </TableCell>
                      <TableCell className='text-end font-mono text-xs tabular-nums'>
                        <div className='font-medium text-primary'>
                          +{pl.includedCredits.toLocaleString()} 点
                        </div>
                        <div className='text-[var(--foreground-tertiary)]'>
                          {(pl.storageQuotaMb / 1024).toFixed(1)} GB · 站限{' '}
                          {pl.includedWebsiteLimit}
                        </div>
                      </TableCell>
                      <TableCell className='ps-6'>
                        <div className='flex flex-wrap items-center gap-1'>
                          <Badge variant='neutral'>
                            菜单 {pl.clientMenuCount}/{pl.clientMenuTotal}
                          </Badge>
                          {pl.allowDesktopPublish && (
                            <Badge variant='primary'>桌面端</Badge>
                          )}
                          {pl.allowCustomModel && (
                            <Badge variant='info'>自有Key</Badge>
                          )}
                          {pl.includedPluginCodes.length > 0 && (
                            <Badge variant='success'>
                              含 {pl.includedPluginCodes.length} 插件
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className='text-end font-mono font-medium tabular-nums'>
                        {pl.clientCount} 家
                      </TableCell>
                      <TableCell className='ps-5'>
                        <StatusBadge
                          tone={pl.enabled ? 'success' : 'neutral'}
                          label={pl.enabled ? '上架中' : '已停用'}
                        />
                      </TableCell>
                      <TableCell className='text-end'>
                        <div className='flex items-center justify-end gap-1'>
                          <Button
                            variant='outline'
                            size='xs'
                            onClick={() => openEditPlan(pl)}
                          >
                            <Edit3 className='size-3.5' />
                            编排权益
                          </Button>
                          {canDelete &&
                            (deleteBlocked ? (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span tabIndex={0} className='inline-flex'>
                                    <Button
                                      variant='ghost'
                                      size='icon-xs'
                                      disabled
                                      aria-label='不可删除'
                                    >
                                      <Trash2 className='size-3.5' />
                                    </Button>
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent className='max-w-[240px]'>
                                  {pl.isDefaultTrial
                                    ? '默认体验套餐 (isDefaultTrial) 承载新客自动开户兜底，禁停禁删。'
                                    : `当前仍有 ${pl.clientCount} 家在用客户绑定此套餐，禁止删除。`}
                                </TooltipContent>
                              </Tooltip>
                            ) : (
                              <Popconfirm
                                variant='destructive'
                                title={`删除套餐「${pl.name}」？`}
                                onConfirm={async () => {
                                  await productsAdminService.deletePlan(pl.id)
                                  appMessage.success('已删除零关联会员套餐')
                                  await loadAll()
                                }}
                              >
                                <Button
                                  variant='ghost'
                                  size='icon-xs'
                                  aria-label='删除套餐'
                                  className='text-[var(--danger-fg)]'
                                >
                                  <Trash2 className='size-3.5' />
                                </Button>
                              </Popconfirm>
                            ))}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>产品线名称与编码</TableHead>
                  <TableHead>业务分组</TableHead>
                  <TableHead>产品定位说明</TableHead>
                  <TableHead className='text-end'>下属套餐数（点击跳转）</TableHead>
                  <TableHead className='text-end'>覆盖客户数</TableHead>
                  <TableHead className='ps-5'>状态</TableHead>
                  <TableHead className='text-end'>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((prod) => (
                  <TableRow key={prod.id}>
                    <TableCell>
                      <div className='text-[13px] font-medium text-foreground'>
                        {prod.name}
                      </div>
                      <div className='font-mono text-xs text-[var(--foreground-muted)]'>
                        {prod.code}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant='neutral'>{prod.groupName}</Badge>
                    </TableCell>
                    <TableCell className='max-w-[280px] truncate text-xs text-[var(--foreground-secondary)]'>
                      {prod.description || '-'}
                    </TableCell>
                    <TableCell className='text-end font-mono tabular-nums'>
                      {/* 修正 3 硬约束：点击套餐数跳回 ?tab=plans&productId={id} 自动回填筛选 */}
                      <button
                        type='button'
                        onClick={() =>
                          void navigate({
                            to: '/products',
                            search: { tab: 'plans', productId: prod.id },
                          })
                        }
                        className='font-medium text-primary underline-offset-2 hover:underline'
                      >
                        {prod.planCount} 个套餐（启用 {prod.enabledPlanCount}）
                      </button>
                    </TableCell>
                    <TableCell className='text-end font-mono tabular-nums'>
                      {prod.clientCount} 家
                    </TableCell>
                    <TableCell className='ps-5'>
                      <StatusBadge
                        tone={prod.enabled ? 'success' : 'neutral'}
                        label={prod.enabled ? '启用' : '预备停用'}
                      />
                    </TableCell>
                    <TableCell className='text-end'>
                      <div className='flex items-center justify-end gap-1'>
                        <Button
                          variant='outline'
                          size='xs'
                          onClick={() => openProdModal(prod)}
                        >
                          <Edit3 className='size-3.5' />
                          编辑
                        </Button>
                        {canDelete &&
                          (prod.planCount > 0 ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span tabIndex={0} className='inline-flex'>
                                  <Button
                                    variant='ghost'
                                    size='icon-xs'
                                    disabled
                                    aria-label='不可删除产品线'
                                  >
                                    <Trash2 className='size-3.5' />
                                  </Button>
                                </span>
                              </TooltipTrigger>
                              <TooltipContent>
                                该产品线下关联 {prod.planCount} 个套餐，请先移除下属套餐。
                              </TooltipContent>
                            </Tooltip>
                          ) : (
                            <Popconfirm
                              variant='destructive'
                              title={`删除产品线「${prod.name}」？`}
                              onConfirm={async () => {
                                await productsAdminService.deleteProduct(prod.id)
                                appMessage.success('零关联产品线已删除')
                                await loadAll()
                              }}
                            >
                              <Button
                                variant='ghost'
                                size='icon-xs'
                                aria-label='删除产品线'
                                className='text-[var(--danger-fg)]'
                              >
                                <Trash2 className='size-3.5' />
                              </Button>
                            </Popconfirm>
                          ))}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </Main>

      {/* 720px 4-Tab 会员套餐全量权益编排抽屉 */}
      <Sheet open={planSheetOpen} onOpenChange={setPlanSheetOpen}>
        <SheetContent size='lg'>
          <SheetHeader>
            <SheetTitle>
              {editingPlan
                ? `编排会员套餐 · ${editingPlan.name}`
                : '新建商业化会员套餐'}
            </SheetTitle>
            <SheetDescription>
              一站式配置套餐定价、算力配赠、16 页客户端工作台菜单裁剪、14 平台账号上限与免费内置插件。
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
                  2. 16 页菜单树 ({plMenuKeys.length}/16)
                </TabsTrigger>
                <TabsTrigger value='platforms'>3. 14 平台默认上限</TabsTrigger>
                <TabsTrigger value='plugins'>
                  4. 内置插件 ({plPluginCodes.length})
                </TabsTrigger>
              </TabsList>
            </div>

            {/* Tab 1: 定价与核心配额 */}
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
                      当前为系统默认体验套餐（isDefaultTrial=true），允许调整体验天数与赠送算力，但严禁下架停用或删除。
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
                  <Label>套餐唯一编码 (code)</Label>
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
                  <Label>销售价格（人民币元，落库自动转分）</Label>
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
                      <span>不限 (null)</span>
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
                  <Label>列表展示排序权重</Label>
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

              {/* 4 项核心能力门禁 */}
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
                    label: '开放客户接入自有大模型 Key',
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
                <span className='text-xs font-medium'>套餐上架启用状态</span>
                <Switch
                  checked={plEnabled}
                  disabled={editingPlan?.isDefaultTrial}
                  onCheckedChange={setPlEnabled}
                />
              </div>
            </TabsContent>

            {/* Tab 2: 16 页客户端工作台菜单授权树 + 3 预设 */}
            <TabsContent
              value='menus'
              className='flex-1 space-y-3.5 overflow-y-auto p-5'
            >
              <div className='flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] px-3 py-2'>
                <span className='text-xs text-[var(--foreground-secondary)]'>
                  一键套用菜单裁剪预设：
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
                              <span className='ms-auto font-mono text-[11px] text-[var(--foreground-muted)]'>
                                {item.key}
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

            {/* Tab 3: 14 平台默认上限 */}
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
                        value={
                          plPlatformLimits[pf.key] ?? pf.defaultBindLimit
                        }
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

            {/* Tab 4: 随套餐内置免费解锁插件 */}
            <TabsContent
              value='plugins'
              className='flex-1 space-y-2.5 overflow-y-auto p-5'
            >
              <div className='text-xs text-[var(--foreground-tertiary)]'>
                勾选后，开通此套餐的终端客户可在有效期内免解锁费直接使用以下技能插件或智能体：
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
                        <Badge variant='neutral'>{plg.itemType}</Badge>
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
              {editingProd ? '编辑商业化产品线' : '新建商业化产品线'}
            </DialogTitle>
            <DialogDescription>
              产品线用于对多套会员套餐按目标客群或渠道形态做分组归档。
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
