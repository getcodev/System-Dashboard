import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  Edit3,
  Eye,
  Info,
  Lock,
  Plus,
  Save,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react'
import {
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
import {
  notifyAdminError,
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
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card'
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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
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
      ? '受业务边界红线保护占位符（关联 company-profile 企业地址，严禁移除）'
      : undefined,
}))

const BODY_SLOTS: PromptSlotItem[] = BODY_PLACEHOLDER_LIST.map((k) => ({
  token: `{${k}}`,
  guarded: k === '地址',
  guardReason:
    k === '地址'
      ? '受业务边界红线保护占位符（关联 company-profile 企业地址，严禁移除）'
      : undefined,
}))

export function ContentTemplatesHub() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/content-templates/' })
  const canManage = useHasAdminPerm('system:article-template:manage')

  const activeTab = search.tab || 'industry'
  const industryFilter = search.industryId || 'all'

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
  const [sourceFilter, setSourceFilter] = useState<'all' | 'system' | 'user'>(
    'all'
  )

  // Industry Modal
  const [newIndOpen, setNewIndOpen] = useState(false)
  const [newIndName, setNewIndName] = useState('')

  // Global Title Prefix/Suffix Modal
  const [modifierModalOpen, setModifierModalOpen] = useState(false)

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
      const [kd, inds, cats, tList, bList] = await Promise.all([
        templatesAdminService.getKeywordDefaults(),
        templatesAdminService.listIndustries(),
        templatesAdminService.listCategories(),
        templatesAdminService.listArticleTemplates('title', {
          industryId: industryFilter === 'all' ? undefined : industryFilter,
          source: sourceFilter === 'all' ? undefined : sourceFilter,
        }),
        templatesAdminService.listArticleTemplates('body', {
          industryId: industryFilter === 'all' ? undefined : industryFilter,
          source: sourceFilter === 'all' ? undefined : sourceFilter,
        }),
      ])
      setKwDefaults(kd)
      setIndustries(inds)
      if (inds.length > 0 && !inds.some((i) => i.id === selectedIndId)) {
        setSelectedIndId(inds[0]!.id)
      }
      setCategories(cats)
      setTitleTpls(tList)
      setBodyTpls(bList)
    } catch (err) {
      notifyAdminError(err, '加载词库与指令模板失败')
    }
  }, [industryFilter, selectedIndId, sourceFilter])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  const currentInd =
    industries.find((i) => i.id === selectedIndId) || industries[0] || null

  const openCatDrawer = (cat?: InstructionCategoryItem) => {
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
  }

  const openTplDrawer = (kind: 'title' | 'body', item?: ArticleTemplateItem) => {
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
        industryFilter !== 'all'
          ? industryFilter
          : categories[0]?.id || 'ind_machinery'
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
  }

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
      notifyAdminError(err, '指令模板占位符白名单或只读契约校验未通过')
    }
  }

  return (
    <>
      <TopBar
        section='商业化与 AI 底座'
        title='词库与指令模板'
        onRefresh={() => void loadAll()}
      />

      <Main>
        {/* 修正 4 硬约束：列表型多 Tab 页将 4-Tab TabsList 内聚融合于首张控制白卡顶栏 */}
        <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] shadow-[var(--shadow-card)]'>
          <div className='border-b border-[var(--row-border)] px-4 pt-1'>
            <Tabs
              value={activeTab}
              onValueChange={(v) =>
                void navigate({
                  to: '/content-templates',
                  search: {
                    tab: v as 'industry' | 'categories' | 'title' | 'body',
                    industryId: search.industryId,
                  },
                  replace: true,
                })
              }
            >
              <TabsList variant='underline' className='border-b-0'>
                <TabsTrigger value='industry'>
                  1. 行业词库与默认词 (B/E/D)
                </TabsTrigger>
                <TabsTrigger value='categories'>
                  2. 指令分类与四维合规词 ({categories.length})
                </TabsTrigger>
                <TabsTrigger value='title'>
                  3. 标题指令模板（16变量 · {titleTpls.length}）
                </TabsTrigger>
                <TabsTrigger value='body'>
                  4. 正文指令模板（22变量 · {bodyTpls.length}）
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <div className='flex flex-wrap items-center justify-between gap-2.5 px-4 py-3'>
            {activeTab === 'industry' && (
              <>
                <span className='text-xs text-[var(--foreground-tertiary)]'>
                  配置全站新客户开户默认商业模式词 B、转化后缀词 E，以及分行业专业卖点词库 D
                </span>
                {canManage && (
                  <Button size='sm' onClick={() => setNewIndOpen(true)}>
                    <Plus className='size-3.5' />
                    新增行业 D 词模板
                  </Button>
                )}
              </>
            )}

            {activeTab === 'categories' && (
              <>
                <span className='text-xs text-[var(--foreground-tertiary)]'>
                  维护行业关注重点、广告法合规禁区与热点借势导向词（系统内置分类受保护禁删）
                </span>
                {canManage && (
                  <Button size='sm' onClick={() => openCatDrawer()}>
                    <Plus className='size-3.5' />
                    新建自定义指令分类
                  </Button>
                )}
              </>
            )}

            {(activeTab === 'title' || activeTab === 'body') && (
              <>
                <div className='flex flex-wrap items-center gap-2'>
                  <Select
                    value={industryFilter}
                    onValueChange={(v) =>
                      void navigate({
                        to: '/content-templates',
                        search: {
                          tab: activeTab,
                          industryId: v === 'all' ? undefined : v,
                        },
                        replace: true,
                      })
                    }
                  >
                    <SelectTrigger size='sm' className='w-[184px]'>
                      <SelectValue placeholder='按行业分类筛选' />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value='all'>全部行业指令分类</SelectItem>
                      {categories.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select
                    value={sourceFilter}
                    onValueChange={(v) =>
                      setSourceFilter(v as 'all' | 'system' | 'user')
                    }
                  >
                    <SelectTrigger size='sm' className='w-[152px]'>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value='all'>全部模板来源</SelectItem>
                      <SelectItem value='system'>平台官方 (system)</SelectItem>
                      <SelectItem value='user'>
                        客户自建只读 (user)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className='flex items-center gap-2'>
                  {activeTab === 'title' && canManage && (
                    <Button
                      variant='outline'
                      size='sm'
                      onClick={() => setModifierModalOpen(true)}
                    >
                      <SlidersHorizontal className='size-3.5' />
                      全局标题前后缀词库
                    </Button>
                  )}
                  {canManage && (
                    <Button
                      size='sm'
                      onClick={() => openTplDrawer(activeTab)}
                    >
                      <Plus className='size-3.5' />
                      {activeTab === 'title'
                        ? '新建官方标题指令'
                        : '新建官方正文指令'}
                    </Button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Tab 1: 行业词库与默认词 (B/E + 分行业 D) */}
        {activeTab === 'industry' && (
          <div className='space-y-3.5'>
            <div className='rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]'>
              <div className='mb-3 flex items-center justify-between'>
                <div className='text-[14px] font-medium text-[var(--foreground-strong)]'>
                  全局新客默认关键词策略种子（B 商业词 / E 转化长尾词）
                </div>
                {canManage && (
                  <Button
                    size='xs'
                    onClick={async () => {
                      await templatesAdminService.updateKeywordDefaults(
                        kwDefaults
                      )
                      appMessage.success('全局 B/E 默认词库已保存')
                    }}
                  >
                    <Save className='size-3.5' />
                    保存全局默认词
                  </Button>
                )}
              </div>
              <div className='grid grid-cols-1 gap-3.5 lg:grid-cols-2'>
                <div className='space-y-1.5'>
                  <Label>B 列：商业模式与厂家身份修饰词</Label>
                  <TagInput
                    value={kwDefaults.B}
                    onChange={(next) =>
                      setKwDefaults((p) => ({ ...p, B: next }))
                    }
                    maxTags={30}
                  />
                </div>
                <div className='space-y-1.5'>
                  <Label>E 列：高意图采购疑问与转化后缀词</Label>
                  <TagInput
                    value={kwDefaults.E}
                    onChange={(next) =>
                      setKwDefaults((p) => ({ ...p, E: next }))
                    }
                    maxTags={30}
                  />
                </div>
              </div>
            </div>

            <div className='grid grid-cols-1 gap-3.5 lg:grid-cols-[260px_1fr]'>
              <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] shadow-[var(--shadow-card)]'>
                <div className='border-b border-[var(--row-border)] px-3.5 py-2.5 text-xs font-medium text-[var(--foreground-tertiary)]'>
                  选择行业编辑 D 列专业卖点词
                </div>
                <div className='divide-y divide-[var(--row-border)]'>
                  {industries.map((ind) => {
                    const active = ind.id === currentInd?.id
                    return (
                      <button
                        key={ind.id}
                        type='button'
                        onClick={() => setSelectedIndId(ind.id)}
                        className={`flex w-full items-center justify-between px-3.5 py-2.5 text-start text-[13px] transition-colors ${
                          active
                            ? 'bg-[var(--primary-subtle)] font-medium text-primary'
                            : 'text-foreground hover:bg-[var(--surface-hover)]'
                        }`}
                      >
                        <span className='truncate'>{ind.industry}</span>
                        <span className='font-mono text-xs tabular-nums'>
                          {ind.words.length} 词
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {currentInd && (
                <div className='space-y-4 rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]'>
                  <div className='flex flex-wrap items-center justify-between gap-2'>
                    <div>
                      <div className='text-[15px] font-medium text-[var(--foreground-strong)]'>
                        {currentInd.industry} · D 列卖点技术词库
                      </div>
                      <div className='text-xs text-[var(--foreground-tertiary)]'>
                        用于填充标题与正文公式中的 <code className='font-mono'>{`{D}`}</code> 占位符
                      </div>
                    </div>
                    <div className='flex items-center gap-3'>
                      <label className='flex items-center gap-1.5 text-xs'>
                        <span>在客户端隐藏此行业</span>
                        <Switch
                          checked={currentInd.hidden}
                          onCheckedChange={(v) =>
                            setIndustries((prev) =>
                              prev.map((i) =>
                                i.id === currentInd.id
                                  ? { ...i, hidden: v }
                                  : i
                              )
                            )
                          }
                        />
                      </label>
                      {canManage && (
                        <Button
                          size='xs'
                          onClick={async () => {
                            await templatesAdminService.saveIndustry(currentInd)
                            appMessage.success(
                              `行业「${currentInd.industry}」词库已保存`
                            )
                            await loadAll()
                          }}
                        >
                          <Save className='size-3.5' />
                          保存当前行业词
                        </Button>
                      )}
                    </div>
                  </div>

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
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: 指令分类与四维合规词 */}
        {activeTab === 'categories' && (
          <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] shadow-[var(--shadow-card)]'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>行业分类名称与标识</TableHead>
                  <TableHead>分类性质</TableHead>
                  <TableHead>四维合规与热点导向词（悬停预览）</TableHead>
                  <TableHead className='text-end'>标题 / 正文模板数</TableHead>
                  <TableHead className='text-end'>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.map((cat) => (
                  <TableRow key={cat.id}>
                    <TableCell>
                      <div className='text-[13px] font-medium text-foreground'>
                        {cat.name}
                      </div>
                      <div className='font-mono text-xs text-[var(--foreground-muted)]'>
                        {cat.id}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          cat.categoryType === 'system' ? 'primary' : 'neutral'
                        }
                      >
                        {cat.categoryType === 'system'
                          ? '系统内置分类'
                          : '自定义分类'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <HoverCard openDelay={120}>
                        <HoverCardTrigger asChild>
                          <button
                            type='button'
                            className='inline-flex items-center gap-1.5 text-xs text-foreground hover:text-primary'
                          >
                            <span>关注重点 {cat.focusPoints.length} 条</span>
                            <span>·</span>
                            <span className='text-[var(--warning-fg)]'>
                              合规禁区 {cat.complianceProhibitions.length} 条
                            </span>
                            <Info className='size-3.5 text-[var(--foreground-muted)]' />
                          </button>
                        </HoverCardTrigger>
                        <HoverCardContent className='w-80 space-y-2 p-3 text-xs'>
                          <div>
                            <div className='font-medium text-foreground'>
                              行业关注重点 ({`{行业关注重点}`})：
                            </div>
                            <div className='text-[var(--foreground-secondary)]'>
                              {cat.focusPoints.join('；') || '未配置'}
                            </div>
                          </div>
                          <div>
                            <div className='font-medium text-[var(--danger-fg)]'>
                              广告法与监管合规禁区 ({`{合规禁区}`})：
                            </div>
                            <div className='text-[var(--foreground-secondary)]'>
                              {cat.complianceProhibitions.join('；') || '未配置'}
                            </div>
                          </div>
                        </HoverCardContent>
                      </HoverCard>
                    </TableCell>
                    <TableCell className='text-end font-mono text-xs tabular-nums'>
                      标题 {cat.titleCount} / 正文 {cat.bodyCount}
                    </TableCell>
                    <TableCell className='text-end'>
                      <div className='flex items-center justify-end gap-1'>
                        <Button
                          variant='outline'
                          size='xs'
                          onClick={() => openCatDrawer(cat)}
                        >
                          <Edit3 className='size-3.5' />
                          编排合规词
                        </Button>
                        {canManage &&
                          (cat.categoryType === 'system' ||
                          cat.totalCount > 0 ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span tabIndex={0} className='inline-flex'>
                                  <Button
                                    variant='ghost'
                                    size='icon-xs'
                                    disabled
                                    aria-label='禁删分类'
                                  >
                                    <Trash2 className='size-3.5' />
                                  </Button>
                                </span>
                              </TooltipTrigger>
                              <TooltipContent>
                                {cat.categoryType === 'system'
                                  ? '系统内置分类禁止删除'
                                  : `仍关联 ${cat.totalCount} 条模板，禁止删除`}
                              </TooltipContent>
                            </Tooltip>
                          ) : (
                            <Popconfirm
                              variant='destructive'
                              title={`删除自定义分类「${cat.name}」？`}
                              onConfirm={async () => {
                                await templatesAdminService.deleteCategory(
                                  cat.id
                                )
                                appMessage.success('自定义分类已删除')
                                await loadAll()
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

        {/* Tab 3 & Tab 4: 标题指令模板 / 正文指令模板 */}
        {(activeTab === 'title' || activeTab === 'body') && (
          <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] shadow-[var(--shadow-card)]'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>指令模板名称与适用行业</TableHead>
                  <TableHead>来源与所有权</TableHead>
                  <TableHead>插槽变量与规则摘要</TableHead>
                  <TableHead>适用场景</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead className='text-end'>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(activeTab === 'title' ? titleTpls : bodyTpls).map((tpl) => {
                  const isUser = tpl.source === 'user'
                  return (
                    <TableRow key={tpl.id}>
                      <TableCell>
                        <div className='flex items-center gap-1.5'>
                          <span className='text-[13px] font-medium text-foreground'>
                            {tpl.name}
                          </span>
                          {(tpl.titleDefault || tpl.bodyDefault) && (
                            <Badge variant='primary'>全局默认</Badge>
                          )}
                        </div>
                        <div className='text-xs text-[var(--foreground-tertiary)]'>
                          {tpl.industryName}
                        </div>
                      </TableCell>
                      <TableCell>
                        {isUser ? (
                          <Badge variant='warning'>
                            <Lock className='size-3' />
                            客户私有只读 (@{tpl.ownerUsername})
                          </Badge>
                        ) : (
                          <Badge variant='success'>平台官方模板</Badge>
                        )}
                      </TableCell>
                      <TableCell className='max-w-[340px]'>
                        <div className='truncate font-mono text-xs text-foreground'>
                          {activeTab === 'title'
                            ? tpl.template
                            : `[${tpl.body.style}] ${tpl.body.prompt}`}
                        </div>
                        <div className='mt-1 flex flex-wrap gap-1'>
                          {tpl.placeholderKeys.map((k) => (
                            <span
                              key={k}
                              className={`rounded-[3px] px-1.5 py-0 font-mono text-[11px] ${
                                k === '地址'
                                  ? 'bg-[var(--warning-bg)] text-[var(--warning-fg)]'
                                  : 'bg-[var(--surface-muted)] text-[var(--foreground-secondary)]'
                              }`}
                            >
                              {`{${k}}`}
                            </span>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className='text-xs text-[var(--foreground-secondary)]'>
                        {tpl.scenes.join(' / ')}
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          tone={tpl.enabled ? 'success' : 'neutral'}
                          label={tpl.enabled ? '启用' : '停用'}
                        />
                      </TableCell>
                      <TableCell className='text-end'>
                        <div className='flex items-center justify-end gap-1'>
                          {activeTab === 'title' && (
                            <Button
                              variant='ghost'
                              size='xs'
                              onClick={() => setComboPreviewTpl(tpl)}
                            >
                              <Sparkles className='size-3.5' />
                              试算
                            </Button>
                          )}
                          <Button
                            variant='outline'
                            size='xs'
                            onClick={() => openTplDrawer(activeTab, tpl)}
                          >
                            {isUser ? (
                              <>
                                <Eye className='size-3.5' />
                                只读检视
                              </>
                            ) : (
                              <>
                                <Edit3 className='size-3.5' />
                                编辑
                              </>
                            )}
                          </Button>
                          {canManage && !isUser && (
                            <Popconfirm
                              variant='destructive'
                              title={`删除官方模板「${tpl.name}」？`}
                              onConfirm={async () => {
                                await templatesAdminService.deleteArticleTemplate(
                                  tpl.id
                                )
                                appMessage.success('官方模板已删除')
                                await loadAll()
                              }}
                            >
                              <Button
                                variant='ghost'
                                size='icon-xs'
                                aria-label='删除模板'
                                className='text-[var(--danger-fg)]'
                              >
                                <Trash2 className='size-3.5' />
                              </Button>
                            </Popconfirm>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </Main>

      {/* 720px 标题 / 正文指令编辑器抽屉（含 16/22 变量白名单实时校验与客户模板只读锁） */}
      <Sheet open={tplSheetOpen} onOpenChange={setTplSheetOpen}>
        <SheetContent size='lg'>
          <SheetHeader>
            <SheetTitle>
              {isReadOnlyUserTpl
                ? `只读检视客户私有模板 · ${editingTpl?.name}`
                : editingTpl
                  ? `编辑官方${tplKind === 'title' ? '标题' : '正文'}指令模板`
                  : `新建官方${tplKind === 'title' ? '标题' : '正文'}指令模板`}
            </SheetTitle>
            <SheetDescription>
              {tplKind === 'title'
                ? '严格校验 16 个合法占位符且必须包含 {C} 或 {C1} 核心词，内置保护 {地址} 占位符。'
                : '严格校验 22 个合法占位符、20 种写作语态与 5 项反幻觉/防违规结构化生成约束。'}
            </SheetDescription>
          </SheetHeader>

          <div className='flex-1 space-y-4 overflow-y-auto p-5'>
            {isReadOnlyUserTpl && (
              <Alert variant='warning' className='py-2.5'>
                <StatusIcon tone='warning' size={16} />
                <AlertDescription className='mt-0 text-xs'>
                  该模板归属终端客户 @{editingTpl?.ownerUsername} 私有创建（source=user），总管理后台严格执行只读隔离，禁止篡改或删除客户私有资产。
                </AlertDescription>
              </Alert>
            )}

            <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2'>
              <div className='space-y-1.5'>
                <Label>归属行业指令分类</Label>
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
                  标题组合公式（16 个合法变量，必含 <code className='font-mono'>{`{C}`}</code> 或{' '}
                  <code className='font-mono'>{`{C1}`}</code>）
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
                      当前分类「{selectedCatForBody.name}」自动注入上下文预览：
                    </div>
                    <div className='mt-1 text-[var(--foreground-secondary)]'>
                      • {`{行业关注重点}`}：
                      {selectedCatForBody.focusPoints.join('、') || '无'}
                    </div>
                    <div className='mt-0.5 text-[var(--warning-fg)]'>
                      • {`{合规禁区}`}：
                      {selectedCatForBody.complianceProhibitions.join('、') ||
                        '无'}
                    </div>
                  </div>
                )}

                <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2'>
                  <div className='space-y-1.5'>
                    <Label>写作语态风格（20 项标准风格字典）</Label>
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
                  <Label>正文生成提示词指令（22 个合法占位符）</Label>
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
                      label: '严禁编造未经核实的事实案例',
                      val: tpForbidFake,
                      set: setTpForbidFake,
                    },
                    {
                      label: '严禁使用“第一/顶级”绝对化排名',
                      val: tpForbidRank,
                      set: setTpForbidRank,
                    },
                    {
                      label: '禁用空洞口号式纯清单体',
                      val: tpForbidListicle,
                      set: setTpForbidListicle,
                    },
                    {
                      label: '禁止正文硬塞手机号微信号防封',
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
                  占位符校验拦截：{liveValidation.message}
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
                  <span>设为全局首选默认模板</span>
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

      {/* 720px 指令分类四维治理词抽屉 */}
      <Sheet open={catSheetOpen} onOpenChange={setCatSheetOpen}>
        <SheetContent size='lg'>
          <SheetHeader>
            <SheetTitle>
              {editingCat
                ? `编排行业合规与导向词 · ${editingCat.name}`
                : '新建自定义指令分类'}
            </SheetTitle>
            <SheetDescription>
              分类下的关注重点与合规禁区将作为系统级上下文自动注入该行业所有正文生成任务。
            </SheetDescription>
          </SheetHeader>
          <div className='flex-1 space-y-4 overflow-y-auto p-5'>
            <div className='grid grid-cols-2 gap-3.5'>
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
            <div className='space-y-1.5'>
              <Label>1. 行业写作关注重点 (focusPoints → {`{行业关注重点}`})</Label>
              <TagInput value={catFocus} onChange={setCatFocus} maxTags={20} />
            </div>
            <div className='space-y-1.5'>
              <Label>2. 广告法与行业监管合规禁区 (complianceProhibitions → {`{合规禁区}`})</Label>
              <TagInput
                value={catProhib}
                onChange={setCatProhib}
                maxTags={20}
              />
            </div>
            <div className='space-y-1.5'>
              <Label>3. 热点雷达优先借势话题方向 (hotTopicsOk)</Label>
              <TagInput value={catHotOk} onChange={setCatHotOk} maxTags={20} />
            </div>
            <div className='space-y-1.5'>
              <Label>4. 热点雷达敏感规避舆情词 (hotTopicsAvoid)</Label>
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
                  appMessage.success('行业指令分类已保存')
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
                  .replace(/\{前缀修饰词\}/g, kwDefaults.titlePrefix[idx] || '')
                  .replace(/\{后缀修饰词\}/g, kwDefaults.titleSuffix[idx] || '')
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

      {/* 新增行业弹窗 */}
      <Dialog open={newIndOpen} onOpenChange={setNewIndOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>新增行业 D 列词库模板</DialogTitle>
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
                  words: ['转换效率', '循环寿命', 'BMS安全保护'],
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

      {/* 全局标题前后缀修饰词弹窗 */}
      <Dialog open={modifierModalOpen} onOpenChange={setModifierModalOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>全局标题前缀 / 后缀修饰词池</DialogTitle>
          </DialogHeader>
          <div className='space-y-3.5'>
            <div className='space-y-1.5'>
              <Label>前缀修饰词 ({`{前缀修饰词}`})</Label>
              <TagInput
                value={kwDefaults.titlePrefix}
                onChange={(next) =>
                  setKwDefaults((p) => ({ ...p, titlePrefix: next }))
                }
              />
            </div>
            <div className='space-y-1.5'>
              <Label>后缀修饰词 ({`{后缀修饰词}`})</Label>
              <TagInput
                value={kwDefaults.titleSuffix}
                onChange={(next) =>
                  setKwDefaults((p) => ({ ...p, titleSuffix: next }))
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              size='sm'
              onClick={async () => {
                await templatesAdminService.updateKeywordDefaults(kwDefaults)
                appMessage.success('全局标题前后缀词池已更新')
                setModifierModalOpen(false)
              }}
            >
              保存词池
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
