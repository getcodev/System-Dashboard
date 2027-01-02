import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  Activity,
  Ban,
  Check,
  ChevronDown,
  ChevronRight,
  CirclePlus,
  Edit3,
  Eye,
  Image as ImageIcon,
  Inbox,
  KeyRound,
  Loader2,
  Lock,
  RefreshCw,
  Search as SearchIcon,
  Settings,
  ShieldCheck,
  Sun,
  Trash2,
  TriangleAlert,
  X,
  ZoomIn,
} from 'lucide-react'
import { useSearch } from '@/context/search-provider'
import { useTheme } from '@/context/theme-provider'
import { appMessage, appNotify, copyToClipboard } from '@/lib/feedback'
import { cn } from '@/lib/utils'
import { useSystemBannerStore } from '@/stores/system-banner-store'
import { PRIMARY_PRESETS, useUiPrefsStore } from '@/stores/ui-prefs-store'
import {
  CheckableTag,
  CodeViewer,
  createDefaultDateRange,
  DateRangePicker,
  DEFAULT_RBAC_PERMISSION_TREE,
  ImageLightbox,
  type LightboxDocItem,
  NumberStepper,
  ParamSlider,
  PermissionTree,
  type PipelineStepItem,
  PipelineSteps,
  PromptSlotEditor,
  SemiTag,
  TagInput,
  UploadDropzone,
} from '@/components/biz'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { triggerNavigationProgress } from '@/components/navigation-progress'
import { SecretCopy } from '@/components/secret-copy'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card'
import { Progress } from '@/components/ui/progress'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { StatusIcon } from '@/components/ui/status-icon'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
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

const TYPE_SCALE = [
  {
    token: 'text-stat',
    spec: '26 / 32 / 500',
    sample: '312.4 万',
    className: 'text-stat',
    usage: 'KPI 核心指标（tabular-nums，-0.02em）',
  },
  {
    token: 'text-heading',
    spec: '22 / 30 / 500',
    sample: '1,494 户',
    className: 'text-heading',
    usage: '次级统计数字',
  },
  {
    token: 'text-page-title',
    spec: '18 / 26 / 500',
    sample: '经营总览',
    className: 'text-page-title',
    usage: '轻量顶栏标题（无冗余副标题说明）',
  },
  {
    token: 'text-card-title',
    spec: '15 / 22 / 500',
    sample: '跨渠道发文吞吐',
    className: 'text-card-title',
    usage: '卡片标题 CardTitle',
  },
  {
    token: 'text-subtitle',
    spec: '15 / 22 / 500',
    sample: '算力账本手工调账',
    className: 'text-subtitle',
    usage: '弹窗 / 抽屉标题、分区标题',
  },
  {
    token: 'text-body',
    spec: '14 / 22 / 400',
    sample: '杭州云帆科技 · 旗舰版',
    className: 'text-body',
    usage: '正文、默认侧栏菜单、按钮、表格主行（仅激活菜单 500）',
  },
  {
    token: 'text-body-sm',
    spec: '13 / 20 / 400–500',
    sample: '搜索企业、编号、@账号...',
    className: 'text-body-sm',
    usage: '工具栏控件 400 · 表头列标题 500',
  },
  {
    token: 'text-caption',
    spec: '12 / 18 / 400',
    sample: 'C20240 · @u138000 · 智能制造',
    className: 'text-caption',
    usage: '表格副行、徽标、时间戳、侧栏分组标题（最小字号）',
  },
]

const GRAY_MIX = [
  ['100', '4%'],
  ['200', '8%'],
  ['300', '14%'],
  ['400', '24%'],
  ['500', '48%'],
  ['600', '62%'],
  ['700', '75%'],
  ['800', '88%'],
  ['900', '100%'],
] as const

const SEMANTIC_GROUPS = [
  {
    title: '冷灰画布与独立白卡表面（图五升级标准）',
    items: [
      ['--background', '冷灰画布 #f2f4f8'],
      ['--surface', '独立筛选卡 / 表格卡 #fff'],
      ['--surface-muted', '轻混色表头 / 分段槽 #f7f9fc'],
      ['--surface-hover', '4.2% 行与按钮悬停'],
      ['--surface-border', '卡片外框 #e3e8ef'],
      ['--row-border', '面板内部柔线 #edf1f6'],
    ],
  },
  {
    title: '语义状态（fg / bg 11%）',
    items: [
      ['--success-fg', '成功文字'],
      ['--warning-fg', '预警文字'],
      ['--danger-fg', '危险文字'],
      ['--info-fg', '信息文字'],
      ['--success-bg', '成功浅底'],
      ['--warning-bg', '预警浅底'],
      ['--danger-bg', '危险浅底'],
      ['--info-bg', '信息浅底'],
    ],
  },
  {
    title: 'Recharts 图表目标序列色',
    items: [
      ['--chart-1', '主序列 #377DFF'],
      ['--chart-2', '青绿 #14DEBA'],
      ['--chart-3', '琥珀 #FFAF20'],
      ['--chart-4', '天蓝 #4ABEFF'],
      ['--chart-5', '珊瑚 #FA8A6C'],
    ],
  },
] as const

const SIZES = [
  [
    'page-px / page-py / content-max',
    '20px / 16px / 100%',
    '对齐 Art Design Pro / X：默认满宽左右 20px，可选 1200px 定宽',
  ],
  [
    'control-xs (size="xs")',
    '28px',
    '表格行内轻量按钮、悬浮批量栏动作、Popconfirm 按钮',
  ],
  [
    'control-sm (size="sm")',
    '32px',
    'DataTable 搜索框、FacetedFilter 虚线胶囊、分页按钮、分段切换器',
  ],
  [
    'control-md (size="default")',
    '36px',
    '主操作按钮、Dialog / Sheet 表单输入框与选择器',
  ],
  [
    'th-height + cell-py × cell-px',
    '40px + 12×16px',
    '默认表格密度（双行自然高 62px 不贴线；紧凑 7×12 / 宽松 16×18）',
  ],
  [
    'topbar-height / sidebar-width',
    '56px / 240(64)px',
    '单行 TopBar / AppSidebar（外 12px + 内 12px 统一 x=24px 基线）',
  ],
  [
    'menu-item / icon / gap',
    '40px / 15px / 4px·20px',
    '菜单热区 40px、12px 圆角与统计卡一致；图标 15px；组间 20px = 5×组内',
  ],
  [
    'dialog-sm / md / lg / xl',
    '560 / 680 / 960 / 1160px',
    '弹窗四档标准宽度（左对齐标签列 96px）',
  ],
  ['drawer-md / lg', '360 / 720px', '外观设置抽屉 / 5-Tab 客户治理抽屉'],
] as const

const RADII = [
  ['radius-card-lg', '16px', 'base + 4 · 大图表容器'],
  [
    'radius-card',
    '12px',
    'base · 侧栏菜单胶囊、统计面板、DataTable 外框、弹窗',
  ],
  ['radius-dropdown', '10px', 'Popover / Notification / 下拉菜单'],
  ['radius-control', '8px', 'base - 4 · 按钮、输入框、Message、快筛卡'],
  ['radius-sm', '6px', '工具栏胶囊、32px 分页按钮、菜单项'],
  ['radius-xs', '4px', '徽标、复选框、柱图圆角'],
] as const

const FEEDBACK_MATRIX = [
  [
    'Message 轻提示',
    '顶部居中 · 3.2s · 默认平铺 / 可层叠',
    '不打断操作',
    'neutral',
    '图二纯白浮层 + 实心 StatusIcon + 右侧 ×；支持错误码胶囊、内联「撤销」回滚与 Loading → Success 原地流转',
  ],
  [
    'Notification 通知卡',
    '右上角 · 4.2–6s · 视差层叠',
    '不打断操作',
    'neutral',
    '364px 纯白卡片 + 18px 实心 StatusIcon + 可选动作组；错误态强制附带可一键复制的 trackId',
  ],
  [
    'SystemBanner 通栏横幅',
    'TopBar 正下方置顶 · 手动关',
    '低打断',
    'info',
    'Sticky top: 56px 语义多彩浅底横幅：系统热更新预告、共享池预算 >=80% 预警、批量 Cookie 过期广播',
  ],
  [
    'Alert 页内提示条',
    '常驻业务卡片/弹窗顶部',
    '低打断',
    'info',
    '持久局部业务规则提示（如行锁幂等记账说明）、实名主体冲突阻断横幅',
  ],
  [
    'Popconfirm 气泡确认',
    '锚点就地 Portal 弹出',
    '中打断',
    'warning',
    '轻量可逆二次确认（重置密钥、暂停任务），Radix Popover 自动防视口裁切',
  ],
  [
    'AlertDialog 危险弹窗',
    '屏幕居中模态遮罩',
    '强阻断',
    'danger',
    '不可逆或广影响高危动作（停用租户、≥100,000 点大额调账、强制终止任务）',
  ],
] as const

const TOC_ITEMS = [
  ['type', '1. 字号与克制字重'],
  ['color', '2. #377DFF 与混色灰阶'],
  ['table-spec', '3. 容器 20px 与表格规范'],
  ['size', '4. 双级尺寸与圆角梯队'],
  ['feedback', '5. Semi 纯白反馈体系'],
  ['loading-states', '6. 加载、空态与异常页'],
  ['enterprise-ui', '7. 表单、脱敏复制与动效'],
  ['biz-ai', '8. AI 提示词与配额控制'],
  ['biz-gov', '9. RBAC 权限树与证照灯箱'],
  ['biz-ops', '10. 上传、流水、标签与日历'],
  ['radix-extra', '11. 三刀同化无头原语'],
] as const

const OPS_BASELINE = new Set([
  'system:user:list',
  'system:user:create',
  'system:membership:update',
  'system:authentication:list',
  'system:authentication:review',
  'system:product:list',
  'system:plugins:manage',
  'system:plugins:grant',
  'system:hot-topics:crawl',
  'system:article-tasks:list',
  'system:article-tasks:control',
  'system:operations:article-stats',
  'system:article-template:manage',
])

const AUDIT_BASELINE = new Set([
  'system:user:list',
  'system:authentication:list',
  'system:authentication:review',
  'system:authentication:return',
  'system:product:list',
  'system:article-tasks:list',
  'system:operations:article-stats',
  'system:credits:list',
  'system:operation-log:detail',
])

