import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { type ColumnDef, useTable } from '@tanstack/react-table'
import {
  BookOpen,
  Edit3,
  Eye,
  Lock,
  MoreHorizontal,
  Play,
  Plus,
  RefreshCw,
  Save,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react'
import {
  type AdminHotTopicCrawlLog,
  type AdminHotTopicSettings,
  type AdminHotTopicSource,
  type AdminHotTopicTestResult,
  type ArticleTemplateItem,
  BODY_PLACEHOLDER_LIST,
  type IndustryTemplateItem,
  INSTRUCTION_SCENES,
  type InstructionCategoryItem,
  type KeywordDefaultsResp,
  TITLE_PLACEHOLDER_LIST,
  validateAndExtractPlaceholders,
  WRITING_STYLE_ITEMS,
} from '@/contracts/admin-dto'
import { appMessage } from '@/lib/feedback'
import { extractAvatarChar, formatRelativeTime } from '@/lib/formatters'
import {
  notifyAdminError,
  pluginsAdminService,
  templatesAdminService,
  useHasAdminPerm,
} from '@/services/admin'
import {
  CheckableTag,
  NumberStepper,
  PromptSlotEditor,
  type PromptSlotItem,
  TagInput,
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
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

const TITLE_SLOTS: PromptSlotItem[] = TITLE_PLACEHOLDER_LIST.map((k) => ({
  token: `{${k}}`,
  guarded: k === '地址',
  guardReason:
    k === '地址'
      ? '受业务边界红线保护占位符（关联客户企业经营地址，严禁移除）'
      : undefined,
}))

const BODY_SLOTS: PromptSlotItem[] = BODY_PLACEHOLDER_LIST.map((k) => ({
  token: `{${k}}`,
  guarded: k === '地址',
  guardReason:
    k === '地址'
      ? '受业务边界红线保护占位符（关联客户企业经营地址，严禁移除）'
      : undefined,
}))

type NormalizedTab = 'categories' | 'templates' | 'hotspot'

function normalizeTab(raw: string | undefined): NormalizedTab {
  if (raw === 'hotspot') return 'hotspot'
  if (raw === 'templates' || raw === 'title' || raw === 'body') {
    return 'templates'
  }
  return 'categories'
}

export function ContentTemplatesHub() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/content-templates/' })
  const canManage = useHasAdminPerm('system:article-template:manage')
  const canHotspot = useHasAdminPerm('system:hot-topics:crawl')

  const activeTab = normalizeTab(search.tab)

  const [kwDefaults, setKwDefaults] = useState<KeywordDefaultsResp>({
    B: [],
    E: [],
    titlePrefix: [],
    titleSuffix: [],
  })
  const [industries, setIndustries] = useState<IndustryTemplateItem[]>([])
  const [selectedIndId, setSelectedIndId] = useState<number>(1)
  const [categories, setCategories] = useState<InstructionCategoryItem[]>([])
  const [titleTpls, setTitleTpls] = useState<ArticleTemplateItem[]>([])
  const [bodyTpls, setBodyTpls] = useState<ArticleTemplateItem[]>([])

  // Hotspot Source Orchestration State (Tab 3)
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
  const [hotRiskSheetOpen, setHotRiskSheetOpen] = useState(false)
  const [srcModalOpen, setSrcModalOpen] = useState(false)
  const [srcCode, setSrcCode] = useState('')
  const [srcName, setSrcName] = useState('')
  const [srcUrl, setSrcUrl] = useState('')

  // Lexicon Sheet (B/E/D words & Title Modifiers)
  const [lexiconSheetOpen, setLexiconSheetOpen] = useState(false)
  const [newIndOpen, setNewIndOpen] = useState(false)
  const [newIndName, setNewIndName] = useState('')

  // 360px Title Combo Preview Sheet
  const [comboPreviewTpl, setComboPreviewTpl] =
    useState<ArticleTemplateItem | null>(null)

  // Category Governance Drawer
  const [catSheetOpen, setCatSheetOpen] = useState(false)
  const [editingCat, setEditingCat] = useState<InstructionCategoryItem | null>(
    null
  )
  const [catName, setCatName] = useState('')
  const [catSort, setCatSort] = useState(50)
  const [catFocus, setCatFocus] = useState<string[]>([])
  const [catProhib, setCatProhib] = useState<string[]>([])
  const [catHotOk, setCatHotOk] = useState<string[]>([])
  const [catHotAvoid, setCatHotAvoid] = useState<string[]>([])

  // Title / Body Template Drawer
  const [tplSheetOpen, setTplSheetOpen] = useState(false)
  const [tplKind, setTplKind] = useState<'title' | 'body'>('title')
  const [editingTpl, setEditingTpl] = useState<ArticleTemplateItem | null>(null)
  const [tpIndustryId, setTpIndustryId] = useState('ind_machinery')
  const [tpName, setTpName] = useState('')
  const [tpDesc, setTpDesc] = useState('')
  const [tpScenes, setTpScenes] = useState<string[]>([
    '企业官网',
    '自媒体发布',
  ])
  const [tpTitleFormula, setTpTitleFormula] = useState('')
  const [tpTitleMode, setTpTitleMode] = useState<'formula' | 'formula_ai'>(
    'formula_ai'
  )
  const [tpBodyPrompt, setTpBodyPrompt] = useState('')
  const [tpStyleCode, setTpStyleCode] = useState('selection_guide')
  const [tpLength, setTpLength] = useState('1200-1800')
  const [tpForbidFake, setTpForbidFake] = useState(true)
  const [tpForbidRank, setTpForbidRank] = useState(true)
  const [tpForbidListicle, setTpForbidListicle] = useState(false)
  const [tpForbidContact, setTpForbidContact] = useState(true)
  const [tpFormatNote, setTpFormatNote] = useState('')
  const [tpIsDefault, setTpIsDefault] = useState(false)
  const [tpEnabled, setTpEnabled] = useState(true)

  const loadAll = useCallback(async () => {
    try {
      const [kd, inds, cats, tList, bList, hotRes] = await Promise.all([
        templatesAdminService.getKeywordDefaults(),
        templatesAdminService.listIndustries(),
        templatesAdminService.listCategories(),
        templatesAdminService.listArticleTemplates('title'),
        templatesAdminService.listArticleTemplates('body'),
        pluginsAdminService.getHotTopicWorkspace(),
      ])
      setKwDefaults(kd)
      setIndustries(inds)
      if (inds.length > 0 && !inds.some((i) => i.id === selectedIndId)) {
        setSelectedIndId(inds[0]!.id)
      }
      setCategories(cats)
      setTitleTpls(tList)
      setBodyTpls(bList)
      setHotSources(hotRes.sources)
      setHotSettings(hotRes.settings)
      setHotLogs(hotRes.recentLogs)
    } catch (err) {
      notifyAdminError(err, '加载词库与指令模板失败')
    }
  }, [selectedIndId])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  useEffect(() => {
    if (search.tab === 'industry') {
      setLexiconSheetOpen(true)
    }
  }, [search.tab])

  const currentInd =
    industries.find((i) => i.id === selectedIndId) || industries[0] || null

  const openCatDrawer = useCallback((cat?: InstructionCategoryItem) => {
    if (cat) {
      setEditingCat(cat)
      setCatName(cat.name)
      setCatSort(cat.sort)
      setCatFocus([...cat.focusPoints])
      setCatProhib([...cat.complianceProhibitions])
      setCatHotOk([...cat.hotTopicsOk])
      setCatHotAvoid([...cat.hotTopicsAvoid])
    } else {
      setEditingCat(null)
      setCatName('')
      setCatSort(60)
      setCatFocus([])
      setCatProhib([])
      setCatHotOk([])
      setCatHotAvoid([])
    }
    setCatSheetOpen(true)
  }, [])

  const openTplDrawer = useCallback(
    (kind: 'title' | 'body', item?: ArticleTemplateItem) => {
      setTplKind(kind)
      if (item) {
        setEditingTpl(item)
        setTpIndustryId(item.industryId)
        setTpName(item.name)
        setTpDesc(item.description)
        setTpScenes([...item.scenes])
        setTpTitleFormula(item.template)
        setTpTitleMode(item.titleMode)
        setTpBodyPrompt(item.body.prompt)
        setTpStyleCode(item.body.styleCode || 'selection_guide')
        setTpLength(item.body.constraints.targetLengthChars || '1200-1800')
        setTpForbidFake(item.body.constraints.forbidFabricatedFacts ?? true)
        setTpForbidRank(item.body.constraints.forbidAbsoluteRanking ?? true)
        setTpForbidListicle(item.body.constraints.forbidListicleFormat ?? false)
        setTpForbidContact(item.body.constraints.forbidContactInBody ?? true)
        setTpFormatNote(item.body.constraints.formatNote || '')
        setTpIsDefault(kind === 'title' ? item.titleDefault : item.bodyDefault)
        setTpEnabled(item.enabled)
      } else {
        setEditingTpl(null)
        setTpIndustryId(
          search.industryId || categories[0]?.id || 'ind_machinery'
        )
        setTpName('')
        setTpDesc('')
        setTpScenes(['企业官网', '自媒体发布'])
        setTpTitleFormula(
          '{前缀修饰词}{A}{B}{C}选型指南：重点关注{D}与{E}（服务区域：{地址}）'
        )
        setTpTitleMode('formula_ai')
        setTpBodyPrompt(
          '请围绕标题《{文章标题}》，结合【{公司名称}】（企业地址：{地址}）主营产品【{C}】撰写专业文章，重点展开：{行业关注重点}，严守：{合规禁区}。'
        )
        setTpStyleCode('selection_guide')
        setTpLength('1200-1800')
        setTpForbidFake(true)
        setTpForbidRank(true)
        setTpForbidListicle(false)
        setTpForbidContact(true)
        setTpFormatNote('')
        setTpIsDefault(false)
        setTpEnabled(true)
      }
      setTplSheetOpen(true)
    },
    [categories, search.industryId]
  )

  const isReadOnlyUserTpl = editingTpl?.source === 'user'
  const liveValidation = validateAndExtractPlaceholders(
    tplKind,
    tplKind === 'title' ? tpTitleFormula : tpBodyPrompt
  )
  const selectedCatForBody = categories.find((c) => c.id === tpIndustryId)

  const handleSaveTemplate = async () => {
    try {
      if (tplKind === 'title') {
        await templatesAdminService.saveTitleTemplate(
          {
            industryId: tpIndustryId,
            name: tpName,
            description: tpDesc,
            template: tpTitleFormula,
            scenes: tpScenes,
            titleMode: tpTitleMode,
            titleDefault: tpIsDefault,
            enabled: tpEnabled,
          },
          editingTpl?.id
        )
      } else {
        await templatesAdminService.saveBodyTemplate(
          {
            industryId: tpIndustryId,
            name: tpName,
            description: tpDesc,
            bodyPrompt: tpBodyPrompt,
            bodyStyleCode: tpStyleCode,
            scenes: tpScenes,
            bodyConstraints: {
              targetLengthChars: tpLength,
              forbidFabricatedFacts: tpForbidFake,
              forbidAbsoluteRanking: tpForbidRank,
              forbidListicleFormat: tpForbidListicle,
              forbidContactInBody: tpForbidContact,
              formatNote: tpFormatNote,
            },
            bodyDefault: tpIsDefault,
            enabled: tpEnabled,
          },
          editingTpl?.id
        )
      }
      appMessage.success('官方指令模板校验通过并已保存')
      setTplSheetOpen(false)
      await loadAll()
    } catch (err) {
      notifyAdminError(err, '指令模板占位符白名单或权限校验未通过')
    }
  }

  /* ==================== Tab 1: 行业词库分类 7 列单行化 ==================== */
  const catColumns = useMemo<
    ColumnDef<DataTableFeatures, InstructionCategoryItem>[]
  >(
    () => [
      {
        id: 'catEntity',
        accessorFn: (r) => `${r.name} ${r.id}`,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='行业名称 / 编码' />
        ),
        cell: ({ row }) => {
          const cat = row.original
          return (
            <div className='flex max-w-[270px] min-w-[210px] items-center gap-2.5'>
              <span className='grid size-8 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
                {extractAvatarChar(cat.name, '业')}
              </span>
              <div className='flex min-w-0 flex-col gap-0.5'>
                <button
                  type='button'
                  onClick={() => openCatDrawer(cat)}
                  className='truncate text-start text-[14px] leading-5 font-medium text-foreground underline-offset-3 hover:text-primary hover:underline'
                >
                  {cat.name}
                </button>
                <div className='truncate font-mono text-xs text-[var(--foreground-muted)]'>
                  {cat.id}
                </div>
              </div>
            </div>
          )
        },
        enableHiding: false,
      },
      {
        accessorKey: 'categoryType',
        header: () => <span>分类性质</span>,
        cell: ({ row }) => (
          <Badge
            variant={
              row.original.categoryType === 'system' ? 'primary' : 'neutral'
            }
            className='whitespace-nowrap'
          >
            {row.original.categoryType === 'system' ? '系统内置' : '自定义分类'}
          </Badge>
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        id: 'complianceWords',
        accessorFn: (r) =>
          r.focusPoints.length +
          r.complianceProhibitions.length +
          r.hotTopicsOk.length +
          r.hotTopicsAvoid.length,
        header: () => <span>四维合规与导向词</span>,
        cell: ({ row }) => {
          const cat = row.original
          const totalWords =
            cat.focusPoints.length +
            cat.complianceProhibitions.length +
            cat.hotTopicsOk.length +
            cat.hotTopicsAvoid.length
          return (
            <HoverCard openDelay={120}>
              <HoverCardTrigger asChild>
                <button
                  type='button'
                  onClick={() => openCatDrawer(cat)}
                  className='border-b border-dashed border-[var(--foreground-muted)]/45 text-[13px] whitespace-nowrap text-[var(--foreground-secondary)] hover:border-primary hover:text-primary'
                >
                  4 类 · 共 <span className='font-mono'>{totalWords}</span> 词
                </button>
              </HoverCardTrigger>
              <HoverCardContent className='w-80 space-y-2 p-3 text-xs'>
                <div>
                  <div className='font-medium text-foreground'>
                    1. 关注重点 ({cat.focusPoints.length})
                  </div>
                  <div className='text-[var(--foreground-secondary)]'>
                    {cat.focusPoints.join('；') || '未配置'}
                  </div>
                </div>
                <div>
                  <div className='font-medium text-[var(--danger-fg)]'>
                    2. 合规禁区 ({cat.complianceProhibitions.length})
                  </div>
                  <div className='text-[var(--foreground-secondary)]'>
                    {cat.complianceProhibitions.join('；') || '未配置'}
                  </div>
                </div>
                <div>
                  <div className='font-medium text-primary'>
                    3. 热点借势 ({cat.hotTopicsOk.length}) / 规避 (
                    {cat.hotTopicsAvoid.length})
                  </div>
                  <div className='text-[var(--foreground-secondary)]'>
                    {cat.hotTopicsOk.join('、') || '无'}
                  </div>
                </div>
              </HoverCardContent>
            </HoverCard>
          )
        },
      },
      {
        accessorKey: 'totalCount',
        header: () => <span>关联模板数</span>,
        cell: ({ row }) => {
          const cat = row.original
          return (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type='button'
                  onClick={() =>
                    void navigate({
                      to: '/content-templates',
                      search: { tab: 'templates', industryId: cat.id },
                    })
                  }
                  className='border-b border-dashed border-primary/40 font-mono text-[13px] whitespace-nowrap text-primary tabular-nums'
                >
                  {cat.totalCount} 个模板
                </button>
              </TooltipTrigger>
              <TooltipContent className='text-xs'>
                标题模板 {cat.titleCount} 个 · 正文模板 {cat.bodyCount} 个
              </TooltipContent>
            </Tooltip>
          )
        },
      },
      {
        accessorKey: 'sort',
        header: () => <div className='text-end'>排序</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <span className='font-mono text-[13px] whitespace-nowrap tabular-nums'>
            {row.original.sort}
          </span>
        ),
      },
      {
        id: 'catState',
        accessorFn: (r) => (r.enabled ? 'enabled' : 'disabled'),
        header: () => <span className='ps-5'>状态</span>,
        meta: { className: 'ps-5!' },
        cell: ({ row }) => (
          <StatusBadge
            tone={row.original.enabled ? 'success' : 'neutral'}
            label={row.original.enabled ? '启用中' : '已停用'}
          />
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
                onClick={() => setLexiconSheetOpen(true)}
              >
                词库
              </Button>
              <Button
                variant='ghost'
                size='xs'
                className='h-7 px-2 font-normal text-[var(--foreground-secondary)] hover:bg-primary/8 hover:text-primary'
                onClick={() => openCatDrawer(cat)}
              >
                编辑
              </Button>
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button variant='ghost' size='icon-xs' aria-label='更多操作'>
                    <MoreHorizontal className='size-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-44'>
                  <DropdownMenuItem onClick={() => openCatDrawer(cat)}>
                    <Edit3 className='size-3.5' />
                    编排四维合规词
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setLexiconSheetOpen(true)}>
                    <BookOpen className='size-3.5' />
                    维护 B/E/D 卖点词库
                  </DropdownMenuItem>
                  {canManage && (
                    <>
                      <DropdownMenuSeparator />
                      {cat.categoryType === 'system' || cat.totalCount > 0 ? (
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
                            {cat.categoryType === 'system'
                              ? '系统内置分类不可删除'
                              : `仍关联 ${cat.totalCount} 个模板，请先解除关联`}
                          </TooltipContent>
                        </Tooltip>
                      ) : (
                        <DropdownMenuItem
                          variant='destructive'
                          onClick={async () => {
                            await templatesAdminService.deleteCategory(cat.id)
                            appMessage.success('自定义行业分类已删除')
                            await loadAll()
                          }}
                        >
                          <Trash2 className='size-3.5' />
                          删除分类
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
    [canManage, loadAll, navigate, openCatDrawer]
  )

  const catTable = useTable({
    features: dataTableFeatures,
    data: categories,
    columns: catColumns,
    initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
  })

  /* ==================== Tab 2: 标题与正文指令模板 7 列单行化 ==================== */
  const allTemplates = useMemo(
    () => [...titleTpls, ...bodyTpls],
    [bodyTpls, titleTpls]
  )

  const tplColumns = useMemo<
    ColumnDef<DataTableFeatures, ArticleTemplateItem>[]
  >(
    () => [
      {
        id: 'tplEntity',
        accessorFn: (r) =>
          `${r.name} ${r.industryName} ${r.template} ${r.body.prompt}`,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='模板名称 / 适用行业' />
        ),
        cell: ({ row }) => {
          const tpl = row.original
          return (
            <div className='flex max-w-[272px] min-w-[210px] items-center gap-2.5'>
              <span className='grid size-8 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
                {tpl.kind === 'title' ? '题' : '文'}
              </span>
              <div className='flex min-w-0 flex-col gap-0.5'>
                <button
                  type='button'
                  onClick={() => openTplDrawer(tpl.kind, tpl)}
                  className='truncate text-start text-[14px] leading-5 font-medium text-foreground underline-offset-3 hover:text-primary hover:underline'
                >
                  {tpl.name}
                </button>
                <div className='truncate text-xs text-[var(--foreground-muted)]'>
                  {tpl.industryName}
                  {tpl.titleDefault || tpl.bodyDefault ? ' · 首选默认' : ''}
                </div>
              </div>
            </div>
          )
        },
        enableHiding: false,
      },
      {
        accessorKey: 'kind',
        header: () => <span>指令类型</span>,
        cell: ({ row }) => (
          <Badge
            variant={row.original.kind === 'title' ? 'primary' : 'info'}
            className='whitespace-nowrap'
          >
            {row.original.kind === 'title' ? '标题公式' : '正文指令'}
          </Badge>
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        accessorKey: 'source',
        header: () => <span>模板来源</span>,
        cell: ({ row }) => {
          const isUser = row.original.source === 'user'
          return (
            <span className='whitespace-nowrap'>
              {isUser ? (
                <Badge variant='warning'>
                  <Lock className='size-3' />
                  客户自建 (@{row.original.ownerUsername})
                </Badge>
              ) : (
                <Badge variant='success'>平台官方</Badge>
              )}
            </span>
          )
        },
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        id: 'slotsSummary',
        accessorFn: (r) => r.placeholderKeys.length,
        header: () => <span>插槽变量</span>,
        cell: ({ row }) => {
          const tpl = row.original
          const hasAddr = tpl.placeholderKeys.includes('地址')
          return (
            <HoverCard openDelay={120}>
              <HoverCardTrigger asChild>
                <span className='cursor-default border-b border-dashed border-[var(--foreground-muted)]/45 text-xs whitespace-nowrap text-[var(--foreground-secondary)]'>
                  <span className='font-mono'>
                    {tpl.placeholderKeys.length}
                  </span>{' '}
                  个变量{hasAddr ? ' · 含{地址}' : ''}
                </span>
              </HoverCardTrigger>
              <HoverCardContent className='w-80 space-y-2 p-3 text-xs'>
                <div className='font-medium text-[var(--foreground-strong)]'>
                  公式 / 指令内容摘要
                </div>
                <div className='line-clamp-3 rounded-[6px] bg-[var(--surface-muted)] p-2 font-mono text-[11px] text-foreground'>
                  {tpl.kind === 'title' ? tpl.template : tpl.body.prompt}
                </div>
                <div className='flex flex-wrap gap-1'>
                  {tpl.placeholderKeys.map((k) => (
                    <Badge
                      key={k}
                      variant={k === '地址' ? 'warning' : 'neutral'}
                    >
                      {`{${k}}`}
                    </Badge>
                  ))}
                </div>
              </HoverCardContent>
            </HoverCard>
          )
        },
      },
      {
        id: 'scenesText',
        accessorFn: (r) => r.scenes.join(' / '),
        header: () => <span>适用场景</span>,
        cell: ({ row }) => (
          <span className='text-xs whitespace-nowrap text-[var(--foreground-secondary)]'>
            {row.original.scenes.join(' / ')}
          </span>
        ),
      },
      {
        id: 'tplState',
        accessorFn: (r) => (r.enabled ? 'enabled' : 'disabled'),
        header: () => <span>状态</span>,
        cell: ({ row }) => (
          <StatusBadge
            tone={row.original.enabled ? 'success' : 'neutral'}
            label={row.original.enabled ? '启用中' : '已停用'}
          />
        ),
      },
      {
        id: 'industryFilter',
        accessorKey: 'industryId',
        header: () => <span>所属行业</span>,
        cell: ({ row }) => <span>{row.original.industryName}</span>,
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        id: 'actions',
        header: () => <div className='text-end'>操作</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const tpl = row.original
          const isUser = tpl.source === 'user'
          return (
            <div className='flex items-center justify-end gap-0.5 whitespace-nowrap'>
              <Button
                variant='ghost'
                size='xs'
                className='h-7 px-2 font-normal text-[var(--foreground-secondary)] hover:bg-primary/8 hover:text-primary'
                onClick={() => openTplDrawer(tpl.kind, tpl)}
              >
                {isUser ? '检视' : '编辑'}
              </Button>
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button variant='ghost' size='icon-xs' aria-label='模板操作'>
                    <MoreHorizontal className='size-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-44'>
                  <DropdownMenuItem
                    onClick={() => openTplDrawer(tpl.kind, tpl)}
                  >
                    {isUser ? (
                      <>
                        <Eye className='size-3.5' />
                        只读检视私有模板
                      </>
                    ) : (
                      <>
                        <Edit3 className='size-3.5' />
                        编辑指令与插槽
                      </>
                    )}
                  </DropdownMenuItem>
                  {tpl.kind === 'title' && (
                    <DropdownMenuItem onClick={() => setComboPreviewTpl(tpl)}>
                      <Sparkles className='size-3.5' />
                      标题组合引擎试算
                    </DropdownMenuItem>
                  )}
                  {canManage && !isUser && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        variant='destructive'
                        onClick={async () => {
                          await templatesAdminService.deleteArticleTemplate(
                            tpl.id
                          )
                          appMessage.success('官方模板已删除')
                          await loadAll()
                        }}
                      >
                        <Trash2 className='size-3.5' />
                        删除模板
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
    [canManage, loadAll, openTplDrawer]
  )

  const tplTable = useTable({
    features: dataTableFeatures,
    data: allTemplates,
    columns: tplColumns,
    initialState: {
      pagination: { pageIndex: 0, pageSize: 10 },
      columnVisibility: { industryFilter: false },
    },
  })

  useEffect(() => {
    const indCol = tplTable.getColumn('industryFilter')
    if (indCol) {
      indCol.setFilterValue(search.industryId ? [search.industryId] : undefined)
    }
    const kindCol = tplTable.getColumn('kind')
    if (kindCol && (search.tab === 'title' || search.tab === 'body')) {
      kindCol.setFilterValue([search.tab])
    }
  }, [search.industryId, search.tab, tplTable])

  /* ==================== Tab 3: 全网热点源编排 6 列单行化 ==================== */
  const hotColumns = useMemo<
    ColumnDef<DataTableFeatures, AdminHotTopicSource>[]
  >(
    () => [
      {
        id: 'hotEntity',
        accessorFn: (r) => `${r.name} ${r.source}`,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='热点榜单信源 / 标识' />
        ),
        cell: ({ row }) => {
          const src = row.original
          return (
            <div className='flex items-center gap-2.5'>
              <span className='grid size-8 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
                {extractAvatarChar(src.name, '榜')}
              </span>
              <div className='flex flex-col gap-0.5'>
                <span className='text-[14px] leading-5 font-medium text-foreground'>
                  {src.name}
                </span>
                <span className='font-mono text-xs text-[var(--foreground-muted)]'>
                  {src.source}
                </span>
              </div>
            </div>
          )
        },
        enableHiding: false,
      },
      {
        id: 'sourceKind',
        accessorFn: (r) => (r.isNative ? 'native' : 'custom'),
        header: () => <span>抓取模式</span>,
        cell: ({ row }) => (
          <Badge
            variant={row.original.isNative ? 'primary' : 'info'}
            className='whitespace-nowrap'
          >
            {row.original.isNative ? '内置直连源' : '自定义 JSON'}
          </Badge>
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        accessorKey: 'lastItemCount',
        header: () => <div className='text-end'>上次采集 / 过滤</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const src = row.original
          return (
            <HoverCard openDelay={120}>
              <HoverCardTrigger asChild>
                <span className='cursor-default border-b border-dashed border-[var(--foreground-muted)]/40 font-mono text-[13px] whitespace-nowrap tabular-nums'>
                  {src.lastItemCount} 条
                  {src.lastBlockedCount > 0 ? ` (拦 ${src.lastBlockedCount})` : ''}
                </span>
              </HoverCardTrigger>
              <HoverCardContent align='end' className='w-64 p-3 text-xs'>
                <div className='font-medium text-[var(--foreground-strong)]'>
                  采集接入端点
                </div>
                <div className='mt-1 break-all font-mono text-[11px] text-[var(--foreground-secondary)]'>
                  {src.isNative ? src.nativeEndpointHint : src.customUrl}
                </div>
              </HoverCardContent>
            </HoverCard>
          )
        },
      },
      {
        accessorKey: 'lastSuccessAt',
        header: () => <span className='ps-5'>最近成功采集</span>,
        meta: { className: 'ps-5!' },
        cell: ({ row }) => (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className='cursor-default text-[13px] whitespace-nowrap text-[var(--foreground-tertiary)]'>
                {formatRelativeTime(row.original.lastSuccessAt)}
              </span>
            </TooltipTrigger>
            <TooltipContent className='text-xs'>
              {row.original.lastSuccessAt || '尚未采集'} · 耗时{' '}
              {row.original.lastDurationMs}ms
            </TooltipContent>
          </Tooltip>
        ),
      },
      {
        id: 'hotState',
        accessorFn: (r) => (r.enabled ? 'enabled' : 'disabled'),
        header: () => <span>启用状态</span>,
        cell: ({ row }) => {
          const src = row.original
          return (
            <Switch
              checked={src.enabled}
              disabled={!canHotspot}
              onCheckedChange={async (checked) => {
                await pluginsAdminService.updateHotTopicSource(src.source, {
                  enabled: checked,
                })
                appMessage.success(
                  `${src.name} 已${checked ? '启用' : '停用'}`
                )
                await loadAll()
              }}
            />
          )
        },
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        id: 'actions',
        header: () => <div className='text-end'>操作</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const src = row.original
          return (
            <div className='flex items-center justify-end gap-0.5 whitespace-nowrap'>
              <Button
                variant='ghost'
                size='xs'
                className='h-7 px-2 font-normal text-[var(--foreground-secondary)] hover:bg-primary/8 hover:text-primary'
                onClick={async () => {
                  try {
                    const res = await pluginsAdminService.testHotTopicSource(
                      src.source
                    )
                    setProbeResult(res)
                  } catch (err) {
                    notifyAdminError(err, '探测热点信源失败')
                  }
                }}
              >
                探测
              </Button>
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button variant='ghost' size='icon-xs' aria-label='信源操作'>
                    <MoreHorizontal className='size-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-44'>
                  <DropdownMenuItem
                    onClick={async () => {
                      const res = await pluginsAdminService.testHotTopicSource(
                        src.source
                      )
                      setProbeResult(res)
                    }}
                  >
                    <Play className='size-3.5' />
                    实时探测 Top 5 榜单
                  </DropdownMenuItem>
                  {!src.isNative && canHotspot && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        variant='destructive'
                        onClick={async () => {
                          await pluginsAdminService.deleteCustomHotTopicSource(
                            src.source
                          )
                          appMessage.success('自定义热点信源已删除')
                          await loadAll()
                        }}
                      >
                        <Trash2 className='size-3.5' />
                        删除自定义信源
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
    [canHotspot, loadAll]
  )

  const hotTable = useTable({
    features: dataTableFeatures,
    data: hotSources,
    columns: hotColumns,
    initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
  })

  return (
    <>
      <TopBar
        section='商业化与 AI 底座'
        title='词库与指令模板'
        onRefresh={() => void loadAll()}
      />

      <Main>
        <Tabs
          value={activeTab}
          onValueChange={(v) =>
            void navigate({
              to: '/content-templates',
              search: {
                tab: v as NormalizedTab,
                industryId:
                  v === 'templates' ? search.industryId : undefined,
              },
              replace: true,
            })
          }
          className='gap-3.5'
        >
          <div className='border-b border-[var(--row-border)] pb-0.5'>
            <TabsList variant='underline' className='w-auto border-b-0'>
              <TabsTrigger value='categories'>行业词库分类</TabsTrigger>
              <TabsTrigger value='templates'>标题与正文指令模板</TabsTrigger>
              <TabsTrigger value='hotspot'>全网热点源编排</TabsTrigger>
            </TabsList>
          </div>

          {/* Tab 1: 行业词库分类 */}
          <TabsContent value='categories' className='space-y-3.5'>
            <DataTableFilterCard
              table={catTable}
              searchKey='catEntity'
              searchPlaceholder='搜索行业分类名称或编码...'
              extraLeft={
                <DataTableFacetedFilter
                  column={catTable.getColumn('categoryType')}
                  title='分类性质'
                  options={[
                    { label: '系统内置', value: 'system' },
                    { label: '自定义分类', value: 'custom' },
                  ]}
                />
              }
              statusTabs={{
                columnId: 'catState',
                allValue: 'all',
                options: [
                  { value: 'all', label: '全部', count: categories.length },
                  {
                    value: 'enabled',
                    label: '启用中',
                    count: categories.filter((c) => c.enabled).length,
                    dotColor: 'var(--success)',
                  },
                  {
                    value: 'disabled',
                    label: '已停用',
                    count: categories.filter((c) => !c.enabled).length,
                    dotColor: 'var(--g-400)',
                  },
                ],
              }}
            />

            <DataTablePanel
              table={catTable}
              entityLabel='个行业指令分类'
              onRefresh={() => void loadAll()}
              columnLabels={{
                categoryType: '分类性质',
                complianceWords: '四维合规与导向词',
                totalCount: '关联模板数',
                sort: '排序',
                catState: '状态',
              }}
              actions={
                <>
                  {canManage && (
                    <Button size='sm' onClick={() => openCatDrawer()}>
                      <Plus className='size-3.5' />
                      新建行业分类
                    </Button>
                  )}
                  <Button
                    variant='outline'
                    size='sm'
                    onClick={() => setLexiconSheetOpen(true)}
                  >
                    <BookOpen className='size-3.5' />
                    全局 B/E/D 卖点词库
                  </Button>
                </>
              }
            />
          </TabsContent>

          {/* Tab 2: 标题与正文指令模板 */}
          <TabsContent value='templates' className='space-y-3.5'>
            <DataTableFilterCard
              table={tplTable}
              searchKey='tplEntity'
              searchPlaceholder='搜索模板名称、行业或提示词内容...'
              hasExtraFilter={Boolean(search.industryId)}
              onResetExtra={() =>
                void navigate({
                  to: '/content-templates',
                  search: { tab: 'templates' },
                  replace: true,
                })
              }
              extraLeft={
                <>
                  <DataTableFacetedFilter
                    column={tplTable.getColumn('industryFilter')}
                    title='适用行业'
                    options={categories.map((c) => ({
                      label: c.name,
                      value: c.id,
                    }))}
                  />
                  <DataTableFacetedFilter
                    column={tplTable.getColumn('source')}
                    title='模板来源'
                    options={[
                      { label: '平台官方', value: 'system' },
                      { label: '客户自建', value: 'user' },
                    ]}
                  />
                </>
              }
              statusTabs={{
                columnId: 'kind',
                allValue: 'all',
                options: [
                  { value: 'all', label: '全部', count: allTemplates.length },
                  {
                    value: 'title',
                    label: '标题公式',
                    count: titleTpls.length,
                    dotColor: 'var(--primary)',
                  },
                  {
                    value: 'body',
                    label: '正文指令',
                    count: bodyTpls.length,
                    dotColor: 'var(--info)',
                  },
                ],
              }}
            />

            <DataTablePanel
              table={tplTable}
              entityLabel='套指令模板'
              onRefresh={() => void loadAll()}
              columnLabels={{
                kind: '指令类型',
                source: '模板来源',
                slotsSummary: '插槽变量',
                scenesText: '适用场景',
                tplState: '状态',
                industryFilter: '所属行业',
              }}
              actions={
                canManage && (
                  <>
                    <Button size='sm' onClick={() => openTplDrawer('title')}>
                      <Plus className='size-3.5' />
                      新建标题公式
                    </Button>
                    <Button
                      variant='outline'
                      size='sm'
                      onClick={() => openTplDrawer('body')}
                    >
                      <Plus className='size-3.5' />
                      新建正文指令
                    </Button>
                  </>
                )
              }
            />
          </TabsContent>

          {/* Tab 3: 全网热点源编排 */}
          <TabsContent value='hotspot' className='space-y-3.5'>
            <DataTableFilterCard
              table={hotTable}
              searchKey='hotEntity'
              searchPlaceholder='搜索热点榜单名称或唯一标识...'
              extraLeft={
                <DataTableFacetedFilter
                  column={hotTable.getColumn('sourceKind')}
                  title='抓取模式'
                  options={[
                    { label: '内置直连源', value: 'native' },
                    { label: '自定义 JSON', value: 'custom' },
                  ]}
                />
              }
              statusTabs={{
                columnId: 'hotState',
                allValue: 'all',
                options: [
                  { value: 'all', label: '全部', count: hotSources.length },
                  {
                    value: 'enabled',
                    label: '采集中',
                    count: hotSources.filter((s) => s.enabled).length,
                    dotColor: 'var(--success)',
                  },
                  {
                    value: 'disabled',
                    label: '已停用',
                    count: hotSources.filter((s) => !s.enabled).length,
                    dotColor: 'var(--g-400)',
                  },
                ],
              }}
            />

            <DataTablePanel
              table={hotTable}
              entityLabel='个全网热点信源'
              onRefresh={() => void loadAll()}
              columnLabels={{
                sourceKind: '抓取模式',
                lastItemCount: '上次采集 / 过滤',
                lastSuccessAt: '最近成功采集',
                hotState: '启用状态',
              }}
              actions={
                <>
                  {canHotspot && (
                    <Button
                      size='sm'
                      loading={crawlingAll}
                      onClick={async () => {
                        setCrawlingAll(true)
                        try {
                          const r =
                            await pluginsAdminService.crawlAllHotTopics()
                          appMessage.success(
                            `已抓取 ${r.crawledSources} 个启用信源，入库 ${r.totalItems} 条热点（敏感词过滤 ${r.blockedItems} 条）`
                          )
                          await loadAll()
                        } catch (err) {
                          notifyAdminError(err, '全量抓榜失败')
                        } finally {
                          setCrawlingAll(false)
                        }
                      }}
                    >
                      <RefreshCw className='size-3.5' />
                      立即全量采集
                    </Button>
                  )}
                  {canHotspot && (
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
                      接入自定义信源
                    </Button>
                  )}
                  <Button
                    variant='outline'
                    size='sm'
                    onClick={() => setHotRiskSheetOpen(true)}
                  >
                    <ShieldAlert className='size-3.5' />
                    风控黑名单与采集日志
                  </Button>
                </>
              }
            />
          </TabsContent>
        </Tabs>
      </Main>

      {/* 720px 全局 B/E/D 卖点词库与标题前后缀抽屉 */}
      <Sheet open={lexiconSheetOpen} onOpenChange={setLexiconSheetOpen}>
        <SheetContent size='lg'>
          <SheetHeader>
            <SheetTitle>全局关键词策略与分行业卖点词库</SheetTitle>
            <SheetDescription>
              统一配置新开户企业默认商业词 B、转化疑问词 E、标题前后缀，以及分行业专业卖点词 D。
            </SheetDescription>
          </SheetHeader>
          <div className='flex-1 space-y-5 overflow-y-auto p-5'>
            <div className='space-y-3 rounded-[10px] border border-[var(--surface-border)] p-4'>
              <div className='flex items-center justify-between'>
                <span className='text-[13px] font-medium text-[var(--foreground-strong)]'>
                  1. 全局默认商业词 B / 转化后缀词 E / 标题修饰词
                </span>
                {canManage && (
                  <Button
                    size='xs'
                    onClick={async () => {
                      await templatesAdminService.updateKeywordDefaults(
                        kwDefaults
                      )
                      appMessage.success('全局默认词库已保存')
                    }}
                  >
                    <Save className='size-3.5' />
                    保存全局词库
                  </Button>
                )}
              </div>
              <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
                <div className='space-y-1.5'>
                  <Label>B 列：商业模式与厂家身份词</Label>
                  <TagInput
                    value={kwDefaults.B}
                    onChange={(next) =>
                      setKwDefaults((p) => ({ ...p, B: next }))
                    }
                    maxTags={30}
                  />
                </div>
                <div className='space-y-1.5'>
                  <Label>E 列：高意图采购疑问与转化词</Label>
                  <TagInput
                    value={kwDefaults.E}
                    onChange={(next) =>
                      setKwDefaults((p) => ({ ...p, E: next }))
                    }
                    maxTags={30}
                  />
                </div>
                <div className='space-y-1.5'>
                  <Label>标题前缀池 ({`{前缀修饰词}`})</Label>
                  <TagInput
                    value={kwDefaults.titlePrefix}
                    onChange={(next) =>
                      setKwDefaults((p) => ({ ...p, titlePrefix: next }))
                    }
                  />
                </div>
                <div className='space-y-1.5'>
                  <Label>标题后缀池 ({`{后缀修饰词}`})</Label>
                  <TagInput
                    value={kwDefaults.titleSuffix}
                    onChange={(next) =>
                      setKwDefaults((p) => ({ ...p, titleSuffix: next }))
                    }
                  />
                </div>
              </div>
            </div>

            <div className='space-y-3 rounded-[10px] border border-[var(--surface-border)] p-4'>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <span className='text-[13px] font-medium text-[var(--foreground-strong)]'>
                  2. 分行业 D 列技术卖点词库
                </span>
                <div className='flex items-center gap-2'>
                  <Select
                    value={String(currentInd?.id || '')}
                    onValueChange={(v) => setSelectedIndId(Number(v))}
                  >
                    <SelectTrigger size='sm' className='w-48'>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {industries.map((ind) => (
                        <SelectItem key={ind.id} value={String(ind.id)}>
                          {ind.industry} ({ind.words.length}词)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {canManage && (
                    <Button
                      variant='outline'
                      size='xs'
                      onClick={() => setNewIndOpen(true)}
                    >
                      <Plus className='size-3' />
                      新增行业
                    </Button>
                  )}
                </div>
              </div>

              {currentInd && (
                <>
                  <TagInput
                    value={currentInd.words}
                    onChange={(nextWords) =>
                      setIndustries((prev) =>
                        prev.map((i) =>
                          i.id === currentInd.id
                            ? { ...i, words: nextWords }
                            : i
                        )
                      )
                    }
                    maxTags={60}
                  />
                  {canManage && (
                    <div className='flex justify-end'>
                      <Button
                        size='xs'
                        onClick={async () => {
                          await templatesAdminService.saveIndustry(currentInd)
                          appMessage.success(
                            `行业「${currentInd.industry}」卖点词已保存`
                          )
                          await loadAll()
                        }}
                      >
                        <Save className='size-3.5' />
                        保存当前行业词
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* 720px 标题 / 正文指令编辑器抽屉（严格保留 {地址} 保护校验） */}
      <Sheet open={tplSheetOpen} onOpenChange={setTplSheetOpen}>
        <SheetContent size='lg'>
          <SheetHeader>
            <SheetTitle>
              {isReadOnlyUserTpl
                ? `只读检视客户自建模板 · ${editingTpl?.name}`
                : editingTpl
                  ? `编辑官方${tplKind === 'title' ? '标题' : '正文'}指令模板`
                  : `新建官方${tplKind === 'title' ? '标题' : '正文'}指令模板`}
            </SheetTitle>
            <SheetDescription>
              {tplKind === 'title'
                ? '校验 16 个标准占位符且必含 {C} 或 {C1} 核心词，内置保护 {地址} 占位符。'
                : '校验 22 个标准占位符、20 种写作语态与结构化反幻觉合规约束。'}
            </SheetDescription>
          </SheetHeader>

          <div className='flex-1 space-y-4 overflow-y-auto p-5'>
            {isReadOnlyUserTpl && (
              <Alert variant='warning' className='py-2.5'>
                <StatusIcon tone='warning' size={16} />
                <AlertDescription className='mt-0 text-xs'>
                  该模板由企业客户 @{editingTpl?.ownerUsername}{' '}
                  自主创建，总管理后台严格执行只读保护，不可修改或删除客户私有资产。
                </AlertDescription>
              </Alert>
            )}

            <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2'>
              <div className='space-y-1.5'>
                <Label>适用行业分类</Label>
                <Select
                  value={tpIndustryId}
                  disabled={isReadOnlyUserTpl}
                  onValueChange={setTpIndustryId}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className='space-y-1.5'>
                <Label>模板名称</Label>
                <Input
                  value={tpName}
                  disabled={isReadOnlyUserTpl}
                  onChange={(e) => setTpName(e.target.value)}
                />
              </div>
            </div>

            <div className='space-y-1.5'>
              <Label>适用发布场景</Label>
              <div className='flex flex-wrap gap-2'>
                {INSTRUCTION_SCENES.map((sc) => (
                  <CheckableTag
                    key={sc}
                    checked={tpScenes.includes(sc)}
                    onCheckedChange={(checked) => {
                      if (isReadOnlyUserTpl) return
                      setTpScenes((prev) =>
                        checked ? [...prev, sc] : prev.filter((x) => x !== sc)
                      )
                    }}
                  >
                    {sc}
                  </CheckableTag>
                ))}
              </div>
            </div>

            {tplKind === 'title' ? (
              <div className='space-y-2'>
                <Label>
                  标题组合公式（必含 <code className='font-mono'>{`{C}`}</code>{' '}
                  或 <code className='font-mono'>{`{C1}`}</code>）
                </Label>
                <PromptSlotEditor
                  value={tpTitleFormula}
                  onChange={(v) => !isReadOnlyUserTpl && setTpTitleFormula(v)}
                  slots={TITLE_SLOTS}
                  minRows={3}
                />
              </div>
            ) : (
              <>
                {selectedCatForBody && (
                  <div className='rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-3 text-xs'>
                    <div className='font-medium text-foreground'>
                      所属行业「{selectedCatForBody.name}」自动注入合规上下文：
                    </div>
                    <div className='mt-1 text-[var(--foreground-secondary)]'>
                      · 关注重点：
                      {selectedCatForBody.focusPoints.join('、') || '无'}
                    </div>
                    <div className='mt-0.5 text-[var(--warning-fg)]'>
                      · 合规禁区：
                      {selectedCatForBody.complianceProhibitions.join('、') ||
                        '无'}
                    </div>
                  </div>
                )}

                <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2'>
                  <div className='space-y-1.5'>
                    <Label>写作语态风格</Label>
                    <Select
                      value={tpStyleCode}
                      disabled={isReadOnlyUserTpl}
                      onValueChange={setTpStyleCode}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {WRITING_STYLE_ITEMS.map((st) => (
                          <SelectItem key={st.code} value={st.code}>
                            {st.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className='space-y-1.5'>
                    <Label>目标正文字数区间</Label>
                    <Input
                      value={tpLength}
                      disabled={isReadOnlyUserTpl}
                      onChange={(e) => setTpLength(e.target.value)}
                      placeholder='1200-1800'
                      className='font-mono'
                    />
                  </div>
                </div>

                <div className='space-y-2'>
                  <Label>正文生成提示词指令</Label>
                  <PromptSlotEditor
                    value={tpBodyPrompt}
                    onChange={(v) => !isReadOnlyUserTpl && setTpBodyPrompt(v)}
                    slots={BODY_SLOTS}
                    minRows={5}
                  />
                </div>

                <div className='grid grid-cols-1 gap-2 rounded-[10px] border border-[var(--surface-border)] p-3.5 text-xs sm:grid-cols-2'>
                  {[
                    {
                      label: '禁止编造未经核实的事实案例',
                      val: tpForbidFake,
                      set: setTpForbidFake,
                    },
                    {
                      label: '禁止使用“第一/顶级”绝对化排名',
                      val: tpForbidRank,
                      set: setTpForbidRank,
                    },
                    {
                      label: '禁用空洞口号式纯清单体',
                      val: tpForbidListicle,
                      set: setTpForbidListicle,
                    },
                    {
                      label: '禁止正文硬塞手机号与微信号',
                      val: tpForbidContact,
                      set: setTpForbidContact,
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className='flex items-center justify-between rounded-[6px] bg-[var(--surface-muted)] px-3 py-2'
                    >
                      <span>{item.label}</span>
                      <Switch
                        checked={item.val}
                        disabled={isReadOnlyUserTpl}
                        onCheckedChange={item.set}
                      />
                    </div>
                  ))}
                </div>
              </>
            )}

            {!liveValidation.ok && (
              <Alert variant='danger' className='py-2'>
                <StatusIcon tone='danger' size={15} />
                <AlertDescription className='mt-0 text-xs'>
                  占位符校验提示：{liveValidation.message}
                </AlertDescription>
              </Alert>
            )}

            {!isReadOnlyUserTpl && (
              <div className='flex items-center justify-between rounded-[8px] border border-[var(--row-border)] px-3.5 py-2.5 text-xs'>
                <label className='flex items-center gap-2'>
                  <Switch
                    checked={tpIsDefault}
                    onCheckedChange={setTpIsDefault}
                  />
                  <span>设为该行业首选默认模板</span>
                </label>
                <label className='flex items-center gap-2'>
                  <span>启用模板</span>
                  <Switch checked={tpEnabled} onCheckedChange={setTpEnabled} />
                </label>
              </div>
            )}
          </div>

          <SheetFooter>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setTplSheetOpen(false)}
            >
              关闭
            </Button>
            {!isReadOnlyUserTpl && canManage && (
              <Button size='sm' onClick={() => void handleSaveTemplate()}>
                保存官方模板
              </Button>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* 720px 指令分类四维合规词抽屉 */}
      <Sheet open={catSheetOpen} onOpenChange={setCatSheetOpen}>
        <SheetContent size='lg'>
          <SheetHeader>
            <SheetTitle>
              {editingCat
                ? `编排行业合规与导向词 · ${editingCat.name}`
                : '新建行业词库分类'}
            </SheetTitle>
            <SheetDescription>
              分类下的关注重点与合规禁区将自动注入该行业所有文章生成任务。
            </SheetDescription>
          </SheetHeader>
          <div className='flex-1 space-y-4 overflow-y-auto p-5'>
            <div className='grid grid-cols-2 gap-3.5'>
              <div className='space-y-1.5'>
                <Label>行业分类名称</Label>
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
            <div className='space-y-1.5'>
              <Label>1. 行业写作关注重点（对应 {`{行业关注重点}`}）</Label>
              <TagInput value={catFocus} onChange={setCatFocus} maxTags={20} />
            </div>
            <div className='space-y-1.5'>
              <Label>2. 广告法与行业监管合规禁区（对应 {`{合规禁区}`}）</Label>
              <TagInput
                value={catProhib}
                onChange={setCatProhib}
                maxTags={20}
              />
            </div>
            <div className='space-y-1.5'>
              <Label>3. 热点雷达优先借势话题方向</Label>
              <TagInput value={catHotOk} onChange={setCatHotOk} maxTags={20} />
            </div>
            <div className='space-y-1.5'>
              <Label>4. 热点雷达敏感规避舆情词</Label>
              <TagInput
                value={catHotAvoid}
                onChange={setCatHotAvoid}
                maxTags={20}
              />
            </div>
          </div>
          <SheetFooter>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setCatSheetOpen(false)}
            >
              取消
            </Button>
            {canManage && (
              <Button
                size='sm'
                onClick={async () => {
                  await templatesAdminService.saveCategory(
                    {
                      name: catName,
                      sort: catSort,
                      focusPoints: catFocus,
                      complianceProhibitions: catProhib,
                      hotTopicsOk: catHotOk,
                      hotTopicsAvoid: catHotAvoid,
                    },
                    editingCat?.id
                  )
                  appMessage.success('行业分类配置已保存')
                  setCatSheetOpen(false)
                  await loadAll()
                }}
              >
                保存分类配置
              </Button>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* 热点风控黑名单与采集日志抽屉 */}
      <Sheet open={hotRiskSheetOpen} onOpenChange={setHotRiskSheetOpen}>
        <SheetContent size='lg'>
          <SheetHeader>
            <SheetTitle>热点雷达全局黑名单与采集日志</SheetTitle>
            <SheetDescription>
              配置全网敏感话题屏蔽词库与单客户每日 AI 借势匹配频控参数。
            </SheetDescription>
          </SheetHeader>
          <div className='flex-1 space-y-4 overflow-y-auto p-5'>
            <div className='space-y-3 rounded-[10px] border border-[var(--surface-border)] p-4'>
              <div className='space-y-1.5'>
                <Label>全网话题过滤黑名单词库（命中即自动屏蔽）</Label>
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
                      appMessage.success('热点风控参数已保存')
                    }}
                  >
                    <Save className='size-3.5' />
                    保存风控设置
                  </Button>
                </div>
              )}
            </div>

            <div className='space-y-2 rounded-[10px] border border-[var(--surface-border)] p-4'>
              <div className='text-[13px] font-medium text-[var(--foreground-strong)]'>
                最近采集批次记录
              </div>
              <div className='divide-y divide-[var(--row-border)] text-xs'>
                {hotLogs.slice(0, 8).map((lg) => (
                  <div
                    key={lg.id}
                    className='flex items-center justify-between py-2'
                  >
                    <span className='font-medium text-foreground'>
                      {lg.sourceName}
                    </span>
                    <span className='font-mono text-[var(--foreground-secondary)] tabular-nums'>
                      入库 {lg.itemCount} 条 · {lg.durationMs}ms
                    </span>
                    <StatusBadge
                      tone={lg.ok ? 'success' : 'danger'}
                      label={lg.ok ? lg.createdAt.slice(11) : '采集异常'}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* 360px 单源实时探测 Top 5 预览抽屉 */}
      <Sheet
        open={Boolean(probeResult)}
        onOpenChange={(op) => !op && setProbeResult(null)}
      >
        <SheetContent size='md'>
          <SheetHeader>
            <SheetTitle>热点信源 Top 5 实时预览 · {probeResult?.name}</SheetTitle>
            <SheetDescription className='font-mono'>
              耗时 {probeResult?.durationMs}ms · 解析 {probeResult?.totalCount}{' '}
              条（敏感词过滤 {probeResult?.blockedCount} 条）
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
                      热度 {item.hotText || '—'}
                    </span>
                  </div>
                  <div className='mt-1.5 leading-5 font-medium text-foreground'>
                    {item.title}
                  </div>
                  {item.isBlocked && (
                    <div className='mt-1 text-[11px] text-[var(--danger-fg)]'>
                      命中全局风控黑名单，已自动拦截不进入推荐池
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* 360px 标题组合引擎实时试算抽屉 */}
      <Sheet
        open={Boolean(comboPreviewTpl)}
        onOpenChange={(op) => !op && setComboPreviewTpl(null)}
      >
        <SheetContent size='md'>
          <SheetHeader>
            <SheetTitle>标题组合引擎试算预览</SheetTitle>
            <SheetDescription>{comboPreviewTpl?.name}</SheetDescription>
          </SheetHeader>
          {comboPreviewTpl && (
            <div className='flex-1 space-y-3 overflow-y-auto p-5 text-xs'>
              <div className='rounded-[8px] bg-[var(--surface-muted)] p-3 font-mono text-foreground'>
                公式：{comboPreviewTpl.template}
              </div>
              <div className='font-medium text-[var(--foreground-strong)]'>
                带入样本企业（恒泰数控 · 杭州萧山）实时展开结果：
              </div>
              {[
                ['杭州', '源头厂家', '五轴加工中心', '主轴刚性', '选型指南'],
                ['华东', '精密智造', '车铣复合机床', '热补偿精度', '参数报价'],
                ['浙江', '非标定制', '龙门铣削中心', '出厂试切验收', '现场实测'],
              ].map(([a, b, c, d, e], idx) => {
                const rendered = comboPreviewTpl.template
                  .replace(
                    /\{前缀修饰词\}/g,
                    kwDefaults.titlePrefix[idx] || ''
                  )
                  .replace(
                    /\{后缀修饰词\}/g,
                    kwDefaults.titleSuffix[idx] || ''
                  )
                  .replace(/\{A\}/g, a!)
                  .replace(/\{B\}/g, b!)
                  .replace(/\{C\}|\{C1\}/g, c!)
                  .replace(/\{D\}/g, d!)
                  .replace(/\{E\}/g, e!)
                  .replace(/\{当前年份\}/g, '2027')
                  .replace(/\{客户简称\}/g, '恒泰数控')
                  .replace(/\{地址\}/g, '浙江杭州萧山经开区')
                return (
                  <div
                    key={idx}
                    className='rounded-[8px] border border-[var(--surface-border)] p-3 leading-5 text-foreground'
                  >
                    <Badge variant='primary' className='mb-1'>
                      样本 #{idx + 1}
                    </Badge>
                    <div>{rendered}</div>
                  </div>
                )
              })}
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* 新增行业 D 词库弹窗 */}
      <Dialog open={newIndOpen} onOpenChange={setNewIndOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>新增行业 D 列卖点词库</DialogTitle>
          </DialogHeader>
          <div className='space-y-2'>
            <Label>行业名称</Label>
            <Input
              value={newIndName}
              onChange={(e) => setNewIndName(e.target.value)}
              placeholder='例如：新能源储能与光伏装备'
            />
          </div>
          <DialogFooter>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setNewIndOpen(false)}
            >
              取消
            </Button>
            <Button
              size='sm'
              onClick={async () => {
                const created = await templatesAdminService.saveIndustry({
                  industry: newIndName,
                  words: ['转换效率', '循环寿命', '安全防护等级'],
                })
                setSelectedIndId(created.id)
                setNewIndName('')
                setNewIndOpen(false)
                await loadAll()
              }}
            >
              创建行业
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
                placeholder='中国机床工业快讯榜'
              />
            </div>
            <div className='space-y-1.5'>
              <Label>JSON 榜单接口地址</Label>
              <Input
                value={srcUrl}
                onChange={(e) => setSrcUrl(e.target.value)}
                placeholder='https://api.example.com/hot-topics.json'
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
                  appMessage.success('自定义热点信源已接入')
                  setSrcModalOpen(false)
                  await loadAll()
                } catch (err) {
                  notifyAdminError(err, '接入自定义热点源失败')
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
