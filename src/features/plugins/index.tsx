import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  Edit3,
  Flame,
  Play,
  Plus,
  RefreshCw,
  Save,
  Search as SearchIcon,
  ShieldBan,
  Sparkles,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react'
import {
  type AdminHotTopicCrawlLog,
  type AdminHotTopicSettings,
  type AdminHotTopicSource,
  type AdminHotTopicTestResult,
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
  TagInput,
} from '@/components/biz'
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
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

export function PluginsAndHotspotHub() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/plugins/' })

  const canManage = useHasAdminPerm('system:plugins:manage')
  const canGrant = useHasAdminPerm(['system:plugins:grant', 'system:plugins:manage'])
  const canHotspot = useHasAdminPerm('system:hot-topics:crawl')

  const activeTab = search.tab || 'catalog'
  const [keyword, setKeyword] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')

  const [plugins, setPlugins] = useState<AdminPluginItem[]>([])
  const [categories, setCategories] = useState<AdminPluginCategory[]>([])
  const [subs, setSubs] = useState<AdminPluginSubscriptionItem[]>([])
  const [users, setUsers] = useState<AdminUserListItem[]>([])

  // Hotspot Radar State
  const [hotSources, setHotSources] = useState<AdminHotTopicSource[]>([])
  const [hotSettings, setHotSettings] = useState<AdminHotTopicSettings>({
    blacklistKeywords: [],
    matchCooldownSeconds: 180,
    dailyMatchLimit: 20,
    modelPoolCode: 'ai_agent',
    updatedAt: null,
  })
  const [hotLogs, setHotLogs] = useState<AdminHotTopicCrawlLog[]>([])
  const [crawlingAll, setCrawlingAll] = useState(false)
  const [probeResult, setProbeResult] = useState<AdminHotTopicTestResult | null>(
    null
  )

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

  // Custom Hot Source Modal
  const [srcModalOpen, setSrcModalOpen] = useState(false)
  const [srcCode, setSrcCode] = useState('')
  const [srcName, setSrcName] = useState('')
  const [srcUrl, setSrcUrl] = useState('')

  const loadWorkspace = useCallback(async () => {
    try {
      const [plgRes, catRes, subRes, hotRes, usrRes] = await Promise.all([
        pluginsAdminService.list({
          keyword: activeTab === 'catalog' ? keyword : undefined,
          itemType: typeFilter === 'all' ? undefined : typeFilter,
        }),
        pluginsAdminService.listCategories(),
        pluginsAdminService.listSubscriptions({
          keyword: activeTab === 'subscriptions' ? keyword : undefined,
          page: 1,
          pageSize: 100,
        }),
        pluginsAdminService.getHotTopicWorkspace(),
        usersAdminService.list({ page: 1, pageSize: 100 }),
      ])
      setPlugins(plgRes)
      setCategories(catRes)
      setSubs(subRes.list)
      setHotSources(hotRes.sources)
      setHotSettings(hotRes.settings)
      setHotLogs(hotRes.recentLogs)
      setUsers(usrRes.list)
    } catch (err) {
      notifyAdminError(err, '加载技能与插件中心失败')
    }
  }, [activeTab, keyword, typeFilter])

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

  const openEditPlugin = (item: AdminPluginItem) => {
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
    setAgFields(item.runtimeConfig?.inputFields ? [...item.runtimeConfig.inputFields] : [])
    setAgSkus([...item.skus])
    setAgentSheetOpen(true)
  }

  const handleSavePlugin = async () => {
    setSaving(true)
    try {
      const payload: Partial<AdminPluginItem> & { code: string; name: string } = {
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
        appMessage.success(`零代码智能体「${agName}」已发布上架`)
      } else {
        await pluginsAdminService.update(agCode, payload)
        appMessage.success(`插件「${agName}」配置已更新`)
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
        label: `{${f.key.trim()}} (${f.label || '表单字段'})`,
      })),
    {
      token: '{地址}',
      guarded: true,
      guardReason:
        '受业务边界红线保护占位符（自动注入 company-profile 企业地址，严禁移除）',
    },
  ]

  return (
    <>
      <TopBar
        section='商业化与 AI 底座'
        title='技能与插件中心'
        onRefresh={() => void loadWorkspace()}
      />

      <Main>
        {/* 修正 4 硬约束：列表型多 Tab 页将 TabsList 内聚融合于首张控制白卡顶栏 */}
        <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] shadow-[var(--shadow-card)]'>
          <div className='border-b border-[var(--row-border)] px-4 pt-1'>
            <Tabs
              value={activeTab}
              onValueChange={(v) => {
                setKeyword('')
                void navigate({
                  to: '/plugins',
                  search: {
                    tab: v as
                      | 'catalog'
                      | 'categories'
                      | 'subscriptions'
                      | 'hotspot',
                  },
                  replace: true,
                })
              }}
            >
              <TabsList variant='underline' className='border-b-0'>
                <TabsTrigger value='catalog'>
                  插件与零代码智能体目录 ({plugins.length})
                </TabsTrigger>
                <TabsTrigger value='categories'>
                  市场分类管理 ({categories.length})
                </TabsTrigger>
                <TabsTrigger value='subscriptions'>
                  客户插件授权台账 ({subs.length})
                </TabsTrigger>
                <TabsTrigger value='hotspot'>
                  热点雷达信源与风控 ({hotSources.length} 源)
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <div className='flex flex-wrap items-center justify-between gap-2.5 px-4 py-3'>
            {activeTab === 'catalog' && (
              <>
                <div className='flex flex-wrap items-center gap-2'>
                  <div className='relative flex w-[248px] items-center'>
                    <SearchIcon className='pointer-events-none absolute start-2.5 size-3.5 text-[var(--foreground-muted)]' />
                    <Input
                      size='sm'
                      value={keyword}
                      onChange={(e) => setKeyword(e.target.value)}
                      placeholder='搜索插件编码、名称、标签...'
                      className='ps-8 pe-7'
                    />
                    {keyword && (
                      <button
                        type='button'
                        onClick={() => setKeyword('')}
                        className='absolute end-1.5 grid size-5 place-items-center text-[var(--foreground-muted)]'
                      >
                        <X className='size-3' />
                      </button>
                    )}
                  </div>
                  <Select value={typeFilter} onValueChange={setTypeFilter}>
                    <SelectTrigger size='sm' className='w-[146px]'>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value='all'>全部能力形态</SelectItem>
                      <SelectItem value='plugin'>代码插件 (plugin)</SelectItem>
                      <SelectItem value='agent'>智能体 (agent)</SelectItem>
                      <SelectItem value='skill'>单项技能 (skill)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {canManage && (
                  <Button size='sm' onClick={openCreateAgent}>
                    <Sparkles className='size-3.5' />
                    新建零代码 PromptAgent
                  </Button>
                )}
              </>
            )}

            {activeTab === 'categories' && (
              <>
                <span className='text-xs text-[var(--foreground-tertiary)]'>
                  编排终端工作台插件市场左侧分类导航顺序与启停状态
                </span>
                {canManage && (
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
                )}
              </>
            )}

            {activeTab === 'subscriptions' && (
              <>
                <div className='relative flex w-[250px] items-center'>
                  <SearchIcon className='pointer-events-none absolute start-2.5 size-3.5 text-[var(--foreground-muted)]' />
                  <Input
                    size='sm'
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder='搜索 @客户账号、插件编码...'
                    className='ps-8'
                  />
                </div>
                {canGrant && (
                  <Button size='sm' onClick={() => setGrantOpen(true)}>
                    <UserPlus className='size-3.5' />
                    手工授权客户插件
                  </Button>
                )}
              </>
            )}

            {activeTab === 'hotspot' && (
              <>
                <div className='flex items-center gap-2 text-xs text-[var(--foreground-secondary)]'>
                  <Flame className='size-4 text-[var(--warning)]' />
                  <span>
                    聚合 8 大内置热搜直连源与自定义 JSON 接口源，支持单源 Top 5 实时探测与黑名单敏感词拦截
                  </span>
                </div>
                {canHotspot && (
                  <div className='flex items-center gap-2'>
                    <Button
                      variant='outline'
                      size='sm'
                      onClick={() => {
                        setSrcCode('')
                        setSrcName('')
                        setSrcUrl('')
                        setSrcModalOpen(true)
                      }}
                    >
                      <Plus className='size-3.5' />
                      接入自定义 JSON 源
                    </Button>
                    <Button
                      size='sm'
                      loading={crawlingAll}
                      onClick={async () => {
                        setCrawlingAll(true)
                        try {
                          const r =
                            await pluginsAdminService.crawlAllHotTopics()
                          appMessage.success(
                            `已抓取 ${r.crawledSources} 个启用信源，入库 ${r.totalItems} 条热榜（黑名单拦截 ${r.blockedItems} 条）`
                          )
                          await loadWorkspace()
                        } catch (err) {
                          notifyAdminError(err, '全量抓榜失败')
                        } finally {
                          setCrawlingAll(false)
                        }
                      }}
                    >
                      <RefreshCw className='size-3.5' />
                      立即全量采集热榜
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* 下卡：按激活 Tab 渲染业务工作台 */}
        {activeTab === 'catalog' && (
          <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] shadow-[var(--shadow-card)]'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>插件 / 智能体名称与编码</TableHead>
                  <TableHead>运行形态 / 分类</TableHead>
                  <TableHead>商业化解锁模式与 SKU</TableHead>
                  <TableHead className='text-end'>免费试用 / 单次算力</TableHead>
                  <TableHead className='text-end'>活跃订阅 / 累计调用</TableHead>
                  <TableHead className='ps-5'>状态</TableHead>
                  <TableHead className='text-end'>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {plugins.map((plg) => (
                  <TableRow key={plg.code}>
                    <TableCell>
                      <div className='flex items-center gap-1.5'>
                        <span className='text-[13px] font-medium text-foreground'>
                          {plg.name}
                        </span>
                        {plg.isFeatured && (
                          <Badge variant='primary'>精选</Badge>
                        )}
                      </div>
                      <div className='font-mono text-xs text-[var(--foreground-muted)]'>
                        {plg.code} · v{plg.version}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className='flex items-center gap-1.5'>
                        <Badge
                          variant={
                            plg.runtimeType === 'code_plugin'
                              ? 'warning'
                              : 'info'
                          }
                        >
                          {plg.runtimeType === 'code_plugin'
                            ? '内置代码插件'
                            : 'PromptAgent'}
                        </Badge>
                        <span className='text-xs text-[var(--foreground-secondary)]'>
                          {plg.categoryName}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className='text-xs'>
                      <div className='font-medium text-foreground'>
                        {plg.unlockMode}
                      </div>
                      <div className='font-mono text-[var(--foreground-tertiary)] tabular-nums'>
                        {plg.skus.length > 0
                          ? `${plg.skus.length} 档 SKU（${plg.skus[0]!.creditsCost} 算力起）`
                          : '无独立周期 SKU'}
                      </div>
                    </TableCell>
                    <TableCell className='text-end font-mono text-xs tabular-nums'>
                      <div>试用 {plg.trialUses} 次</div>
                      <div className='text-[var(--foreground-tertiary)]'>
                        运行 {plg.runCreditsCost} 点/次
                      </div>
                    </TableCell>
                    <TableCell className='text-end font-mono text-xs tabular-nums'>
                      <div className='font-medium text-foreground'>
                        {plg.activeSubscriptionCount} 家在用
                      </div>
                      <div className='text-[var(--foreground-muted)]'>
                        调用 {plg.useCount.toLocaleString()}
                      </div>
                    </TableCell>
                    <TableCell className='ps-5'>
                      <StatusBadge
                        tone={
                          plg.status === 'published' ? 'success' : 'neutral'
                        }
                        label={plg.status === 'published' ? '已上架' : '已下架'}
                      />
                    </TableCell>
                    <TableCell className='text-end'>
                      <div className='flex items-center justify-end gap-1'>
                        <Button
                          variant='outline'
                          size='xs'
                          onClick={() => openEditPlugin(plg)}
                        >
                          <Edit3 className='size-3.5' />
                          编排
                        </Button>
                        {canManage &&
                          (plg.runtimeType === 'code_plugin' ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span tabIndex={0} className='inline-flex'>
                                  <Button
                                    variant='ghost'
                                    size='icon-xs'
                                    disabled
                                    aria-label='内置代码插件禁删'
                                  >
                                    <Trash2 className='size-3.5' />
                                  </Button>
                                </span>
                              </TooltipTrigger>
                              <TooltipContent className='max-w-[240px]'>
                                内置代码插件 (code_plugin) 与服务端执行器绑定，仅允许下架停用，禁止物理删除。
                              </TooltipContent>
                            </Tooltip>
                          ) : (
                            <Popconfirm
                              variant='destructive'
                              title={`删除声明式智能体「${plg.name}」？`}
                              onConfirm={async () => {
                                await pluginsAdminService.remove(plg.code)
                                appMessage.success('已删除声明式智能体')
                                await loadWorkspace()
                              }}
                            >
                              <Button
                                variant='ghost'
                                size='icon-xs'
                                aria-label='删除智能体'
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
          </div>
        )}

        {activeTab === 'categories' && (
          <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] shadow-[var(--shadow-card)]'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>分类名称</TableHead>
                  <TableHead>唯一编码</TableHead>
                  <TableHead className='text-end'>排序权重</TableHead>
                  <TableHead className='text-end'>挂载插件数</TableHead>
                  <TableHead className='ps-5'>状态</TableHead>
                  <TableHead className='text-end'>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.map((cat) => (
                  <TableRow key={cat.id}>
                    <TableCell className='font-medium text-foreground'>
                      {cat.name}
                    </TableCell>
                    <TableCell className='font-mono text-xs'>
                      {cat.code}
                    </TableCell>
                    <TableCell className='text-end font-mono tabular-nums'>
                      {cat.sort}
                    </TableCell>
                    <TableCell className='text-end font-mono tabular-nums'>
                      {cat.pluginCount}
                    </TableCell>
                    <TableCell className='ps-5'>
                      <StatusBadge
                        tone={cat.enabled ? 'success' : 'neutral'}
                        label={cat.enabled ? '启用' : '隐藏'}
                      />
                    </TableCell>
                    <TableCell className='text-end'>
                      <div className='flex items-center justify-end gap-1'>
                        <Button
                          variant='outline'
                          size='xs'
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
                        {canManage &&
                          (cat.pluginCount > 0 ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span tabIndex={0} className='inline-flex'>
                                  <Button
                                    variant='ghost'
                                    size='icon-xs'
                                    disabled
                                    aria-label='非空分类禁删'
                                  >
                                    <Trash2 className='size-3.5' />
                                  </Button>
                                </span>
                              </TooltipTrigger>
                              <TooltipContent>
                                分类下挂载 {cat.pluginCount} 个插件，禁止删除
                              </TooltipContent>
                            </Tooltip>
                          ) : (
                            <Popconfirm
                              variant='destructive'
                              title={`删除空分类「${cat.name}」？`}
                              onConfirm={async () => {
                                await pluginsAdminService.deleteCategory(cat.id)
                                appMessage.success('空分类已删除')
                                await loadWorkspace()
                              }}
                            >
                              <Button
                                variant='ghost'
                                size='icon-xs'
                                aria-label='删除分类'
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
          </div>
        )}

        {activeTab === 'subscriptions' && (
          <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] shadow-[var(--shadow-card)]'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>终端客户账号</TableHead>
                  <TableHead>解锁插件 / 智能体</TableHead>
                  <TableHead>授权来源与规格</TableHead>
                  <TableHead>开通与到期时间</TableHead>
                  <TableHead>当前状态</TableHead>
                  <TableHead className='text-end'>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {subs.map((sub) => (
                  <TableRow key={sub.id}>
                    <TableCell>
                      <div className='font-mono text-xs font-medium'>
                        @{sub.username}
                      </div>
                      <div className='font-mono text-[11px] text-[var(--foreground-muted)]'>
                        {sub.phone || '-'}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className='text-[13px] font-medium text-foreground'>
                        {sub.pluginName || sub.pluginCode}
                      </div>
                      <div className='font-mono text-xs text-[var(--foreground-muted)]'>
                        {sub.pluginCode}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant='primary'>{sub.grantSource}</Badge>
                      {sub.skuCode && (
                        <span className='ms-1.5 font-mono text-xs text-[var(--foreground-tertiary)]'>
                          ({sub.skuCode})
                        </span>
                      )}
                    </TableCell>
                    <TableCell className='font-mono text-xs tabular-nums'>
                      <div>开：{sub.unlockedAt.slice(0, 10)}</div>
                      <div className='text-[var(--foreground-tertiary)]'>
                        止：{sub.expiresAt ? sub.expiresAt.slice(0, 10) : '永久有效'}
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        tone={sub.status === 'active' ? 'success' : 'danger'}
                        label={sub.status}
                      />
                    </TableCell>
                    <TableCell className='text-end'>
                      {canGrant && sub.status === 'active' && (
                        <Popconfirm
                          variant='destructive'
                          title={`吊销 @${sub.username} 的插件授权？`}
                          onConfirm={async () => {
                            await pluginsAdminService.revokeSubscription(
                              sub.userId,
                              sub.pluginCode
                            )
                            appMessage.success('已吊销该客户插件授权')
                            await loadWorkspace()
                          }}
                        >
                          <Button
                            variant='ghost'
                            size='xs'
                            className='text-[var(--danger-fg)]'
                          >
                            <ShieldBan className='size-3.5' />
                            吊销
                          </Button>
                        </Popconfirm>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {activeTab === 'hotspot' && (
          <div className='space-y-3.5'>
            {/* 1. 热点信源列表 */}
            <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] shadow-[var(--shadow-card)]'>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>榜单信源名称与标识</TableHead>
                    <TableHead>抓取模式与端点</TableHead>
                    <TableHead className='text-end'>上次采集条数 / 拦截</TableHead>
                    <TableHead className='ps-5'>最近成功时间</TableHead>
                    <TableHead>启用状态</TableHead>
                    <TableHead className='text-end'>实时探测操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {hotSources.map((src) => (
                    <TableRow key={src.source}>
                      <TableCell>
                        <div className='flex items-center gap-1.5'>
                          <span className='text-[13px] font-medium text-foreground'>
                            {src.name}
                          </span>
                          <Badge
                            variant={src.isNative ? 'primary' : 'info'}
                          >
                            {src.isNative ? '内置原生源' : '自定义 JSON'}
                          </Badge>
                        </div>
                        <div className='font-mono text-xs text-[var(--foreground-muted)]'>
                          {src.source}
                        </div>
                      </TableCell>
                      <TableCell className='font-mono text-xs text-[var(--foreground-secondary)]'>
                        {src.isNative ? src.nativeEndpointHint : src.customUrl}
                      </TableCell>
                      <TableCell className='text-end font-mono text-xs tabular-nums'>
                        <span>{src.lastItemCount} 条</span>
                        {src.lastBlockedCount > 0 && (
                          <span className='ms-1 text-[var(--warning-fg)]'>
                            (滤 {src.lastBlockedCount})
                          </span>
                        )}
                      </TableCell>
                      <TableCell className='ps-5 font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                        {src.lastSuccessAt || '-'} ({src.lastDurationMs}ms)
                      </TableCell>
                      <TableCell>
                        <Switch
                          checked={src.enabled}
                          disabled={!canHotspot}
                          onCheckedChange={async (checked) => {
                            await pluginsAdminService.updateHotTopicSource(
                              src.source,
                              { enabled: checked }
                            )
                            appMessage.success(
                              `${src.name} 已${checked ? '启用' : '停用'}`
                            )
                            await loadWorkspace()
                          }}
                        />
                      </TableCell>
                      <TableCell className='text-end'>
                        <div className='flex items-center justify-end gap-1'>
                          <Button
                            variant='outline'
                            size='xs'
                            onClick={async () => {
                              try {
                                const res =
                                  await pluginsAdminService.testHotTopicSource(
                                    src.source
                                  )
                                setProbeResult(res)
                              } catch (err) {
                                notifyAdminError(err, '探测信源失败')
                              }
                            }}
                          >
                            <Play className='size-3' />
                            探测 Top 5
                          </Button>
                          {!src.isNative && canHotspot && (
                            <Popconfirm
                              variant='destructive'
                              title={`删除自定义信源「${src.name}」？`}
                              onConfirm={async () => {
                                await pluginsAdminService.deleteCustomHotTopicSource(
                                  src.source
                                )
                                appMessage.success('自定义热点源已删除')
                                await loadWorkspace()
                              }}
                            >
                              <Button
                                variant='ghost'
                                size='icon-xs'
                                aria-label='删除自定义信源'
                                className='text-[var(--danger-fg)]'
                              >
                                <Trash2 className='size-3.5' />
                              </Button>
                            </Popconfirm>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* 2. 全局风控黑名单与匹配冷却设置 + 最近抓榜日志 */}
            <div className='grid grid-cols-1 gap-3.5 lg:grid-cols-2'>
              <div className='space-y-3.5 rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]'>
                <div className='text-[14px] font-medium text-[var(--foreground-strong)]'>
                  热点雷达全局黑名单与 AI 匹配频控参数
                </div>
                <div className='space-y-1.5'>
                  <Label>全网话题过滤黑名单词库（命中即屏蔽不推给客户）</Label>
                  <TagInput
                    value={hotSettings.blacklistKeywords}
                    onChange={(next) =>
                      setHotSettings((prev) => ({
                        ...prev,
                        blacklistKeywords: next,
                      }))
                    }
                    maxTags={50}
                  />
                </div>
                <div className='grid grid-cols-2 gap-3'>
                  <div className='space-y-1.5'>
                    <Label>单客户匹配冷却秒数</Label>
                    <NumberStepper
                      size='sm'
                      value={hotSettings.matchCooldownSeconds}
                      onChange={(n) =>
                        setHotSettings((p) => ({
                          ...p,
                          matchCooldownSeconds: n,
                        }))
                      }
                      min={10}
                      max={3600}
                      step={30}
                    />
                  </div>
                  <div className='space-y-1.5'>
                    <Label>单客户每日最大匹配次数</Label>
                    <NumberStepper
                      size='sm'
                      value={hotSettings.dailyMatchLimit}
                      onChange={(n) =>
                        setHotSettings((p) => ({ ...p, dailyMatchLimit: n }))
                      }
                      min={1}
                      max={500}
                    />
                  </div>
                </div>
                {canHotspot && (
                  <div className='flex justify-end'>
                    <Button
                      size='sm'
                      onClick={async () => {
                        await pluginsAdminService.saveHotTopicSettings(
                          hotSettings
                        )
                        appMessage.success('热点雷达风控设置已保存')
                      }}
                    >
                      <Save className='size-3.5' />
                      保存风控设置
                    </Button>
                  </div>
                )}
              </div>

              <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] shadow-[var(--shadow-card)]'>
                <div className='border-b border-[var(--row-border)] px-4 py-3 text-[14px] font-medium text-[var(--foreground-strong)]'>
                  最近采集批次执行日志
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>信源</TableHead>
                      <TableHead className='text-end'>入库 / 耗时</TableHead>
                      <TableHead className='ps-5'>状态与时间</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {hotLogs.slice(0, 6).map((lg) => (
                      <TableRow key={lg.id}>
                        <TableCell className='text-xs font-medium'>
                          {lg.sourceName}
                        </TableCell>
                        <TableCell className='text-end font-mono text-xs tabular-nums'>
                          {lg.itemCount} 条 · {lg.durationMs}ms
                        </TableCell>
                        <TableCell className='ps-5 font-mono text-xs tabular-nums'>
                          <StatusBadge
                            tone={lg.ok ? 'success' : 'danger'}
                            label={
                              lg.ok
                                ? lg.createdAt.slice(11)
                                : lg.errorMessage || '失败'
                            }
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>
        )}
      </Main>

      {/* 720px 零代码 PromptAgent 与插件编排抽屉 */}
      <Sheet open={agentSheetOpen} onOpenChange={setAgentSheetOpen}>
        <SheetContent size='lg'>
          <SheetHeader>
            <SheetTitle>
              {isCreatingPlugin
                ? '新建零代码声明式智能体 (PromptAgent)'
                : `编排技能插件 · ${agName}`}
            </SheetTitle>
            <SheetDescription>
              无需改动客户端代码，通过声明输入表单字段与带 <code className='font-mono'>{`{地址}`}</code> 的提示词模板即时上架客户端。
            </SheetDescription>
          </SheetHeader>

          <div className='flex-1 space-y-4 overflow-y-auto p-5'>
            <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2'>
              <div className='space-y-1.5'>
                <Label>插件唯一标识 (code)</Label>
                <Input
                  value={agCode}
                  disabled={!isCreatingPlugin}
                  onChange={(e) => setAgCode(e.target.value)}
                  placeholder='industry_faq_generator'
                  className='font-mono'
                />
              </div>
              <div className='space-y-1.5'>
                <Label>显示名称</Label>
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
                <Label>商业化解锁模式</Label>
                <Select
                  value={agUnlockMode}
                  onValueChange={(v) => setAgUnlockMode(v as PluginUnlockMode)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='free'>全员免费开放 (free)</SelectItem>
                    <SelectItem value='plan_included'>
                      随付费套餐内置 (plan_included)
                    </SelectItem>
                    <SelectItem value='credits_unlock'>
                      算力兑换周期订阅 (credits_unlock)
                    </SelectItem>
                    <SelectItem value='admin_grant'>
                      仅管理员特批开通 (admin_grant)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className='space-y-1.5'>
                <Label>未解锁客户免费试用次数</Label>
                <NumberStepper
                  size='sm'
                  value={agTrialUses}
                  onChange={setAgTrialUses}
                  min={0}
                  max={50}
                />
              </div>
              <div className='space-y-1.5'>
                <Label>单次执行基准算力提示</Label>
                <NumberStepper
                  size='sm'
                  value={agRunCredits}
                  onChange={setAgRunCredits}
                  min={0}
                  max={500}
                />
              </div>
              <div className='space-y-1.5 sm:col-span-2'>
                <Label>一句话价值摘要</Label>
                <Input
                  value={agSummary}
                  onChange={(e) => setAgSummary(e.target.value)}
                />
              </div>
            </div>

            {/* 多规格 SKU 编辑器 */}
            <div className='space-y-2 rounded-[10px] border border-[var(--surface-border)] p-3.5'>
              <div className='flex items-center justify-between'>
                <span className='text-xs font-medium text-[var(--foreground-strong)]'>
                  周期订阅 SKU 规格列表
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
                  添加 SKU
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
                {/* 动态表单字段编排 */}
                <div className='space-y-2 rounded-[10px] border border-[var(--surface-border)] p-3.5'>
                  <div className='flex items-center justify-between'>
                    <span className='text-xs font-medium text-[var(--foreground-strong)]'>
                      客户端动态输入表单字段 (inputFields)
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
                            label: '补充背景参数',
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
                        placeholder='变量键 key'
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
                        placeholder='表单标签'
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
                          <SelectItem value='text'>单行输入 (text)</SelectItem>
                          <SelectItem value='textarea'>
                            多行文本 (textarea)
                          </SelectItem>
                          <SelectItem value='select'>下拉选择 (select)</SelectItem>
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
                  <Label>System Prompt 角色系统设定</Label>
                  <Textarea
                    rows={2}
                    value={agSystemPrompt}
                    onChange={(e) => setAgSystemPrompt(e.target.value)}
                  />
                </div>

                <div className='space-y-1.5'>
                  <Label>
                    User Prompt 模板（自动关联上方表单变量与受保护 <code className='font-mono'>{`{地址}`}</code> 插槽）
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
              <span className='font-medium'>上架发布状态</span>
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

      {/* 360px 单源实时探测 Top 5 预览抽屉 */}
      <Sheet
        open={Boolean(probeResult)}
        onOpenChange={(op) => !op && setProbeResult(null)}
      >
        <SheetContent size='md'>
          <SheetHeader>
            <SheetTitle>信源实时抓榜探测 · {probeResult?.name}</SheetTitle>
            <SheetDescription className='font-mono'>
              耗时 {probeResult?.durationMs}ms · 共解析 {probeResult?.totalCount} 条（黑名单命中{' '}
              {probeResult?.blockedCount} 条）
            </SheetDescription>
          </SheetHeader>
          {probeResult && (
            <div className='flex-1 space-y-2.5 overflow-y-auto p-5'>
              {probeResult.preview.map((item) => (
                <div
                  key={item.rankNo}
                  className='rounded-[8px] border border-[var(--surface-border)] p-3 text-xs'
                >
                  <div className='flex items-center justify-between gap-2'>
                    <Badge variant={item.isBlocked ? 'danger' : 'primary'}>
                      TOP {item.rankNo}
                    </Badge>
                    <span className='font-mono text-[var(--foreground-tertiary)] tabular-nums'>
                      热度 {item.hotText || '-'}
                    </span>
                  </div>
                  <div className='mt-1.5 leading-5 font-medium text-foreground'>
                    {item.title}
                  </div>
                  {item.isBlocked && (
                    <div className='mt-1 text-[11px] text-[var(--danger-fg)]'>
                      命中全局黑名单敏感词，已自动拦截不进入客户推荐池
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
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
            <DialogTitle>手工特批授权客户解锁插件</DialogTitle>
            <DialogDescription>
              POST /api/system/plugins/subscriptions/grant
            </DialogDescription>
          </DialogHeader>
          <div className='space-y-3'>
            <div className='space-y-1.5'>
              <Label>目标客户</Label>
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
                      @{u.username}（{u.companyName || '-'}）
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
              <Label>授权有效天数（0 表示永久有效）</Label>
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

      {/* 新增自定义 JSON 热点源弹窗 */}
      <Dialog open={srcModalOpen} onOpenChange={setSrcModalOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>接入自定义 JSON 热点榜单源</DialogTitle>
          </DialogHeader>
          <div className='space-y-3'>
            <div className='space-y-1.5'>
              <Label>信源唯一英文标识</Label>
              <Input
                value={srcCode}
                onChange={(e) => setSrcCode(e.target.value)}
                placeholder='custom_machinery_news'
                className='font-mono'
              />
            </div>
            <div className='space-y-1.5'>
              <Label>榜单显示名称</Label>
              <Input
                value={srcName}
                onChange={(e) => setSrcName(e.target.value)}
                placeholder='中国机床工业协会快讯榜'
              />
            </div>
            <div className='space-y-1.5'>
              <Label>JSON 接口 URL</Label>
              <Input
                value={srcUrl}
                onChange={(e) => setSrcUrl(e.target.value)}
                placeholder='https://api.example.com/hot.json'
                className='font-mono'
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setSrcModalOpen(false)}
            >
              取消
            </Button>
            <Button
              size='sm'
              onClick={async () => {
                try {
                  await pluginsAdminService.createCustomHotTopicSource({
                    source: srcCode,
                    name: srcName,
                    customUrl: srcUrl,
                  })
                  appMessage.success('自定义热点源已添加')
                  setSrcModalOpen(false)
                  await loadWorkspace()
                } catch (err) {
                  notifyAdminError(err, '添加自定义热点源失败')
                }
              }}
            >
              确认接入
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