function makeSampleCertSvgDataUri(title: string, codeLabel: string, accent: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420"><rect width="640" height="420" rx="12" fill="#fcfaf5"/><rect x="16" y="16" width="608" height="388" rx="8" fill="none" stroke="${accent}" stroke-width="2"/><text x="320" y="76" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="500" fill="#1e293b">${title}</text><text x="320" y="108" text-anchor="middle" font-family="monospace" font-size="13" fill="#64748b">${codeLabel}</text><line x1="56" y1="130" x2="584" y2="130" stroke="#e2e8f0"/><text x="64" y="176" font-family="sans-serif" font-size="14" fill="#334155">主体名称：杭州云帆智能科技有限公司</text><text x="64" y="214" font-family="sans-serif" font-size="14" fill="#334155">核验属性：真实受鉴权证照图像流预览样本</text><text x="64" y="252" font-family="sans-serif" font-size="14" fill="#334155">登记状态：存续（在营、开业、在册）</text><circle cx="516" cy="316" r="42" fill="none" stroke="#ef4444" stroke-width="2" opacity="0.65"/><text x="516" y="320" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#ef4444">核验样章</text></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

const DEMO_KYC_DOCS: LightboxDocItem[] = [
  {
    title: '企业工商实名 · 营业执照原件样本',
    subtitle: '91330106MA2K9F821X',
    imageUrl: makeSampleCertSvgDataUri(
      '企业营业执照（受鉴权图像流样本）',
      '统一社会信用代码：91330106MA2K9F821X',
      '#c8a96a'
    ),
  },
  {
    title: '个人执业实名（律师）· 执业证第 1 页样本',
    subtitle: '13301202110849201',
    imageUrl: makeSampleCertSvgDataUri(
      '律师执业证照（第 1 页样本）',
      '执业证号：13301202110849201',
      '#377dff'
    ),
  },
  {
    title: '个人执业实名（医生）· 医师执业证样本',
    subtitle: '110330100009812',
    imageUrl: makeSampleCertSvgDataUri(
      '医师执业证照（核验页样本）',
      '执业证号：110330100009812',
      '#00b98b'
    ),
  },
]

const PIPELINE_PAYLOADS: Record<
  string,
  { title: string; badge: string; tone: 'ok' | 'error' | 'info'; json: string }
> = {
  s1: {
    title: 'step-1 · combo-engine.json',
    badge: '200 OK · 14ms',
    tone: 'ok',
    json: JSON.stringify(
      {
        stage: 'combo_keywords',
        industry: '智能制造',
        coreWord: '工业视觉质检系统',
        regionWord: '长三角',
        painModifier: '良率提升与漏检防控',
        titleResolved: '长三角制造企业如何落地工业视觉质检系统实现良率跃升',
      },
      null,
      2
    ),
  },
  s2: {
    title: 'step-2 · llm-completion.json',
    badge: '200 OK · 1,180ms',
    tone: 'ok',
    json: JSON.stringify(
      {
        channel: 'deepseek-v3-primary',
        promptTokens: 842,
        completionTokens: 2140,
        creditsDeducted: 32,
        idempotencyKey: 'idem_gen_20270102_9f3c',
      },
      null,
      2
    ),
  },
  s3: {
    title: 'step-3 · oss-transfer.json',
    badge: '200 OK · 62ms',
    tone: 'ok',
    json: JSON.stringify(
      {
        bucket: 'getfa-prod-assets',
        region: 'oss-cn-hangzhou',
        assetsCount: 3,
        cdnUrls: ['https://cdn.getfa.cn/a/202701/vis-inspect-01.webp'],
      },
      null,
      2
    ),
  },
  s4_ok: {
    title: 'step-4 · self-media-dispatch.json',
    badge: '200 DELIVERED · 410ms',
    tone: 'ok',
    json: JSON.stringify(
      {
        platform: 'zhihu',
        accountName: '云帆智造研究院',
        remotePostId: 'zh_art_89420391',
        publishedUrl: 'https://zhuanlan.zhihu.com/p/89420391',
      },
      null,
      2
    ),
  },
  s4_err: {
    title: 'step-4 · self-media-error.json',
    badge: '401 AUTH_EXPIRED',
    tone: 'error',
    json: JSON.stringify(
      {
        platform: 'xiaohongshu',
        errorCode: 'PLATFORM_COOKIE_EXPIRED',
        message: '创作服务平台 web_session 会话令牌已失效，任务已挂起等待重连',
        trackId: 'trk_xhs_7c21e904',
        retryScheduled: false,
      },
      null,
      2
    ),
  },
}

export function DesignSystemGallery() {
  const { toggleTheme } = useTheme()
  const { setOpen: openCommandMenu } = useSearch()
  const primary = useUiPrefsStore((s) => s.primary)
  const setPrimary = useUiPrefsStore((s) => s.setPrimary)
  const container = useUiPrefsStore((s) => s.container)
  const setContainer = useUiPrefsStore((s) => s.setContainer)
  const setConfigDrawerOpen = useUiPrefsStore((s) => s.setConfigDrawerOpen)

  const [btnLocked, setBtnLocked] = useState(false)
  const [maskActive, setMaskActive] = useState(false)
  const [demoDialogOpen, setDemoDialogOpen] = useState(false)
  const [motionRun, setMotionRun] = useState(false)
  const [triEntitlement, setTriEntitlement] = useState('inherit')
  const [demoPlan, setDemoPlan] = useState('flagship')
  const showBanner = useSystemBannerStore((s) => s.showBanner)
  const dismissBanner = useSystemBannerStore((s) => s.dismissBanner)

  // §8–§10 8 类业务原语交互态
  const [promptTpl, setPromptTpl] = useState(
    '请围绕 {地区}{行业} 企业的实际痛点，以 {主词} 为核心撰写一篇 1,500 字深度技术指南，并在文末自然嵌入 {品牌名} 服务联络点（{地址}）。'
  )
  const [matrixQuota, setMatrixQuota] = useState(50)
  const [retryLimit, setRetryLimit] = useState(3)
  const [temperature, setTemperature] = useState(70)
  const [rpmLimit, setRpmLimit] = useState(600)

  const [permBaseRole, setPermBaseRole] = useState<'ops' | 'audit'>('ops')
  const [selectedPerms, setSelectedPerms] = useState<string[]>([
    ...Array.from(OPS_BASELINE).filter((k) => k !== 'system:plugins:grant'),
    'system:credits:adjust',
    'system:operation-log:detail',
  ])
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState(0)

  const [pipelineErrMode, setPipelineErrMode] = useState(false)
  const [selectedStep, setSelectedStep] = useState('s3')
  const [checkedIndustries, setCheckedIndustries] = useState<string[]>([
    '智能制造',
    '跨境电商',
  ])
  const [keywordTags, setKeywordTags] = useState<string[]>([
    '工业视觉质检',
    'AI缺陷检测',
    '产线自动化改造',
  ])
  const [demoDateRange, setDemoDateRange] = useState(() =>
    createDefaultDateRange('7d')
  )

  const demoSteps: PipelineStepItem[] = [
    { id: 's1', title: '词库组合', durationLabel: '14 ms', status: 'done' },
    { id: 's2', title: '正文生成', durationLabel: '1.18 s', status: 'done' },
    { id: 's3', title: 'OSS 转存', durationLabel: '62 ms', status: 'done' },
    {
      id: 's4',
      title: '自媒体投递',
      durationLabel: pipelineErrMode ? '401 Cookie失效' : '410 ms',
      status: pipelineErrMode ? 'error' : 'done',
    },
  ]
  const activePayloadKey =
    selectedStep === 's4' ? (pipelineErrMode ? 's4_err' : 's4_ok') : selectedStep
  const activePayload =
    PIPELINE_PAYLOADS[activePayloadKey] || PIPELINE_PAYLOADS.s3

  const handleToggleMask = () => {
    if (maskActive) {
      setMaskActive(false)
      return
    }
    setMaskActive(true)
    window.setTimeout(() => {
      setMaskActive(false)
      appMessage.success('网关探测完成（42ms）')
    }, 1500)
  }

  return (
    <>
      <TopBar section='设计系统' title='量化令牌与组件' />

      <Main>
        {/* 首排独立控制白卡，零裸标题 */}
        <div className='flex flex-wrap items-center justify-between gap-2.5 rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] px-4 py-3 shadow-[var(--shadow-card)]'>
          <div className='flex flex-wrap items-center gap-2'>
            <Badge variant='primary'>
              Draft 3.8 · 图二纯白反馈 & 26 路由定稿
            </Badge>
            <span className='text-[13px] text-[var(--foreground-tertiary)]'>
              Semi 标准纯白轻提示 + 撤销/异步/堆叠变体 + 8 类业务原语 + 三层建筑背景双因素登录页
            </span>
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            <div
              role='group'
              aria-label='容器宽度对比'
              className='inline-flex h-8 items-center rounded-[8px] border border-[var(--surface-border)] bg-[var(--surface-muted)] p-0.5'
            >
              {(
                [
                  ['full', '铺满 100%'],
                  ['boxed', '定宽 1200px'],
                ] as const
              ).map(([cw, label]) => (
                <button
                  key={cw}
                  type='button'
                  aria-pressed={container === cw}
                  onClick={() => {
                    setContainer(cw)
                    appMessage.info(
                      cw === 'full'
                        ? '已切换：铺满 100%（左右固定 20px）'
                        : '已切换：定宽 1200px 居中'
                    )
                  }}
                  className={cn(
                    'h-full rounded-[6px] px-3 text-[13px] transition-colors',
                    container === cw
                      ? 'bg-[var(--surface)] font-medium text-foreground shadow-[0_1px_2px_rgba(15,23,42,0.07)]'
                      : 'text-[var(--foreground-tertiary)] hover:text-foreground'
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            <Button variant='outline' size='sm' asChild>
              <Link to='/sign-in'>
                <KeyRound className='size-3.5' />
                预览登录页
              </Link>
            </Button>

            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => setConfigDrawerOpen(true)}
            >
              <Settings className='size-3.5' />
              外观调校
            </Button>
          </div>
        </div>

        <div className='grid grid-cols-1 items-start gap-5 lg:grid-cols-[188px_minmax(0,1fr)]'>
          {/* 左侧粘性目录 */}
          <Card className='sticky top-[74px] hidden flex-col gap-0.5 p-2.5 lg:flex'>
            {TOC_ITEMS.map(([id, label]) => (
              <button
                key={id}
                type='button'
                onClick={() =>
                  document
                    .getElementById(id)
                    ?.scrollIntoView({ behavior: 'smooth' })
                }
                className='rounded-[6px] px-2.5 py-1.5 text-start text-[13px] whitespace-nowrap text-[var(--foreground-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-foreground'
              >
                {label}
              </button>
            ))}
          </Card>

          <div className='min-w-0 space-y-6'>
            {/* 1. 双档克制字重 */}
            <section id='type' className='scroll-mt-20 space-y-3'>
              <h2 className='text-card-title text-[var(--foreground-strong)]'>
                1. 双档克制字重（400 / 500 · 拒绝粗黑压迫感）
              </h2>
              <Card className='overflow-hidden'>
                <Table>
                  <TableHeader>
                    <TableRow className='hover:bg-transparent'>
                      <TableHead className='w-[150px]'>语义令牌</TableHead>
                      <TableHead className='w-[150px]'>
                        字号 / 行高 / 字重
                      </TableHead>
                      <TableHead>渲染样例</TableHead>
                      <TableHead>规范用途</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {TYPE_SCALE.map((row) => (
                      <TableRow key={row.token}>
                        <TableCell className='font-mono text-[13px]'>
                          {row.token}
                        </TableCell>
                        <TableCell className='font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                          {row.spec}
                        </TableCell>
                        <TableCell>
                          <span className={cn(row.className, 'text-foreground')}>
                            {row.sample}
                          </span>
                        </TableCell>
                        <TableCell className='text-[13px] text-[var(--foreground-tertiary)]'>
                          {row.usage}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </section>

            {/* 2. 品牌主色与 9 级混色灰阶 */}
            <section id='color' className='scroll-mt-20 space-y-3'>
              <h2 className='text-card-title text-[var(--foreground-strong)]'>
                2. 品牌主色 #377DFF 与 9 级数学混色灰阶
              </h2>
              <Card className='space-y-4 p-5'>
                <div>
                  <div className='mb-2 flex items-center justify-between'>
                    <span className='text-[13px] font-medium text-[var(--foreground-strong)]'>
                      7 种预设品牌主色（默认 #377DFF，点击实时切换）
                    </span>
                    <span className='font-mono text-xs text-[var(--foreground-tertiary)]'>
                      {primary.toUpperCase()}
                    </span>
                  </div>
                  <div className='flex flex-wrap gap-2.5'>
                    {PRIMARY_PRESETS.map((c) => {
                      const active = primary.toUpperCase() === c
                      return (
                        <button
                          key={c}
                          type='button'
                          aria-pressed={active}
                          aria-label={`主色 ${c}`}
                          onClick={() => setPrimary(c)}
                          style={{ backgroundColor: c }}
                          className={cn(
                            'grid size-7 place-items-center rounded-full text-white transition-transform active:scale-95',
                            active &&
                              'shadow-[0_0_0_2px_var(--surface),0_0_0_4px_var(--primary)]'
                          )}
                        >
                          {active && <Check className='size-3.5 stroke-[2.2]' />}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <div className='mb-1.5 text-xs text-[var(--foreground-tertiary)]'>
                    主色派生阶梯（--primary → --primary-light-9）
                  </div>
                  <div className='grid grid-cols-5 overflow-hidden rounded-[8px] border border-[var(--surface-border)] sm:grid-cols-10'>
                    <div className='flex h-12 items-end bg-primary px-1.5 py-1 font-mono text-[11px] text-white'>
                      base
                    </div>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
                      <div
                        key={i}
                        style={{
                          backgroundColor: `var(--primary-light-${i})`,
                          color: i < 5 ? '#ffffff' : 'var(--g-800)',
                        }}
                        className='flex h-12 items-end px-1.5 py-1 font-mono text-[11px]'
                      >
                        L{i}
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <div className='mb-1.5 text-xs text-[var(--foreground-tertiary)]'>
                    9 级数学混色灰阶（g-100 4% … g-900 100%）
                  </div>
                  <div className='grid grid-cols-3 overflow-hidden rounded-[8px] border border-[var(--surface-border)] sm:grid-cols-9'>
                    {GRAY_MIX.map(([g, pct]) => (
                      <div
                        key={g}
                        style={{
                          backgroundColor: `var(--g-${g})`,
                          color:
                            Number(g) < 500 ? 'var(--g-800)' : 'var(--surface)',
                        }}
                        className='flex h-12 items-end px-1.5 py-1 font-mono text-[11px]'
                      >
                        {g} ({pct})
                      </div>
                    ))}
                  </div>
                </div>
              </Card>

              {SEMANTIC_GROUPS.map((group) => (
                <div key={group.title} className='space-y-2 pt-1'>
                  <div className='text-[13px] font-medium text-[var(--foreground-strong)]'>
                    {group.title}
                  </div>
                  <div className='grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6'>
                    {group.items.map(([varName, label]) => (
                      <div
                        key={varName}
                        className='overflow-hidden rounded-[8px] border border-[var(--surface-border)] bg-[var(--surface)]'
                      >
                        <div
                          style={{ backgroundColor: `var(${varName})` }}
                          className='h-12 border-b border-[var(--surface-border)]'
                        />
                        <div className='px-2.5 py-2'>
                          <div className='text-xs font-medium text-[var(--foreground-strong)]'>
                            {label}
                          </div>
                          <div className='truncate font-mono text-xs text-[var(--foreground-muted)]'>
                            {varName}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </section>

            {/* 3. 独立双卡片流与自解释交互规范 */}
            <section id='table-spec' className='scroll-mt-20 space-y-3'>
              <h2 className='text-card-title text-[var(--foreground-strong)]'>
                3. 独立双卡片流（图五升级标准）与自解释交互规范
              </h2>
              <Card className='overflow-hidden'>
                <Table>
                  <TableHeader>
                    <TableRow className='hover:bg-transparent'>
                      <TableHead className='w-[180px]'>规范项</TableHead>
                      <TableHead className='w-[210px]'>量化取值</TableHead>
                      <TableHead>约束说明</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[
                      [
                        '独立双卡片分区',
                        'DataTableFilterCard + DataTablePanel',
                        '拒绝贴边双层白顶盖与大卡套小卡双边框浪费；统一在 #f2f4f8 画布上分立「检索状态卡 + 表格工作台卡」（间隔 14px）',
                      ],
                      [
                        '零废话自解释 UI',
                        '0 静态说明书副标题',
                        '禁止写解释功能的静态灰字；空间全部置换为高频交互（状态计数分段、可开关图例、套餐联动钻取、/ 搜索快捷键、24h 探针气泡）',
                      ],
                      [
                        '侧栏清爽字重与微动效',
                        '默认 400 · 激活 500 · +2px',
                        'Noto Sans SC 400 清晰不虚；仅当前页升为 500 + 纯净柔底胶囊（无左竖条）；悬停非激活项 150ms 轻移 2px',
                      ],
                      [
                        '右侧满宽容器边距',
                        'max-width: 100% · px: 20px',
                        'TopBar 首图标与最右账号胶囊光学对齐；支持设置抽屉切换 1200px 定宽',
                      ],
                      [
                        '表格内边距与列防撞',
                        'py 12px · px 16px · ps-5 (20px)',
                        '禁止锁死 height；#f7f9fc 轻混色表头；右对齐数字列后接左对齐列强制 20px 缓冲',
                      ],
                    ].map(([k, v, desc]) => (
                      <TableRow key={k}>
                        <TableCell className='font-medium text-[var(--foreground-strong)]'>
                          {k}
                        </TableCell>
                        <TableCell className='font-mono text-[13px]'>
                          {v}
                        </TableCell>
                        <TableCell className='whitespace-normal text-[13px] text-[var(--foreground-tertiary)]'>
                          {desc}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </section>

            {/* 4. 双级尺寸与圆角梯队 */}
            <section id='size' className='scroll-mt-20 space-y-3'>
              <h2 className='text-card-title text-[var(--foreground-strong)]'>
                4. 32px / 36px 双级尺寸与 12px 基准圆角梯队
              </h2>
              <Card className='overflow-hidden'>
                <Table>
                  <TableBody>
                    {SIZES.map(([k, v, use]) => (
                      <TableRow key={k}>
                        <TableCell className='w-[250px] font-mono text-[13px]'>
                          {k}
                        </TableCell>
                        <TableCell className='w-[190px] font-mono text-[13px] text-[var(--foreground-strong)] tabular-nums'>
                          {v}
                        </TableCell>
                        <TableCell className='whitespace-normal text-[13px] text-[var(--foreground-tertiary)]'>
                          {use}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>

              <Card className='flex flex-row flex-wrap items-center gap-6 p-5'>
                {RADII.map(([k, v, use]) => (
                  <div key={k}>
                    <div
                      style={{ borderRadius: v }}
                      className='h-12 w-[68px] border-[1.5px] border-[var(--primary-light-6)] bg-[var(--primary-subtle)]'
                    />
                    <div className='mt-2 font-mono text-[13px]'>
                      {k} · {v}
                    </div>
                    <div className='text-xs text-[var(--foreground-tertiary)]'>
                      {use}
                    </div>
                  </div>
                ))}
              </Card>
            </section>

            {/* 5. 反馈组件体系（Semi 图二标准纯白浮层 + 撤销/异步/层叠 + SystemBanner） */}
            <section id='feedback' className='scroll-mt-20 space-y-3.5'>
              <h2 className='text-card-title text-[var(--foreground-strong)]'>
                5. 反馈组件体系（默认采用 Semi 图二「其他提示类型」纯白浮层 · 丰富撤销/异步/通知动作变体）
              </h2>

              <Card className='p-4'>
                <div className='flex flex-wrap items-center justify-between gap-3'>
                  <div className='flex flex-wrap items-center gap-2.5'>
                    <span className='text-[13px] font-medium text-[var(--foreground-strong)]'>
                      全局轻提示克制铁律：
                    </span>
                    <span className='text-xs text-[var(--foreground-tertiary)]'>
                      登录成功、保存、复制等全局操作一律采用图二纯白底 + 空气微环柔影 + 16px 实心负形图标，严禁默认彩底化
                    </span>
                    <span className='inline-flex items-center gap-1.5 rounded-full border border-[var(--row-border)] bg-[var(--surface-muted)] px-2.5 py-1'>
                      <StatusIcon tone='success' size={16} />
                      <StatusIcon tone='warning' size={16} />
                      <StatusIcon tone='error' size={16} />
                      <StatusIcon tone='primary' size={16} />
                    </span>
                  </div>
                  <div className='flex flex-wrap items-center gap-2'>
                    <Button
                      type='button'
                      size='sm'
                      onClick={() => {
                        appMessage.success('欢迎回来，林管理员')
                        window.setTimeout(
                          () =>
                            appMessage.warning(
                              '通道「DeepSeek-主」今日预算已用 82%'
                            ),
                          140
                        )
                        window.setTimeout(
                          () =>
                            appMessage.error('保存失败：可用算力余额不足', {
                              code: 'INSUFFICIENT_CREDITS',
                            }),
                          280
                        )
                      }}
                    >
                      复刻图二（连发 3 态纯白提示）
                    </Button>
                    <Button
                      type='button'
                      variant='outline'
                      size='sm'
                      onClick={() => {
                        appMessage.info('第 1 批：已校验 18 个自媒体账号', {
                          stack: true,
                        })
                        window.setTimeout(
                          () =>
                            appMessage.warning(
                              '第 2 批：发现 3 个小红书 Cookie 临期',
                              { stack: true }
                            ),
                          150
                        )
                        window.setTimeout(
                          () =>
                            appMessage.success(
                              '第 3 批：巡检回执已归档（悬停此处扇形展开）',
                              { stack: true }
                            ),
                          300
                        )
                      }}
                    >
                      体验可选视差层叠模式
                    </Button>
                  </div>
                </div>
              </Card>

              <Card className='overflow-hidden'>
                <Table>
                  <TableHeader>
                    <TableRow className='hover:bg-transparent'>
                      <TableHead className='w-[186px]'>组件类型</TableHead>
                      <TableHead className='w-[196px]'>位置与驻留</TableHead>
                      <TableHead className='w-[96px]'>打断级别</TableHead>
                      <TableHead>适用场景与技术栈映射</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {FEEDBACK_MATRIX.map(([t, p, lvl, tone, u]) => (
                      <TableRow key={t}>
                        <TableCell className='font-medium text-[var(--foreground-strong)]'>
                          {t}
                        </TableCell>
                        <TableCell className='text-xs text-[var(--foreground-tertiary)]'>
                          {p}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              tone as 'neutral' | 'info' | 'warning' | 'danger'
                            }
                          >
                            {lvl}
                          </Badge>
                        </TableCell>
                        <TableCell className='whitespace-normal text-[13px] text-[var(--foreground-tertiary)]'>
                          {u}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>

              <div className='grid grid-cols-1 gap-3.5 lg:grid-cols-2'>
                {/* Message 图二纯白默认 + 丰富扩展态 */}
                <Card className='justify-between gap-4 p-5'>
                  <div>
                    <h3 className='text-subtitle text-[var(--foreground-strong)]'>
                      Message 其他提示类型（图二纯白默认 · 含丰富扩展态）
                    </h3>
                    <p className='text-xs text-[var(--foreground-tertiary)]'>
                      6px 圆角纯白浮层 + 空气微环柔影 + 右侧关闭 ×；支持内联「撤销」回滚与异步原地流转
                    </p>
                  </div>

                  <div className='flex flex-col items-start gap-2.5 rounded-[8px] bg-[var(--background)] p-3.5'>
                    {[
                      {
                        tone: 'success' as const,
                        text: '欢迎回来，林管理员',
                      },
                      {
                        tone: 'warning' as const,
                        text: '通道「DeepSeek-主」今日预算已用 82%',
                      },
                      {
                        tone: 'error' as const,
                        text: '保存失败：可用算力余额不足',
                        code: 'INSUFFICIENT_CREDITS',
                      },
                      {
                        tone: 'primary' as const,
                        text: '已归档 12 条历史发布记录',
                        action: '撤销',
                      },
                    ].map((m) => (
                      <div
                        key={m.text}
                        className='inline-flex items-center gap-2 rounded-[6px] bg-[#ffffff] px-3 py-2 text-[14px] leading-5 font-medium text-[#1c1f23] shadow-[0_0_1px_rgba(0,0,0,0.26),0_4px_14px_rgba(0,0,0,0.1)] dark:bg-[#232734] dark:text-[#f1f4f9] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.12),0_8px_22px_rgba(0,0,0,0.52)]'
                      >
                        <StatusIcon tone={m.tone} size={16} />
                        <span>{m.text}</span>
                        {m.code && (
                          <code className='rounded-[4px] border border-[var(--row-border)] bg-[var(--surface-muted)] px-1.5 py-[1px] font-mono text-[11px] font-normal text-[var(--foreground-tertiary)]'>
                            {m.code}
                          </code>
                        )}
                        {m.action && (
                          <button
                            type='button'
                            onClick={() =>
                              appMessage.success('已撤销归档操作')
                            }
                            className='ms-1 rounded-[4px] px-1.5 py-[1px] text-[13px] font-medium text-primary hover:bg-[var(--primary-subtle)]'
                          >
                            {m.action}
                          </button>
                        )}
                        <span className='ms-0.5 inline-grid size-5 place-items-center text-[#6b7075] dark:text-[#9ba5b7]'>
                          <X className='size-3.5' />
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className='space-y-2 border-t border-[var(--row-border)] pt-3'>
                    <div className='flex flex-wrap items-center gap-2'>
                      <span className='text-xs text-[var(--foreground-muted)]'>
                        图二触发器：
                      </span>
                      <button
                        type='button'
                        onClick={() =>
                          appMessage.success('客户配额与通道路由已实时保存生效')
                        }
                        className='inline-flex h-8 items-center rounded-[6px] bg-[var(--surface-muted)] px-3.5 text-[13px] font-medium text-[#3BB346] transition-colors hover:bg-[var(--g-200)] active:scale-[0.98]'
                      >
                        Success
                      </button>
                      <button
                        type='button'
                        onClick={() =>
                          appMessage.warning(
                            'DeepSeek-V3 主力池单日预算已达 82% 预警线'
                          )
                        }
                        className='inline-flex h-8 items-center rounded-[6px] bg-[var(--surface-muted)] px-3.5 text-[13px] font-medium text-[#FC8800] transition-colors hover:bg-[var(--g-200)] active:scale-[0.98]'
                      >
                        Warning
                      </button>
                      <button
                        type='button'
                        onClick={() =>
                          appMessage.error('操作失败：可用算力余额不足', {
                            code: 'INSUFFICIENT_CREDITS',
                          })
                        }
                        className='inline-flex h-8 items-center rounded-[6px] bg-[var(--surface-muted)] px-3.5 text-[13px] font-medium text-[#F93920] transition-colors hover:bg-[var(--g-200)] active:scale-[0.98]'
                      >
                        Error
                      </button>
                      <button
                        type='button'
                        onClick={() =>
                          appMessage.info('已同步当前筛选条件至 URL 查询参数')
                        }
                        className='inline-flex h-8 items-center rounded-[6px] bg-[var(--surface-muted)] px-3.5 text-[13px] font-medium text-primary transition-colors hover:bg-[var(--g-200)] active:scale-[0.98]'
                      >
                        Info
                      </button>
                    </div>

                    <div className='flex flex-wrap items-center gap-2'>
                      <span className='text-xs text-[var(--foreground-muted)]'>
                        高阶交互扩展：
                      </span>
                      <Button
                        type='button'
                        variant='outline'
                        size='xs'
                        onClick={() =>
                          appMessage.info('已归档 12 条历史发布记录', {
                            actionText: '撤销',
                            duration: 5000,
                            onAction: () =>
                              appMessage.success('已撤销归档并恢复 12 条记录'),
                          })
                        }
                      >
                        带「撤销」回滚
                      </Button>
                      <Button
                        type='button'
                        variant='outline'
                        size='xs'
                        onClick={() => {
                          const handle = appMessage.loading(
                            '正在探测阿里云 OSS 网关连通性...'
                          )
                          window.setTimeout(() => {
                            handle.success('存储桶连通性校验通过（延迟 38ms）')
                          }, 1200)
                        }}
                      >
                        Loading → Success
                      </Button>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            type='button'
                            variant='ghost'
                            size='xs'
                            onClick={() =>
                              appMessage.warning(
                                '受限浅彩底对照（仅单次显式传 theme: light 生效）',
                                { theme: 'light' }
                              )
                            }
                          >
                            多色对照（受限）
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          受限变体：仅允许单次显式传参 theme: light，严禁设为全局默认
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </div>
                </Card>

                {/* Notification 通知卡片 */}
                <Card className='justify-between gap-4 p-5'>
                  <div>
                    <h3 className='text-subtitle text-[var(--foreground-strong)]'>
                      Notification 通知卡片（右上角 · 支持动作组与强制 trackId）
                    </h3>
                    <p className='text-xs text-[var(--foreground-tertiary)]'>
                      364px 纯白卡片 + 18px 实心 StatusIcon；支持内嵌业务快捷动作与错误追踪号一键复制
                    </p>
                  </div>

                  <div className='space-y-2.5'>
                    <div className='flex items-start gap-3 rounded-[10px] border border-[var(--surface-border)] bg-[var(--overlay)] p-3.5 shadow-[var(--shadow-card)]'>
                      <StatusIcon tone='primary' size={18} className='mt-0.5' />
                      <div>
                        <div className='text-[13px] font-medium text-[var(--foreground-strong)]'>
                          批量任务已提交队列
                        </div>
                        <div className='text-xs text-[var(--foreground-tertiary)]'>
                          共 24 篇行业文章进入分发队列，预计 3 分钟内完成。
                        </div>
                      </div>
                    </div>

                    <div className='flex items-start gap-3 rounded-[10px] border border-[var(--surface-border)] bg-[var(--overlay)] p-3.5 shadow-[var(--shadow-card)]'>
                      <StatusIcon tone='success' size={18} className='mt-0.5' />
                      <div>
                        <div className='text-[13px] font-medium text-[var(--foreground-strong)]'>
                          算力账本调账完成
                        </div>
                        <div className='text-xs text-[var(--foreground-tertiary)]'>
                          杭州云帆科技 +50,000 点，幂等回执已归档。
                        </div>
                      </div>
                    </div>

                    <div className='flex items-start gap-3 rounded-[10px] border border-[var(--surface-border)] bg-[var(--overlay)] p-3.5 shadow-[var(--shadow-card)]'>
                      <StatusIcon tone='warning' size={18} className='mt-0.5' />
                      <div className='min-w-0 flex-1'>
                        <div className='text-[13px] font-medium text-[var(--foreground-strong)]'>
                          37 个小红书账号登录态即将过期
                        </div>
                        <div className='text-xs text-[var(--foreground-tertiary)]'>
                          相关定时发布任务将在 2 小时后自动挂起。
                        </div>
                        <div className='mt-1.5 flex items-center gap-3 text-xs font-medium'>
                          <button
                            type='button'
                            onClick={() =>
                              appMessage.success('已批量下发客户端重连通知')
                            }
                            className='text-primary hover:underline'
                          >
                            下发重连通知
                          </button>
                          <Link
                            to='/users'
                            className='text-[var(--foreground-tertiary)] hover:text-foreground hover:underline'
                          >
                            查看租户
                          </Link>
                        </div>
                      </div>
                    </div>

                    <div className='flex items-start gap-3 rounded-[10px] border border-[var(--surface-border)] bg-[var(--overlay)] p-3.5 shadow-[var(--shadow-card)]'>
                      <StatusIcon tone='danger' size={18} className='mt-0.5' />
                      <div className='min-w-0 flex-1'>
                        <div className='text-[13px] font-medium text-[var(--foreground-strong)]'>
                          对象存储签名校验失败
                        </div>
                        <div className='text-xs text-[var(--foreground-tertiary)]'>
                          AccessKey 权限不足或 Bucket 区域不匹配。
                        </div>
                        <div className='mt-1.5 flex items-center gap-2 font-mono text-xs text-[var(--foreground-muted)]'>
                          <span>trackId: trk_8a3f92c1</span>
                          <button
                            type='button'
                            onClick={() =>
                              void copyToClipboard(
                                'trk_8a3f92c1',
                                '已复制 trk_8a3f92c1'
                              )
                            }
                            className='font-sans font-medium text-primary hover:underline'
                          >
                            复制
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className='flex flex-wrap gap-2 border-t border-[var(--row-border)] pt-3'>
                    <Button
                      type='button'
                      variant='outline'
                      size='xs'
                      onClick={() =>
                        appNotify.info(
                          '批量发布任务已入队',
                          '共 24 篇文章正在排队分发，预计 3 分钟内完成。'
                        )
                      }
                    >
                      右上角 Info
                    </Button>
                    <Button
                      type='button'
                      variant='outline'
                      size='xs'
                      onClick={() =>
                        appNotify.success(
                          '算力账本调账完成',
                          '杭州云帆科技 +50,000 点，幂等回执已归档。'
                        )
                      }
                    >
                      右上角 Success
                    </Button>
                    <Button
                      type='button'
                      variant='outline'
                      size='xs'
                      onClick={() =>
                        appNotify.warning(
                          '37 个小红书账号登录态即将过期',
                          '相关定时发布任务将在 2 小时后自动挂起。',
                          {
                            actions: [
                              {
                                label: '下发重连通知',
                                onClick: () =>
                                  appMessage.success(
                                    '已批量下发客户端重连提醒'
                                  ),
                              },
                              {
                                label: '稍后处理',
                                muted: true,
                              },
                            ],
                          }
                        )
                      }
                    >
                      带动作按钮 Warning
                    </Button>
                    <Button
                      type='button'
                      variant='danger-soft'
                      size='xs'
                      onClick={() =>
                        appNotify.error(
                          '对象存储签名校验失败',
                          'OSS AccessKey 权限不足或 Bucket 区域配置不匹配。',
                          { trackId: 'trk_8a3f92c1' }
                        )
                      }
                    >
                      Error (强制含 trackId)
                    </Button>
                  </div>
                </Card>
              </div>

              {/* SystemBanner 页顶通栏横幅 + Alert 4 态 + Popconfirm / AlertDialog */}
              <Card className='space-y-4 p-5'>
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <div>
                    <h3 className='text-subtitle text-[var(--foreground-strong)]'>
                      SystemBanner 页顶通栏横幅（Sticky top: 56px）与 Alert 页内提示条
                    </h3>
                    <p className='text-xs text-[var(--foreground-tertiary)]'>
                      多彩浅底仅用于持续驻留警示的页顶 Banner 与卡片内嵌 Alert，与纯白悬浮 Toast 形成清晰层级区分
                    </p>
                  </div>
                  <div className='flex flex-wrap items-center gap-2'>
                    <Button
                      type='button'
                      variant='outline'
                      size='xs'
                      onClick={() =>
                        showBanner({
                          kind: 'info',
                          text: '星辰发总控后台 v2.4 将于今晚 02:00 进行热迁移，期间定时发文队列零中断。',
                          actionText: '查看运维状态',
                          actionUrl: '/',
                        })
                      }
                    >
                      页顶挂载发版公告
                    </Button>
                    <Button
                      type='button'
                      variant='outline'
                      size='xs'
                      onClick={() =>
                        showBanner({
                          kind: 'warning',
                          text: '全局大模型共享池单日消耗已达 82%（¥1,984 / ¥2,400），达到 100% 将自动切流至冷却备路。',
                          actionText: '前往通道治理',
                          actionUrl: '/ai-models',
                        })
                      }
                    >
                      页顶挂载预算预警
                    </Button>
                    <Button
                      type='button'
                      variant='danger-soft'
                      size='xs'
                      onClick={() =>
                        showBanner({
                          kind: 'danger',
                          text: '检测到 14 个企业自媒体账号 Cookie 会话批量失效，关联排期任务已临时挂起。',
                          actionText: '立即巡检账号',
                          actionUrl: '/article-tasks/accounts',
                        })
                      }
                    >
                      页顶挂载故障通栏
                    </Button>
                    <Button
                      type='button'
                      variant='ghost'
                      size='xs'
                      onClick={dismissBanner}
                    >
                      收起通栏
                    </Button>
                  </div>
                </div>

                <div className='space-y-2'>
                  <div className='flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--primary-light-8)] bg-[var(--primary-subtle)] px-4 py-2 text-[13px]'>
                    <div className='flex items-center gap-2'>
                      <StatusIcon tone='primary' size={17} />
                      <span>
                        星辰发总控后台 v2.4 将于今晚 02:00 进行热迁移，期间定时发文队列零中断。
                      </span>
                    </div>
                    <span className='inline-flex items-center gap-0.5 font-medium text-primary'>
                      查看变更说明 <ChevronRight className='size-3.5' />
                    </span>
                  </div>
                  <div className='flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--warning-border)] bg-[var(--warning-bg)] px-4 py-2 text-[13px]'>
                    <div className='flex items-center gap-2'>
                      <StatusIcon tone='warning' size={17} />
                      <span>
                        全局大模型共享池单日消耗已达 82%（¥1,984 / ¥2,400），达到 100% 将自动切流至冷却备路。
                      </span>
                    </div>
                    <Link
                      to='/ai-models'
                      className='inline-flex items-center gap-0.5 font-medium text-[var(--warning-fg)] hover:underline'
                    >
                      前往通道治理 <ChevronRight className='size-3.5' />
                    </Link>
                  </div>
                </div>

                <div className='grid grid-cols-1 gap-3 md:grid-cols-2'>
                  <Alert variant='info'>
                    <StatusIcon tone='info' size={17} />
                    <div>
                      <AlertTitle>信息说明（Info）</AlertTitle>
                      <AlertDescription>
                        新配置的套餐权益将在 60 秒内刷新至终端客户工作台。
                      </AlertDescription>
                    </div>
                  </Alert>
                  <Alert variant='success'>
                    <StatusIcon tone='success' size={17} />
                    <div>
                      <AlertTitle>校验通过（Success）</AlertTitle>
                      <AlertDescription>
                        全部 4 路大模型通道探针正常，平均首 Token 延迟 1.18s。
                      </AlertDescription>
                    </div>
                  </Alert>
                  <Alert variant='warning'>
                    <StatusIcon tone='warning' size={17} />
                    <div>
                      <AlertTitle>风险预警（Warning）</AlertTitle>
                      <AlertDescription>
                        单次算力调账 ≥ 100,000 点将强制触发大额二次确认流程。
                      </AlertDescription>
                    </div>
                  </Alert>
                  <Alert variant='danger'>
                    <StatusIcon tone='danger' size={17} />
                    <div>
                      <AlertTitle>阻断拦截（Danger）</AlertTitle>
                      <AlertDescription>
                        存在主体冲突风险，主操作按钮应禁用并附可聚焦说明原因。
                      </AlertDescription>
                    </div>
                  </Alert>
                </div>

                <div className='flex flex-wrap items-center gap-2.5 border-t border-[var(--row-border)] pt-3.5'>
                  <span className='w-22 text-xs text-[var(--foreground-tertiary)]'>
                    二次确认对比
                  </span>

                  <Popconfirm
                    title='确认立即重置该通道 API 密钥？'
                    description='旧密钥将在 5 分钟宽限期后失效，不影响进行中请求。'
                    confirmText='确认重置'
                    onConfirm={() =>
                      void appMessage.success('API 密钥已重置并加密落库')
                    }
                  >
                    <Button type='button' variant='outline' size='sm'>
                      <RefreshCw className='size-3.5' />
                      Popconfirm 气泡确认（重置密钥）
                    </Button>
                  </Popconfirm>

                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button type='button' variant='danger-soft' size='sm'>
                        <Ban className='size-3.5' />
                        AlertDialog 高危弹窗（停用租户）
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          确认停用「杭州云帆科技」账号？
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          此操作将立即阻断该租户下全部 18 个自媒体账号的定时发布与写接口权限。
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <Alert variant='danger'>
                        <TriangleAlert />
                        <div>
                          <AlertTitle>财务账本保护说明</AlertTitle>
                          <AlertDescription>
                            该租户已产生付费与算力流水，系统仅允许「停用」而禁止物理删除，历史对账记录完整保留。
                          </AlertDescription>
                        </div>
                      </Alert>
                      <AlertDialogFooter>
                        <AlertDialogCancel>取消</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() =>
                            appMessage.success('已停用该租户账号并写入审计日志')
                          }
                          className='bg-[var(--danger)] text-white hover:brightness-95'
                        >
                          确认停用
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>

                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    onClick={() => setDemoDialogOpen(true)}
                  >
                    常规表单弹窗 (560px)
                  </Button>
                </div>
              </Card>
            </section>

            {/* 6. 四级加载与异常态 */}
            <section id='loading-states' className='scroll-mt-20 space-y-3.5'>
              <h2 className='text-card-title text-[var(--foreground-strong)]'>
                6. 四级加载反馈、空状态与 HTTP 异常页规范
              </h2>

              <div className='grid grid-cols-1 gap-3.5 lg:grid-cols-2'>
                <Card className='space-y-4 p-5'>
                  <div className='flex items-center justify-between gap-2'>
                    <span className='text-subtitle text-[var(--foreground-strong)]'>
                      顶部进度条 + 按钮锁 + 表格骨架屏
                    </span>
                    <Button
                      type='button'
                      variant='outline'
                      size='xs'
                      onClick={() => triggerNavigationProgress()}
                    >
                      重播顶部 2px 进度条
                    </Button>
                  </div>

                  <div className='flex flex-wrap gap-2.5'>
                    <Button type='button' size='sm' loading>
                      保存提交中
                    </Button>
                    <Button
                      type='button'
                      variant='outline'
                      size='sm'
                      loading={btnLocked}
                      onClick={() => {
                        setBtnLocked(true)
                        window.setTimeout(() => {
                          setBtnLocked(false)
                          appMessage.success('防重提交演示完成')
                        }, 1200)
                      }}
                    >
                      {btnLocked ? '处理中...' : '点击体验 1.2s 防重锁'}
                    </Button>
                  </div>

                  <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)]'>
                    <Table>
                      <TableBody>
                        {[1, 2, 3].map((idx) => (
                          <TableRow key={idx}>
                            <TableCell className='w-[45%]'>
                              <div className='flex items-center gap-2.5'>
                                <div className='gf-skeleton size-8 rounded-[8px]' />
                                <div className='flex-1 space-y-1.5'>
                                  <div className='gf-skeleton h-3 w-2/3' />
                                  <div className='gf-skeleton h-2.5 w-5/6' />
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className='gf-skeleton h-4 w-14' />
                            </TableCell>
                            <TableCell>
                              <div className='gf-skeleton ms-auto h-3 w-16' />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </Card>

                <Card className='relative space-y-4 overflow-hidden p-5'>
                  <div className='flex items-center justify-between gap-2'>
                    <span className='text-subtitle text-[var(--foreground-strong)]'>
                      局部容器毛玻璃加载遮罩
                    </span>
                    <Button
                      type='button'
                      size='xs'
                      onClick={handleToggleMask}
                    >
                      切换遮罩态
                    </Button>
                  </div>
                  <p className='text-[13px] text-[var(--foreground-tertiary)]'>
                    适用于异步探测存储桶、刷新单张报表或重新拉取权限矩阵，保留外层框架不白屏。
                  </p>
                  <dl className='grid grid-cols-2 gap-4 text-sm'>
                    <div>
                      <dt className='text-xs text-[var(--foreground-tertiary)]'>
                        当前通道节点
                      </dt>
                      <dd className='mt-0.5 font-mono'>cn-hangzhou-vpc</dd>
                    </div>
                    <div>
                      <dt className='text-xs text-[var(--foreground-tertiary)]'>
                        最近探测延迟
                      </dt>
                      <dd className='mt-0.5 font-mono text-[var(--success-fg)]'>
                        42 ms
                      </dd>
                    </div>
                    <div>
                      <dt className='text-xs text-[var(--foreground-tertiary)]'>
                        TLS 证书状态
                      </dt>
                      <dd className='mt-0.5'>
                        <StatusBadge
                          tone='success'
                          label='有效（剩余 218 天）'
                        />
                      </dd>
                    </div>
                    <div>
                      <dt className='text-xs text-[var(--foreground-tertiary)]'>
                        回源鉴权
                      </dt>
                      <dd className='mt-0.5'>
                        <Badge variant='primary'>HMAC-SHA256</Badge>
                      </dd>
                    </div>
                  </dl>

                  {maskActive && (
                    <div className='absolute inset-0 z-[10] flex flex-col items-center justify-center gap-2 bg-[color-mix(in_srgb,var(--surface)_78%,transparent)] text-[13px] text-[var(--foreground-secondary)] backdrop-blur-[2px]'>
                      <Loader2 className='size-5 animate-spin text-primary' />
                      <span>正在探测上游网关连通性...</span>
                    </div>
                  )}
                </Card>
              </div>

              <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4'>
                <Card className='items-center justify-center gap-2 px-4 py-6 text-center'>
                  <span className='grid size-11 place-items-center rounded-[8px] bg-[var(--surface-muted)] text-[var(--foreground-muted)]'>
                    <Inbox className='size-5' />
                  </span>
                  <div className='text-sm font-medium text-[var(--foreground-strong)]'>
                    暂无匹配数据
                  </div>
                  <div className='text-xs text-[var(--foreground-tertiary)]'>
                    当前筛选条件下未命中记录
                  </div>
                  <Button
                    type='button'
                    variant='outline'
                    size='xs'
                    onClick={() => appMessage.info('已清空全部筛选条件')}
                  >
                    清空筛选
                  </Button>
                </Card>

                <Card className='items-center justify-center gap-2 px-4 py-6 text-center'>
                  <span className='grid size-11 place-items-center rounded-[8px] bg-[var(--danger-bg)] text-[var(--danger-fg)]'>
                    <TriangleAlert className='size-5' />
                  </span>
                  <div className='text-sm font-medium text-[var(--foreground-strong)]'>
                    数据加载失败
                  </div>
                  <div className='font-mono text-xs text-[var(--foreground-tertiary)]'>
                    trackId: trk_4f91a2
                  </div>
                  <Button
                    type='button'
                    variant='outline'
                    size='xs'
                    onClick={() => {
                      const h = appMessage.loading('正在重新拉取列表...')
                      window.setTimeout(() => h.success('列表拉取成功'), 900)
                    }}
                  >
                    <RefreshCw className='size-3' />
                    重试
                  </Button>
                </Card>

                <Card className='items-center justify-center gap-2 px-4 py-6 text-center'>
                  <span className='grid size-11 place-items-center rounded-[8px] bg-[var(--warning-bg)] text-[var(--warning-fg)]'>
                    <Lock className='size-5' />
                  </span>
                  <div className='text-sm font-medium text-[var(--foreground-strong)]'>
                    403 无权访问
                  </div>
                  <div className='text-xs text-[var(--foreground-tertiary)]'>
                    需具备 <code className='font-mono'>admin:billing</code>
                  </div>
                  <Button variant='outline' size='xs' asChild>
                    <Link to='/'>返回工作台</Link>
                  </Button>
                </Card>

                <Card className='items-center justify-center gap-2 px-4 py-6 text-center'>
                  <span className='grid size-11 place-items-center rounded-[8px] bg-[var(--surface-muted)] text-[var(--foreground-tertiary)]'>
                    <ShieldCheck className='size-5' />
                  </span>
                  <div className='text-sm font-medium text-[var(--foreground-strong)]'>
                    500 服务异常
                  </div>
                  <div className='text-xs text-[var(--foreground-tertiary)]'>
                    上游依赖暂时不可用
                  </div>
                  <Button
                    type='button'
                    size='xs'
                    onClick={() =>
                      void copyToClipboard('trk_500_821c', '已复制故障追踪号')
                    }
                  >
                    复制追踪号
                  </Button>
                </Card>
              </div>
            </section>

            {/* 7. 高频组件、表单全态与微动效 */}
            <section id='enterprise-ui' className='scroll-mt-20 space-y-3'>
              <h2 className='text-card-title text-[var(--foreground-strong)]'>
                7. 后台高频通用组件、表单全态与微动效
              </h2>

              <Card className='space-y-5 p-5'>
                {/* 密钥脱敏复制 */}
                <div className='flex flex-wrap items-center gap-2.5'>
                  <span className='w-24 shrink-0 text-xs text-[var(--foreground-tertiary)]'>
                    密钥脱敏复制
                  </span>
                  <SecretCopy
                    value='sk-getfa-8f2a9c41d7e0b3159a2f'
                    maskedValue='sk-getfa-••••••••••••9a2f'
                  />
                  <span className='text-xs text-[var(--foreground-tertiary)]'>
                    API Key 默认脱敏展示，严禁在表格或日志中明文回显
                  </span>
                </div>

                {/* 表单全状态 */}
                <div className='flex flex-col gap-2.5 sm:flex-row sm:items-start'>
                  <span className='w-24 shrink-0 pt-2 text-xs text-[var(--foreground-tertiary)]'>
                    表单全状态
                  </span>
                  <div className='grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4'>
                    <div>
                      <Input defaultValue='默认输入（36px）' />
                      <div className='mt-1 text-xs text-[var(--foreground-tertiary)]'>
                        常规可编辑态
                      </div>
                    </div>
                    <div>
                      <Input defaultValue='-500' aria-invalid={true} />
                      <div className='mt-1 text-xs text-[var(--danger-fg)]'>
                        调减后余额不可为负
                      </div>
                    </div>
                    <div>
                      <Input defaultValue='禁用态（不可写）' disabled />
                      <div className='mt-1 text-xs text-[var(--foreground-tertiary)]'>
                        锁定原因需可见
                      </div>
                    </div>
                    <div>
                      <Select value={demoPlan} onValueChange={setDemoPlan}>
                        <SelectTrigger className='w-full'>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value='flagship'>
                            旗舰版（36px 选择器）
                          </SelectItem>
                          <SelectItem value='pro'>专业版</SelectItem>
                        </SelectContent>
                      </Select>
                      <div className='mt-1 text-xs text-[var(--foreground-tertiary)]'>
                        统一 Radix Portal 下拉
                      </div>
                    </div>
                  </div>
                </div>

                {/* 按钮与防呆 */}
                <div className='flex flex-wrap items-center gap-2.5'>
                  <span className='w-24 shrink-0 text-xs text-[var(--foreground-tertiary)]'>
                    按钮与防呆
                  </span>
                  <Button type='button' size='sm'>
                    主按钮
                  </Button>
                  <Button type='button' variant='outline' size='sm'>
                    次级线框
                  </Button>
                  <Button type='button' variant='soft' size='sm'>
                    柔和主色
                  </Button>
                  <Button type='button' variant='ghost' size='sm'>
                    幽灵按钮
                  </Button>
                  <Button type='button' variant='destructive' size='sm'>
                    危险实心
                  </Button>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span tabIndex={0} className='inline-flex'>
                        <Button type='button' variant='outline' size='sm' disabled>
                          禁用 + 原因提示
                        </Button>
                      </span>
                    </TooltipTrigger>
                    <TooltipContent>
                      禁用原因：产生过算力流水的客户严禁物理删除
                    </TooltipContent>
                  </Tooltip>
                </div>

                {/* 筛选与浮层 */}
                <div className='flex flex-wrap items-center gap-2.5'>
                  <span className='w-24 shrink-0 text-xs text-[var(--foreground-tertiary)]'>
                    筛选与浮层
                  </span>
                  <button
                    type='button'
                    className='inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-dashed border-[var(--border-dashed)] bg-[var(--surface)] px-2.5 text-[13px] text-[var(--foreground-secondary)] hover:bg-[var(--surface-hover)]'
                  >
                    <CirclePlus className='size-3.5' />
                    服务状态
                  </button>
                  <button
                    type='button'
                    className='inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--primary-light-7)] bg-[var(--primary-subtle)] px-2.5 text-[13px] text-primary'
                  >
                    <CirclePlus className='size-3.5' />
                    订阅套餐
                    <span className='mx-0.5 h-3.5 w-px bg-[var(--border-strong)]' />
                    <span className='inline-flex h-5 items-center rounded-[4px] bg-[var(--surface)] px-1.5 text-xs text-foreground'>
                      旗舰版
                    </span>
                  </button>

                  <DropdownMenu modal={false}>
                    <DropdownMenuTrigger asChild>
                      <Button type='button' variant='outline' size='sm'>
                        Dropdown 菜单
                        <ChevronDown className='size-3.5' />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align='start'>
                      <DropdownMenuItem
                        onClick={() => appMessage.info('已点击：编辑配置')}
                      >
                        <Edit3 className='size-3.5' />
                        编辑配置
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => appMessage.info('已点击：审计记录')}
                      >
                        <Eye className='size-3.5' />
                        审计记录
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        variant='destructive'
                        onClick={() => appMessage.info('已点击：停用项')}
                      >
                        <Ban className='size-3.5' />
                        停用项
                      </DropdownMenuItem>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span tabIndex={0} className='block'>
                            <DropdownMenuItem disabled>
                              <Trash2 className='size-3.5' />
                              删除（受账本保护）
                            </DropdownMenuItem>
                          </span>
                        </TooltipTrigger>
                        <TooltipContent side='right'>
                          禁用原因：受财务账本保护，禁止物理删除
                        </TooltipContent>
                      </Tooltip>
                    </DropdownMenuContent>
                  </DropdownMenu>

                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    onClick={() => openCommandMenu(true)}
                  >
                    <SearchIcon className='size-3.5' />
                    命令面板
                    <kbd className='ms-1 rounded-[4px] border border-[var(--surface-border)] bg-[var(--surface-muted)] px-1.5 font-mono text-[11px] text-[var(--foreground-tertiary)]'>
                      Ctrl K
                    </kbd>
                  </Button>
                </div>

                {/* 丝滑无频闪 Tabs */}
                <div className='flex flex-col gap-2.5 border-t border-[var(--row-border)] pt-4 sm:flex-row sm:items-start'>
                  <span className='w-24 shrink-0 pt-2.5 text-xs text-[var(--foreground-tertiary)]'>
                    丝滑无频闪 Tabs
                  </span>
                  <Tabs defaultValue='t0' className='min-w-0 flex-1'>
                    <TabsList variant='underline'>
                      <TabsTrigger value='t0'>基本档案</TabsTrigger>
                      <TabsTrigger value='t1'>套餐与续费</TabsTrigger>
                      <TabsTrigger value='t2'>
                        14 平台上限
                        <Badge variant='count' className='ms-1'>
                          34
                        </Badge>
                      </TabsTrigger>
                      <TabsTrigger value='t3'>审计轨迹</TabsTrigger>
                    </TabsList>
                    <TabsContent
                      value='t0'
                      className='pt-2 text-[13px] text-[var(--foreground-secondary)]'
                    >
                      底边 2px 指示条基于 offsetLeft / offsetWidth 平滑滑动（220ms），内容面板仅做微位移淡入（180ms），严禁销毁外层抽屉或页面导致频闪。
                    </TabsContent>
                    <TabsContent
                      value='t1'
                      className='pt-2 text-[13px] text-[var(--foreground-secondary)]'
                    >
                      套餐与续费面板：切换至右侧标签时内容顺势轻滑入场，滚动条与抽屉遮罩保持静止稳定。
                    </TabsContent>
                    <TabsContent
                      value='t2'
                      className='pt-2 text-[13px] text-[var(--foreground-secondary)]'
                    >
                      14 平台上限面板：带数字徽标的标签宽度不同，底部蓝色指示条同步丝滑过渡宽度与位移。
                    </TabsContent>
                    <TabsContent
                      value='t3'
                      className='pt-2 text-[13px] text-[var(--foreground-secondary)]'
                    >
                      审计轨迹面板：支持键盘左右方向键无障碍焦点流转与零频闪响应。
                    </TabsContent>
                  </Tabs>
                </div>

                {/* 微动效体系 */}
                <div className='flex flex-wrap items-center gap-2.5 border-t border-[var(--row-border)] pt-4'>
                  <span className='w-24 shrink-0 text-xs text-[var(--foreground-tertiary)]'>
                    微动效体系
                  </span>
                  <Button
                    type='button'
                    variant='outline'
                    size='xs'
                    onClick={() => setMotionRun((v) => !v)}
                  >
                    <Activity className='size-3.5' />
                    播放缓动对比
                  </Button>
                  <Button
                    type='button'
                    variant='outline'
                    size='xs'
                    onClick={toggleTheme}
                  >
                    <Sun className='size-3.5' />
                    体验两帧无闪切主题
                  </Button>
                  <div className='relative h-7 w-44 overflow-hidden rounded-[6px] bg-[var(--g-200)]'>
                    <div
                      style={{
                        left: motionRun ? 'calc(100% - 23px)' : '5px',
                        transition:
                          'left var(--duration-slow) var(--ease-page)',
                      }}
                      className='absolute top-[5px] size-[18px] rounded-[4px] bg-primary'
                    />
                  </div>
                  <span className='text-xs text-[var(--foreground-tertiary)]'>
                    菜单悬停 +2px · 卡片浮起 -1px · 按压 0.98× · 齿轮悬停 +32°
                  </span>
                </div>
              </Card>
            </section>

            {/* 8. 业务原语 I：PromptSlotEditor + NumberStepper + ParamSlider */}
            <section id='biz-ai' className='scroll-mt-20 space-y-3.5'>
              <h2 className='text-card-title text-[var(--foreground-strong)]'>
                8. 业务组件 I · AI 提示词 &#123;变量&#125; 插槽编辑器与配额步进/滑块
              </h2>
              <div className='grid grid-cols-1 gap-3.5 lg:grid-cols-2'>
                <Card className='space-y-3 p-5'>
                  <div>
                    <h3 className='text-subtitle text-[var(--foreground-strong)]'>
                      提示词 &#123;变量&#125; 插槽编辑器（PromptSlotEditor）
                    </h3>
                    <p className='text-xs text-[var(--foreground-tertiary)]'>
                      点击芯片在当前光标处精准插入占位符，内置琥珀色业务边界红线守护 &#123;地址&#125; 变量
                    </p>
                  </div>
                  <PromptSlotEditor
                    value={promptTpl}
                    onChange={setPromptTpl}
                  />
                </Card>

                <Card className='space-y-4 p-5'>
                  <div>
                    <h3 className='text-subtitle text-[var(--foreground-strong)]'>
                      数字步进器 NumberStepper 与模型参数 ParamSlider
                    </h3>
                    <p className='text-xs text-[var(--foreground-tertiary)]'>
                      用于 14 自媒体平台账号上限、异常重试次数、模型 Temperature 与并发 RPM 限流
                    </p>
                  </div>

                  <div className='flex items-center justify-between gap-3'>
                    <div>
                      <div className='text-[13px] font-medium text-[var(--foreground-strong)]'>
                        单租户自媒体矩阵号上限
                      </div>
                      <div className='text-xs text-[var(--foreground-tertiary)]'>
                        步长 5 · 范围 5–100 个账号
                      </div>
                    </div>
                    <NumberStepper
                      value={matrixQuota}
                      onChange={setMatrixQuota}
                      min={5}
                      max={100}
                      step={5}
                    />
                  </div>

                  <div className='flex items-center justify-between gap-3 border-t border-[var(--row-border)] pt-3.5'>
                    <div>
                      <div className='text-[13px] font-medium text-[var(--foreground-strong)]'>
                        分发异常自动重试次数
                      </div>
                      <div className='text-xs text-[var(--foreground-tertiary)]'>
                        步长 1 · 范围 0–5 次
                      </div>
                    </div>
                    <NumberStepper
                      value={retryLimit}
                      onChange={setRetryLimit}
                      min={0}
                      max={5}
                      step={1}
                    />
                  </div>

                  <div className='space-y-3.5 border-t border-[var(--row-border)] pt-3.5'>
                    <ParamSlider
                      label='生成创造性 Temperature'
                      value={temperature}
                      min={0}
                      max={100}
                      step={5}
                      onChange={setTemperature}
                      formatValue={(v) => (v / 100).toFixed(2)}
                    />
                    <ParamSlider
                      label='通道并发速率上限 (RPM)'
                      value={rpmLimit}
                      min={60}
                      max={1200}
                      step={30}
                      onChange={setRpmLimit}
                      formatValue={(v) => `${v} RPM`}
                    />
                  </div>
                </Card>
              </div>
            </section>

            {/* 9. 业务原语 II：PermissionTree + ImageLightbox */}
            <section id='biz-gov' className='scroll-mt-20 space-y-3.5'>
              <h2 className='text-card-title text-[var(--foreground-strong)]'>
                9. 业务组件 II · RBAC 三级级联权限树与实名证照核验灯箱
              </h2>
              <div className='grid grid-cols-1 gap-3.5 lg:grid-cols-2'>
                <Card className='space-y-3.5 p-5'>
                  <div className='flex flex-wrap items-center justify-between gap-2'>
                    <div>
                      <h3 className='text-subtitle text-[var(--foreground-strong)]'>
                        RBAC 级联权限树与个体差异高亮（PermissionTree）
                      </h3>
                      <p className='text-xs text-[var(--foreground-tertiary)]'>
                        支持父级 indeterminate 半选联动，自动对比角色基线标出 +特批 / -禁用
                      </p>
                    </div>
                    <div className='inline-flex h-7 items-center rounded-[6px] border border-[var(--surface-border)] bg-[var(--surface-muted)] p-0.5 text-xs'>
                      {(
                        [
                          ['ops', '运营主管基线'],
                          ['audit', '风控审计基线'],
                        ] as const
                      ).map(([roleKey, label]) => (
                        <button
                          key={roleKey}
                          type='button'
                          aria-pressed={permBaseRole === roleKey}
                          onClick={() => setPermBaseRole(roleKey)}
                          className={cn(
                            'h-full rounded-[4px] px-2.5 transition-colors',
                            permBaseRole === roleKey
                              ? 'bg-[var(--surface)] font-medium text-foreground shadow-xs'
                              : 'text-[var(--foreground-tertiary)] hover:text-foreground'
                          )}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <PermissionTree
                    nodes={DEFAULT_RBAC_PERMISSION_TREE}
                    value={selectedPerms}
                    onChange={setSelectedPerms}
                    baselineIds={
                      permBaseRole === 'ops' ? OPS_BASELINE : AUDIT_BASELINE
                    }
                  />
                </Card>

                <Card className='justify-between gap-4 p-5'>
                  <div className='space-y-3.5'>
                    <div className='flex items-center justify-between gap-2'>
                      <div>
                        <h3 className='text-subtitle text-[var(--foreground-strong)]'>
                          实名证照图片流核验灯箱（ImageLightbox）
                        </h3>
                        <p className='text-xs text-[var(--foreground-tertiary)]'>
                          支持滚轮/按钮 50%–200% 缩放、±90° 旋转纠偏、←/→ 切图与 -18° 动态管理员水印
                        </p>
                      </div>
                    </div>

                    <div className='grid grid-cols-3 gap-3'>
                      {['企业营业执照样本', '律师执业证样本', '医师执业证样本'].map(
                        (label, idx) => (
                          <div key={label}>
                            <button
                              type='button'
                              onClick={() => {
                                setLightboxIndex(idx)
                                setLightboxOpen(true)
                              }}
                              className='group flex h-[116px] w-full flex-col items-center justify-center gap-1.5 rounded-[8px] border border-dashed border-[var(--border-dashed)] bg-[var(--surface-muted)] text-[var(--foreground-muted)] transition-colors hover:border-solid hover:border-primary hover:bg-[var(--primary-row)] hover:text-primary active:scale-[0.985]'
                            >
                              <ImageIcon className='size-5 stroke-[1.75]' />
                              <span className='inline-flex items-center gap-1 text-[11px] text-[var(--foreground-tertiary)] group-hover:text-primary'>
                                <ZoomIn className='size-3' />
                                缩放 / 旋转核验
                              </span>
                            </button>
                            <div className='mt-1.5 text-center text-xs text-[var(--foreground-tertiary)]'>
                              {label}
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  </div>

                  <Alert variant='primary'>
                    <StatusIcon tone='primary' size={17} />
                    <AlertDescription>
                      行内单号/追踪码微复制：
                      <span className='ms-1 font-mono font-medium text-[var(--foreground-strong)]'>
                        KYC-20270102-031
                      </span>
                      <button
                        type='button'
                        onClick={() =>
                          void copyToClipboard(
                            'KYC-20270102-031',
                            '已复制单号 KYC-20270102-031'
                          )
                        }
                        className='ms-2 text-xs font-medium text-primary hover:underline'
                      >
                        复制
                      </button>
                    </AlertDescription>
                  </Alert>
                </Card>
              </div>
            </section>

            {/* 10. 业务原语 III：UploadDropzone + PipelineSteps + CodeViewer + TagInput + DateRangePicker */}
            <section id='biz-ops' className='scroll-mt-20 space-y-3.5'>
              <h2 className='text-card-title text-[var(--foreground-strong)]'>
                10. 业务组件 III · 拖拽上传队列、多步执行流水 Steps、多态标签与日期区间
              </h2>

              <div className='grid grid-cols-1 gap-3.5 lg:grid-cols-2'>
                <Card className='space-y-3.5 p-5'>
                  <div>
                    <h3 className='text-subtitle text-[var(--foreground-strong)]'>
                      拖拽上传 UploadDropzone 与 SHA256 校验队列
                    </h3>
                    <p className='text-xs text-[var(--foreground-tertiary)]'>
                      用于 CMS 建站适配器 .zip 插件包上传与 OSS 连通测活，支持进度、验签回执与失败重传
                    </p>
                  </div>
                  <UploadDropzone />
                </Card>

                <Card className='space-y-3.5 p-5'>
                  <div className='flex items-center justify-between gap-2'>
                    <div>
                      <h3 className='text-subtitle text-[var(--foreground-strong)]'>
                        多步执行流水 PipelineSteps + 可复制报文 CodeViewer
                      </h3>
                      <p className='text-xs text-[var(--foreground-tertiary)]'>
                        点击任意阶段节点检视对应 JSON 载荷或上游异常堆栈
                      </p>
                    </div>
                    <Button
                      type='button'
                      variant='outline'
                      size='xs'
                      onClick={() => {
                        setPipelineErrMode((prev) => {
                          const next = !prev
                          if (next) setSelectedStep('s4')
                          return next
                        })
                      }}
                    >
                      {pipelineErrMode ? '恢复成功回执态' : '切换异常回执态'}
                    </Button>
                  </div>

                  <PipelineSteps
                    steps={demoSteps}
                    selectedId={selectedStep}
                    onSelect={setSelectedStep}
                  />

                  <CodeViewer
                    title={activePayload.title}
                    statusBadge={activePayload.badge}
                    statusTone={activePayload.tone}
                    code={activePayload.json}
                  />
                </Card>
              </div>

              <Card className='space-y-4 p-5'>
                <div className='flex flex-wrap items-center justify-between gap-3'>
                  <div>
                    <h3 className='text-subtitle text-[var(--foreground-strong)]'>
                      多态 SemiTag / CheckableTag / TagInput 与真实日历 DateRangePicker
                    </h3>
                    <p className='text-xs text-[var(--foreground-tertiary)]'>
                      DateRangePicker 100% 组合 Radix Popover + react-day-picker v10 + date-fns zhCN 本地化
                    </p>
                  </div>
                  <DateRangePicker
                    value={demoDateRange}
                    onChange={(next) => {
                      setDemoDateRange(next)
                      appMessage.info('已更新报表统计区间')
                    }}
                  />
                </div>

                <div className='flex flex-wrap items-center gap-2'>
                  <span className='w-24 shrink-0 text-xs text-[var(--foreground-tertiary)]'>
                    Semi 双态标签
                  </span>
                  <SemiTag variant='light-primary'>轻底主色</SemiTag>
                  <SemiTag variant='light-success'>运行正常</SemiTag>
                  <SemiTag variant='light-warning'>临期预警</SemiTag>
                  <SemiTag variant='solid-primary'>旗舰推荐</SemiTag>
                  <SemiTag variant='solid-success'>SHA256 已验签</SemiTag>
                  <SemiTag variant='solid-warning'>冷却限流</SemiTag>
                  <SemiTag variant='solid-danger'>阻断风控</SemiTag>
                </div>

                <div className='flex flex-wrap items-center gap-2'>
                  <span className='w-24 shrink-0 text-xs text-[var(--foreground-tertiary)]'>
                    行业多选芯片
                  </span>
                  {[
                    ['智能制造', 18],
                    ['企业财税', 12],
                    ['法律咨询', 9],
                    ['跨境电商', 15],
                    ['医疗健康', 7],
                  ].map(([ind, cnt]) => {
                    const name = String(ind)
                    const active = checkedIndustries.includes(name)
                    return (
                      <CheckableTag
                        key={name}
                        checked={active}
                        count={Number(cnt)}
                        onCheckedChange={(next) =>
                          setCheckedIndustries((prev) =>
                            next
                              ? [...prev, name]
                              : prev.filter((item) => item !== name)
                          )
                        }
                      >
                        {name}
                      </CheckableTag>
                    )
                  })}
                </div>

                <div className='flex flex-col gap-2 sm:flex-row sm:items-center'>
                  <span className='w-24 shrink-0 text-xs text-[var(--foreground-tertiary)]'>
                    词条录入器
                  </span>
                  <TagInput
                    value={keywordTags}
                    onChange={setKeywordTags}
                    maxTags={10}
                    placeholder='输入核心词按 Enter 新增，空退 Backspace 删除...'
                    className='flex-1'
                  />
                </div>
              </Card>
            </section>

            {/* 11. 三刀同化 Radix / Shadcn 无头原语：ToggleGroup / HoverCard / Progress / Accordion */}
            <section id='radix-extra' className='scroll-mt-20 space-y-3.5'>
              <h2 className='text-card-title text-[var(--foreground-strong)]'>
                11. 按需同化无头原语 · ToggleGroup 三态胶囊 / HoverCard / Progress / Accordion
              </h2>
              <div className='grid grid-cols-1 gap-3.5 lg:grid-cols-2'>
                <Card className='space-y-4 p-5'>
                  <div>
                    <h3 className='text-subtitle text-[var(--foreground-strong)]'>
                      三态权益胶囊 ToggleGroup 与悬停富卡片 HoverCard
                    </h3>
                    <p className='text-xs text-[var(--foreground-tertiary)]'>
                      统一自单包 radix-ui 解构导入，锁定 400/500 字重并桥接 --surface / --primary-subtle 令牌
                    </p>
                  </div>

                  <div className='flex flex-wrap items-center justify-between gap-2'>
                    <span className='text-[13px] text-[var(--foreground-secondary)]'>
                      自带大模型 API 覆盖策略
                    </span>
                    <ToggleGroup
                      type='single'
                      size='xs'
                      value={triEntitlement}
                      onValueChange={(v) => v && setTriEntitlement(v)}
                    >
                      <ToggleGroupItem value='inherit'>
                        跟随套餐 (null)
                      </ToggleGroupItem>
                      <ToggleGroupItem value='true'>
                        强制开启 (true)
                      </ToggleGroupItem>
                      <ToggleGroupItem value='false'>
                        强制关闭 (false)
                      </ToggleGroupItem>
                    </ToggleGroup>
                  </div>

                  <div className='flex items-center justify-between border-t border-[var(--row-border)] pt-3.5'>
                    <span className='text-xs text-[var(--foreground-tertiary)]'>
                      自媒体 9 态队列细分悬停预览
                    </span>
                    <HoverCard>
                      <HoverCardTrigger asChild>
                        <Button variant='outline' size='xs'>
                          队列 18 / 24 篇（悬停展开 9 态）
                        </Button>
                      </HoverCardTrigger>
                      <HoverCardContent align='end' className='w-64 space-y-2'>
                        <div className='font-medium text-[var(--foreground-strong)]'>
                          自媒体文章 9 态实时计数
                        </div>
                        <div className='grid grid-cols-2 gap-1.5 font-mono text-xs tabular-nums'>
                          <span>待生成: 2</span>
                          <span>生成中: 1</span>
                          <span className='text-[var(--danger-fg)]'>生成失败: 1</span>
                          <span>待审核: 2</span>
                          <span>已驳回: 0</span>
                          <span>待发布: 3</span>
                          <span>发布中: 1</span>
                          <span className='text-[var(--success-fg)]'>已发布: 14</span>
                        </div>
                      </HoverCardContent>
                    </HoverCard>
                  </div>
                </Card>

                <Card className='space-y-4 p-5'>
                  <div>
                    <h3 className='text-subtitle text-[var(--foreground-strong)]'>
                      多语义水位条 Progress 与折叠配置区 Accordion
                    </h3>
                    <p className='text-xs text-[var(--foreground-tertiary)]'>
                      用于共享凭证今日 Token 水位预警及长抽屉高级参数折叠收纳
                    </p>
                  </div>

                  <div className='space-y-2'>
                    <div className='flex items-center justify-between text-xs tabular-nums'>
                      <span className='text-[var(--foreground-secondary)]'>
                        共享凭证今日 Token 消耗水位
                      </span>
                      <span className='font-mono text-[var(--warning-fg)]'>
                        82.4% (预警线 80%)
                      </span>
                    </div>
                    <Progress value={82.4} tone='warning' />
                  </div>

                  <Accordion type='single' collapsible className='border-t border-[var(--row-border)]'>
                    <AccordionItem value='constraints'>
                      <AccordionTrigger>
                        正文结构化写作护栏（BodyGenerationConstraints）
                      </AccordionTrigger>
                      <AccordionContent>
                        开启后由服务端自动去重注入：禁编造事实资质、禁绝对化排名词、禁清单表格体、禁主动拼接联系方式。
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                </Card>
              </div>
            </section>
          </div>
        </div>
      </Main>

      <ImageLightbox
        open={lightboxOpen}
        onOpenChange={setLightboxOpen}
        items={DEMO_KYC_DOCS}
        initialIndex={lightboxIndex}
      />

      {/* 标准表单弹窗演示 */}
      <Dialog open={demoDialogOpen} onOpenChange={setDemoDialogOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>标准表单弹窗（560px · sm）</DialogTitle>
            <DialogDescription>
              左对齐标签宽 96px，表单控件高 36px，底部按钮右对齐。
            </DialogDescription>
          </DialogHeader>
          <div className='space-y-4 pt-1'>
            <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-center sm:gap-3'>
              <Label className='text-[13px] font-normal text-[var(--foreground-secondary)]'>
                策略名称 <span className='text-[var(--danger-fg)]'>*</span>
              </Label>
              <Input placeholder='请输入名称' />
            </div>
            <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-start sm:gap-3'>
              <Label className='pt-2 text-[13px] font-normal text-[var(--foreground-secondary)]'>
                备注说明
              </Label>
              <div>
                <Textarea placeholder='选填说明' />
                <div className='mt-1 text-xs text-[var(--foreground-tertiary)]'>
                  辅助说明统一使用 12px caption
                </div>
              </div>
            </div>
          </div>
          <DialogFooter className='border-t border-[var(--row-border)] pt-3.5'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => setDemoDialogOpen(false)}
            >
              取消
            </Button>
            <Button
              type='button'
              size='sm'
              onClick={() => {
                setDemoDialogOpen(false)
                appMessage.success('策略配置已保存')
              }}
            >
              确认保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
