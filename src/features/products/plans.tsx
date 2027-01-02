import { useMemo, useState } from 'react'
import { useSearch } from '@tanstack/react-router'
import {
  type ColumnDef,
  type ColumnFiltersState,
  type PaginationState,
  type SortingState,
  useTable,
} from '@tanstack/react-table'
import { Edit3, Plus } from 'lucide-react'
import { appMessage } from '@/lib/feedback'
import { cn } from '@/lib/utils'
import {
  CLIENT_WORKBENCH_MENUS,
  type CommercialPlanItem,
  useMockStore,
} from '@/mocks/mock-db'
import { SELF_MEDIA_PLATFORMS } from '@/mocks/platforms'
import { NumberStepper } from '@/components/biz'
import {
  DataTableColumnHeader,
  type DataTableFeatures,
  dataTableFeatures,
  DataTableFilterCard,
  DataTablePanel,
} from '@/components/data-table'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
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
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export function PlansOrchestration() {
  const rawSearch = useSearch({ strict: false }) as { productId?: string }
  const products = useMockStore((s) => s.products)
  const commercialPlans = useMockStore((s) => s.commercialPlans)
  const plugins = useMockStore((s) => s.plugins)
  const upsertCommercialPlan = useMockStore((s) => s.upsertCommercialPlan)
  const toggleCommercialPlan = useMockStore((s) => s.toggleCommercialPlan)

  const [selectedProductId, setSelectedProductId] = useState<string>(
    rawSearch?.productId || 'all'
  )
  const [sorting, setSorting] = useState<SortingState>([])
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [globalFilter, setGlobalFilter] = useState('')

  const [sheetOpen, setSheetOpen] = useState(false)
  const [sheetTab, setSheetTab] = useState('pricing')
  const [draft, setDraft] = useState<CommercialPlanItem | null>(null)

  const filteredByProduct = useMemo(
    () =>
      selectedProductId === 'all'
        ? commercialPlans
        : commercialPlans.filter((p) => p.productId === selectedProductId),
    [commercialPlans, selectedProductId]
  )

  const openPlanDrawer = (plan?: CommercialPlanItem) => {
    if (plan) {
      setDraft({
        ...plan,
        clientMenus: [...plan.clientMenus],
        includedPlugins: [...plan.includedPlugins],
        platformLimits: { ...plan.platformLimits },
      })
    } else {
      const targetProd =
        products.find((p) => p.id === selectedProductId) || products[0]!
      const defaults: Record<string, number> = {}
      SELF_MEDIA_PLATFORMS.forEach((p) => {
        defaults[p.key] = p.defaultLimit
      })
      setDraft({
        id: `plan_${Date.now()}`,
        productId: targetProd.id,
        productName: targetProd.name,
        code: `plan_${commercialPlans.length + 1}`,
        name: '定制成长版',
        tone: 'info',
        priceRmb: 1980,
        cycleCount: 12,
        cycleUnit: '月',
        isDefaultTrial: false,
        siteLimit: 5,
        dailyPublishQuota: 300,
        includedCredits: 100000,
        storageMb: 5120,
        allowWebPublish: true,
        allowDesktopPublish: true,
        activeCustomers: 0,
        enabled: true,
        clientMenus: CLIENT_WORKBENCH_MENUS.flatMap((g) => [...g.items]),
        includedPlugins: ['hotspot_radar'],
        platformLimits: defaults,
      })
    }
    setSheetTab('pricing')
    setSheetOpen(true)
  }

  const applyPresetMenus = (preset: 'basic' | 'pro' | 'flagship') => {
    if (!draft) return
    const all = CLIENT_WORKBENCH_MENUS.flatMap((g) => [...g.items])
    const menus =
      preset === 'flagship'
        ? all
        : preset === 'pro'
          ? all.filter((m) => m !== 'GEO 引用监测')
          : all.slice(0, 7)
    setDraft({ ...draft, clientMenus: menus })
    appMessage.info(`已一键填充「${preset === 'flagship' ? '旗舰版' : preset === 'pro' ? '专业版' : '基础版'}」菜单授权预设`)
  }

  const columns = useMemo<ColumnDef<DataTableFeatures, CommercialPlanItem>[]>(
    () => [
      {
        accessorKey: 'name',
        header: () => <span>套餐名称 / 编码</span>,
        cell: ({ row }) => {
          const p = row.original
          return (
            <div className='min-w-[180px]'>
              <div className='flex items-center gap-1.5'>
                <span className='font-medium text-[var(--foreground-strong)]'>
                  {p.name}
                </span>
                {p.isDefaultTrial && (
                  <Badge variant='warning'>注册默认试用</Badge>
                )}
              </div>
              <div className='mt-0.5 font-mono text-xs text-[var(--foreground-muted)]'>
                {p.code} · {p.productName}
              </div>
            </div>
          )
        },
      },
      {
        accessorKey: 'priceRmb',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='订阅定价' align='right' />
        ),
        meta: { className: 'text-end font-mono tabular-nums' },
        cell: ({ row }) => {
          const p = row.original
          return (
            <span className='font-mono font-medium text-foreground tabular-nums'>
              ¥{p.priceRmb.toLocaleString('zh-CN')}{' '}
              <small className='text-xs font-normal text-[var(--foreground-tertiary)]'>
                /{p.cycleCount}
                {p.cycleUnit}
              </small>
            </span>
          )
        },
      },
      {
        id: 'quotas',
        header: () => <span>核心配额（站 / 日发 / 赠算力 / 存储）</span>,
        meta: { className: 'ps-6' },
        cell: ({ row }) => {
          const p = row.original
          return (
            <span className='font-mono text-xs text-[var(--foreground-secondary)] tabular-nums'>
              {p.siteLimit}站 · {p.dailyPublishQuota}篇/日 ·{' '}
              {(p.includedCredits / 10000).toFixed(1)}万点 ·{' '}
              {Math.round(p.storageMb / 1024)}GB
            </span>
          )
        },
      },
      {
        id: 'channels',
        header: () => <span>发布执行端权限</span>,
        cell: ({ row }) => {
          const p = row.original
          return (
            <div className='flex items-center gap-1.5'>
              {p.allowWebPublish && <Badge variant='info'>网页 CMS</Badge>}
              {p.allowDesktopPublish ? (
                <Badge variant='primary'>桌面矩阵器</Badge>
              ) : (
                <Badge variant='neutral'>禁桌面端</Badge>
              )}
            </div>
          )
        },
      },
      {
        accessorKey: 'activeCustomers',
        header: () => <span className='block text-end'>在用客户</span>,
        meta: { className: 'text-end font-mono tabular-nums' },
        cell: ({ row }) => (
          <span className='font-mono tabular-nums'>
            {row.original.activeCustomers} 户
          </span>
        ),
      },
      {
        id: 'enabled',
        header: () => <span>状态</span>,
        meta: { className: 'ps-6' },
        cell: ({ row }) => {
          const p = row.original
          return (
            <div className='flex items-center gap-2'>
              <Switch
                checked={p.enabled}
                onCheckedChange={() => {
                  toggleCommercialPlan(p.id)
                  appMessage.success(
                    `套餐「${p.name}」已${p.enabled ? '停用（已同步隐藏客户开通项）' : '启用'}`
                  )
                }}
              />
              <StatusBadge
                tone={p.enabled ? 'success' : 'neutral'}
                label={p.enabled ? '启用' : '停用'}
              />
            </div>
          )
        },
      },
      {
        id: 'actions',
        header: () => <span className='block text-end'>操作</span>,
        meta: {
          className:
            'sticky end-0 z-[1] bg-[var(--surface)] text-end shadow-[-1px_0_0_var(--row-border)]',
          thClassName:
            'sticky end-0 z-[2] bg-[var(--surface-muted)] text-end shadow-[-1px_0_0_var(--surface-border)]',
        },
        cell: ({ row }) => (
          <Button
            type='button'
            variant='outline'
            size='xs'
            onClick={() => openPlanDrawer(row.original)}
          >
            <Edit3 className='size-3' />
            全权益编排
          </Button>
        ),
      },
    ],
    [toggleCommercialPlan]
  )

  const table = useTable({
    features: dataTableFeatures,
    data: filteredByProduct,
    columns,
    state: {
      sorting,
      pagination,
      columnFilters,
      globalFilter,
    },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
  })

  return (
    <>
      <TopBar section='业务与商业化' title='套餐体系编排' />
      <Main>
        <DataTableFilterCard
          table={table}
          searchPlaceholder='搜索套餐名称或编码...'
          extraRight={
            <div className='inline-flex min-h-8 flex-wrap items-center rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-0.5'>
              <button
                type='button'
                aria-pressed={selectedProductId === 'all'}
                onClick={() => setSelectedProductId('all')}
                className={cn(
                  'h-7 rounded-[6px] px-3 text-xs transition-colors',
                  selectedProductId === 'all'
                    ? 'bg-[var(--surface)] font-medium text-foreground shadow-xs'
                    : 'text-[var(--foreground-tertiary)] hover:text-foreground'
                )}
              >
                全部产品线
              </button>
              {products.map((prod) => (
                <button
                  key={prod.id}
                  type='button'
                  aria-pressed={selectedProductId === prod.id}
                  onClick={() => setSelectedProductId(prod.id)}
                  className={cn(
                    'h-7 rounded-[6px] px-3 text-xs transition-colors',
                    selectedProductId === prod.id
                      ? 'bg-[var(--surface)] font-medium text-foreground shadow-xs'
                      : 'text-[var(--foreground-tertiary)] hover:text-foreground'
                  )}
                >
                  {prod.name}
                </button>
              ))}
            </div>
          }
        />

        <DataTablePanel
          table={table}
          entityLabel='个订阅套餐'
          actions={
            <Button type='button' size='sm' onClick={() => openPlanDrawer()}>
              <Plus className='size-3.5' />
              新建套餐规格
            </Button>
          }
        />
      </Main>

      {/* 720px 高保真套餐全权益配置抽屉 */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent size='lg' className='flex flex-col'>
          {draft && (
            <>
              <SheetHeader>
                <SheetTitle>套餐全权益编排 · {draft.name}</SheetTitle>
              </SheetHeader>

              <Tabs
                value={sheetTab}
                onValueChange={setSheetTab}
                className='flex min-h-0 flex-1 flex-col gap-0'
              >
                <div className='px-5 pt-2'>
                  <TabsList variant='underline'>
                    <TabsTrigger value='pricing'>
                      1. 基础定价与配额
                    </TabsTrigger>
                    <TabsTrigger value='menus'>
                      2. 工作台菜单与内置插件
                    </TabsTrigger>
                    <TabsTrigger value='platforms'>
                      3. 14 平台默认上限
                    </TabsTrigger>
                  </TabsList>
                </div>

                <div className='flex-1 overflow-y-auto p-5'>
                  <TabsContent value='pricing' className='space-y-4'>
                    <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2'>
                      <div className='space-y-1.5'>
                        <Label className='text-xs'>归属产品线</Label>
                        <Select
                          value={draft.productId}
                          onValueChange={(pid) => {
                            const prod = products.find((p) => p.id === pid)
                            if (prod) {
                              setDraft({
                                ...draft,
                                productId: prod.id,
                                productName: prod.name,
                              })
                            }
                          }}
                        >
                          <SelectTrigger className='w-full'>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {products.map((prod) => (
                              <SelectItem key={prod.id} value={prod.id}>
                                {prod.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className='space-y-1.5'>
                        <Label className='text-xs'>套餐编码</Label>
                        <Input
                          value={draft.code}
                          onChange={(e) =>
                            setDraft({ ...draft, code: e.target.value })
                          }
                          className='font-mono'
                        />
                      </div>

                      <div className='space-y-1.5'>
                        <Label className='text-xs'>套餐显示名称</Label>
                        <Input
                          value={draft.name}
                          onChange={(e) =>
                            setDraft({ ...draft, name: e.target.value })
                          }
                        />
                      </div>

                      <div className='space-y-1.5'>
                        <Label className='text-xs'>售卖价格 (¥ RMB)</Label>
                        <Input
                          type='number'
                          value={draft.priceRmb}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              priceRmb: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className='font-mono tabular-nums'
                        />
                      </div>
                    </div>

                    <Card className='divide-y divide-[var(--row-border)] p-0'>
                      <div className='flex items-center justify-between px-4 py-3'>
                        <span className='text-[13px] font-medium'>
                          官网站点绑定上限
                        </span>
                        <NumberStepper
                          size='sm'
                          value={draft.siteLimit}
                          min={1}
                          max={200}
                          onChange={(v) => setDraft({ ...draft, siteLimit: v })}
                        />
                      </div>
                      <div className='flex items-center justify-between px-4 py-3'>
                        <span className='text-[13px] font-medium'>
                          日发布文章配额 (篇/日)
                        </span>
                        <NumberStepper
                          size='sm'
                          value={draft.dailyPublishQuota}
                          min={10}
                          max={10000}
                          step={50}
                          onChange={(v) =>
                            setDraft({ ...draft, dailyPublishQuota: v })
                          }
                        />
                      </div>
                      <div className='flex items-center justify-between px-4 py-3'>
                        <span className='text-[13px] font-medium'>
                          开户/续费赠送算力 (点)
                        </span>
                        <NumberStepper
                          size='sm'
                          value={draft.includedCredits}
                          min={0}
                          max={5000000}
                          step={10000}
                          inputWidthClassName='w-24'
                          onChange={(v) =>
                            setDraft({ ...draft, includedCredits: v })
                          }
                        />
                      </div>
                      <div className='flex items-center justify-between px-4 py-3'>
                        <span className='text-[13px] font-medium'>
                          知识库与素材存储容量 (MB)
                        </span>
                        <NumberStepper
                          size='sm'
                          value={draft.storageMb}
                          min={512}
                          max={102400}
                          step={1024}
                          inputWidthClassName='w-20'
                          onChange={(v) => setDraft({ ...draft, storageMb: v })}
                        />
                      </div>
                      <div className='flex items-center justify-between px-4 py-3'>
                        <span className='text-[13px]'>
                          允许使用 Electron 桌面矩阵发布器
                        </span>
                        <Switch
                          checked={draft.allowDesktopPublish}
                          onCheckedChange={(v) =>
                            setDraft({ ...draft, allowDesktopPublish: v })
                          }
                        />
                      </div>
                    </Card>
                  </TabsContent>

                  <TabsContent value='menus' className='space-y-5'>
                    <div className='flex flex-wrap items-center justify-between gap-2'>
                      <span className='text-sm font-medium'>
                        终端客户工作台菜单授权矩阵
                      </span>
                      <div className='flex items-center gap-1.5'>
                        <Button
                          type='button'
                          variant='outline'
                          size='xs'
                          onClick={() => applyPresetMenus('basic')}
                        >
                          基础版预设
                        </Button>
                        <Button
                          type='button'
                          variant='outline'
                          size='xs'
                          onClick={() => applyPresetMenus('pro')}
                        >
                          专业版预设
                        </Button>
                        <Button
                          type='button'
                          variant='soft'
                          size='xs'
                          onClick={() => applyPresetMenus('flagship')}
                        >
                          旗舰全量预设
                        </Button>
                      </div>
                    </div>

                    <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
                      {CLIENT_WORKBENCH_MENUS.map((grp) => (
                        <Card key={grp.group} className='space-y-2 p-3.5'>
                          <div className='text-xs font-medium text-[var(--foreground-tertiary)]'>
                            {grp.group}
                          </div>
                          <div className='space-y-1.5'>
                            {grp.items.map((item) => {
                              const checked = draft.clientMenus.includes(item)
                              return (
                                <label
                                  key={item}
                                  className='flex cursor-pointer items-center gap-2 text-[13px]'
                                >
                                  <Checkbox
                                    checked={checked}
                                    onCheckedChange={(on) =>
                                      setDraft({
                                        ...draft,
                                        clientMenus: on
                                          ? [...draft.clientMenus, item]
                                          : draft.clientMenus.filter(
                                              (x) => x !== item
                                            ),
                                      })
                                    }
                                  />
                                  <span>{item}</span>
                                </label>
                              )
                            })}
                          </div>
                        </Card>
                      ))}
                    </div>

                    <div className='space-y-2.5'>
                      <div className='text-sm font-medium'>
                        套餐默认内置技能与插件（免额外兑换）
                      </div>
                      <div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
                        {plugins.map((plg) => {
                          const checked = draft.includedPlugins.includes(
                            plg.code
                          )
                          return (
                            <label
                              key={plg.id}
                              className='flex cursor-pointer items-center gap-2 rounded-[8px] border border-[var(--surface-border)] px-3 py-2 text-[13px]'
                            >
                              <Checkbox
                                checked={checked}
                                onCheckedChange={(on) =>
                                  setDraft({
                                    ...draft,
                                    includedPlugins: on
                                      ? [...draft.includedPlugins, plg.code]
                                      : draft.includedPlugins.filter(
                                          (x) => x !== plg.code
                                        ),
                                  })
                                }
                              />
                              <span className='truncate'>{plg.name}</span>
                            </label>
                          )
                        })}
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value='platforms' className='space-y-3'>
                    <div className='text-xs text-[var(--foreground-tertiary)]'>
                      配置开通该套餐时 14 大自媒体平台的默认绑定账号上限（设为 0 即该套餐不支持绑定此平台）。
                    </div>
                    <div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
                      {SELF_MEDIA_PLATFORMS.map((plat) => {
                        const val = draft.platformLimits[plat.key] ?? 0
                        return (
                          <div
                            key={plat.key}
                            className='flex items-center justify-between rounded-[8px] border border-[var(--surface-border)] px-3 py-2'
                          >
                            <div className='flex items-center gap-2'>
                              <img
                                src={plat.icon}
                                alt={plat.name}
                                className='size-5 rounded object-contain'
                              />
                              <span className='text-[13px] font-medium'>
                                {plat.name}
                              </span>
                            </div>
                            <NumberStepper
                              size='xs'
                              value={val}
                              min={0}
                              max={100}
                              inputWidthClassName='w-11'
                              onChange={(next) =>
                                setDraft({
                                  ...draft,
                                  platformLimits: {
                                    ...draft.platformLimits,
                                    [plat.key]: next,
                                  },
                                })
                              }
                            />
                          </div>
                        )
                      })}
                    </div>
                  </TabsContent>
                </div>
              </Tabs>

              <SheetFooter>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => setSheetOpen(false)}
                >
                  取消
                </Button>
                <Button
                  type='button'
                  size='sm'
                  onClick={() => {
                    upsertCommercialPlan(draft)
                    setSheetOpen(false)
                    appMessage.success(
                      `套餐「${draft.name}」权益已保存，客户管理页已实时同步`
                    )
                  }}
                >
                  保存套餐体系
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}
