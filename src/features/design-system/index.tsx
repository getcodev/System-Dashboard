import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  Activity,
  Ban,
  Check,
  ChevronDown,
  CirclePlus,
  Edit3,
  Eye,
  Inbox,
  Info,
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
} from 'lucide-react'
import { useSearch } from '@/context/search-provider'
import { useTheme } from '@/context/theme-provider'
import { appMessage, appNotify, copyToClipboard } from '@/lib/feedback'
import { cn } from '@/lib/utils'
import { PRIMARY_PRESETS, useUiPrefsStore } from '@/stores/ui-prefs-store'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { triggerNavigationProgress } from '@/components/navigation-progress'
import { SecretCopy } from '@/components/secret-copy'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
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
    '顶部居中 · 3s 自动关闭',
    '不打断操作',
    'neutral',
    '保存成功、复制成功、简单参数校验、异步加载状态原地更新（Sonner top-center）',
  ],
  [
    'Notification 通知',
    '右上角 · 4–6s / 手动关',
    '不打断操作',
    'neutral',
    '带标题与正文说明的系统回执、权限变动、接口报错（强制附可复制 trackId）',
  ],
  [
    'Alert 页内提示条',
    '常驻区块顶部',
    '低打断',
    'info',
    '持久规则提示（如幂等记账说明）、阻断风险告警、只读/维护横幅',
  ],
  [
    'Popconfirm 气泡确认',
    '锚点就地弹出',
    '中打断',
    'warning',
    '轻量可逆确认（重置密钥、撤回任务、清缓存），Radix Popover 防裁切',
  ],
  [
    'AlertDialog 危险弹窗',
    '屏幕居中模态遮罩',
    '强阻断',
    'danger',
    '不可逆或影响面广的高危动作（停用租户、大额调账、清退零流水号）',
  ],
] as const

const TOC_ITEMS = [
  ['type', '1. 字号与克制字重'],
  ['color', '2. #377DFF 与混色灰阶'],
  ['table-spec', '3. 容器 20px 与表格规范'],
  ['size', '4. 双级尺寸与圆角梯队'],
  ['feedback', '5. 反馈组件体系（重点）'],
  ['loading-states', '6. 加载、空态与异常页'],
  ['enterprise-ui', '7. 表单、脱敏复制与动效'],
] as const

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
  const [demoPlan, setDemoPlan] = useState('flagship')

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
            <Badge variant='primary'>Draft 3.6 · 生产级定稿</Badge>
            <span className='text-[13px] text-[var(--foreground-tertiary)]'>
              React 19 + shadcn/ui + Radix Portal + 丝滑 Tabs + 双域认证登录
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

            {/* 5. 反馈组件体系 */}
            <section id='feedback' className='scroll-mt-20 space-y-3.5'>
              <h2 className='text-card-title text-[var(--foreground-strong)]'>
                5. 反馈组件体系（Message / Notification / Alert / Popconfirm / AlertDialog）
              </h2>

              <Card className='overflow-hidden'>
                <Table>
                  <TableHeader>
                    <TableRow className='hover:bg-transparent'>
                      <TableHead className='w-[180px]'>组件类型</TableHead>
                      <TableHead className='w-[180px]'>位置与驻留</TableHead>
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
                {/* Message 5 态触发台 */}
                <Card className='justify-between gap-4 p-5'>
                  <div>
                    <h3 className='text-subtitle text-[var(--foreground-strong)]'>
                      Message 全局轻提示（顶部居中 · 5 态）
                    </h3>
                    <p className='text-xs text-[var(--foreground-tertiary)]'>
                      对齐 app.artd.pro 三层柔影与圆角；基于 Sonner top-center 封装
                    </p>
                  </div>

                  <div className='flex flex-col items-start gap-2'>
                    {[
                      {
                        icon: <Info className='size-4 text-primary' />,
                        text: '已切换至「近 14 天」数据窗口',
                      },
                      {
                        icon: (
                          <Check className='size-4 text-[var(--success-fg)]' />
                        ),
                        text: '客户配额上限已保存并实时下发',
                      },
                      {
                        icon: (
                          <TriangleAlert className='size-4 text-[var(--warning-fg)]' />
                        ),
                        text: '通道「DeepSeek-主」今日预算已用 82%',
                      },
                      {
                        icon: (
                          <TriangleAlert className='size-4 text-[var(--danger-fg)]' />
                        ),
                        text: '保存失败：可用算力余额不足',
                        code: 'INSUFFICIENT_CREDITS',
                      },
                      {
                        icon: (
                          <Loader2 className='size-4 animate-spin text-primary' />
                        ),
                        text: '正在探测阿里云 OSS 存储桶连通性...',
                      },
                    ].map((m) => (
                      <div
                        key={m.text}
                        className='inline-flex items-center gap-2 rounded-[8px] border border-[var(--surface-border-muted)] bg-[var(--overlay)] px-3.5 py-2 text-[13px] shadow-[var(--shadow-message)]'
                      >
                        {m.icon}
                        <span>{m.text}</span>
                        {m.code && (
                          <code className='rounded-[4px] bg-[var(--surface-muted)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--foreground-tertiary)]'>
                            {m.code}
                          </code>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className='flex flex-wrap gap-2 border-t border-[var(--row-border)] pt-3'>
                    <Button
                      type='button'
                      variant='outline'
                      size='xs'
                      onClick={() =>
                        appMessage.info('已同步当前筛选条件至 URL 查询参数')
                      }
                    >
                      触发 Info
                    </Button>
                    <Button
                      type='button'
                      variant='outline'
                      size='xs'
                      onClick={() =>
                        appMessage.success('通道配置已保存并实时生效', {
                          closable: true,
                        })
                      }
                    >
                      触发 Success
                    </Button>
                    <Button
                      type='button'
                      variant='outline'
                      size='xs'
                      onClick={() =>
                        appMessage.warning(
                          'DeepSeek-V3 主力池单日预算已达 82% 预警线'
                        )
                      }
                    >
                      触发 Warning
                    </Button>
                    <Button
                      type='button'
                      variant='outline'
                      size='xs'
                      onClick={() =>
                        appMessage.error('操作失败：可用算力余额不足', {
                          code: 'INSUFFICIENT_CREDITS',
                          closable: true,
                        })
                      }
                    >
                      触发 Error
                    </Button>
                    <Button
                      type='button'
                      size='xs'
                      onClick={() => {
                        const handle = appMessage.loading(
                          '正在探测 OSS 存储桶连通性...'
                        )
                        window.setTimeout(() => {
                          handle.success('存储桶连通性校验通过（延迟 38ms）')
                        }, 1200)
                      }}
                    >
                      触发 Loading → Success
                    </Button>
                  </div>
                </Card>

                {/* Notification 4 态触发台 */}
                <Card className='justify-between gap-4 p-5'>
                  <div>
                    <h3 className='text-subtitle text-[var(--foreground-strong)]'>
                      Notification 通知卡片（右上角 · 4 态）
                    </h3>
                    <p className='text-xs text-[var(--foreground-tertiary)]'>
                      承载带标题/正文的系统回执；错误态强制展示可一键复制的 trackId
                    </p>
                  </div>

                  <div className='space-y-2.5'>
                    {[
                      {
                        icon: <Info className='mt-0.5 size-4 text-primary' />,
                        title: '批量任务已提交队列',
                        desc: '共 24 篇行业文章进入分发队列，预计 3 分钟内完成。',
                      },
                      {
                        icon: (
                          <Check className='mt-0.5 size-4 text-[var(--success-fg)]' />
                        ),
                        title: '算力账本调账完成',
                        desc: '杭州云帆科技 +50,000 点，幂等回执已归档。',
                      },
                      {
                        icon: (
                          <TriangleAlert className='mt-0.5 size-4 text-[var(--warning-fg)]' />
                        ),
                        title: '37 个小红书账号登录态过期',
                        desc: '相关定时发布任务已自动挂起，等待客户端重新授权。',
                      },
                      {
                        icon: (
                          <TriangleAlert className='mt-0.5 size-4 text-[var(--danger-fg)]' />
                        ),
                        title: '对象存储签名校验失败',
                        desc: 'AccessKey 权限不足或 Bucket 区域不匹配。',
                        trackId: 'trk_8a3f92c1',
                      },
                    ].map((n) => (
                      <div
                        key={n.title}
                        className='flex items-start gap-3 rounded-[10px] border border-[var(--surface-border)] bg-[var(--overlay)] p-3.5 shadow-[var(--shadow-card)]'
                      >
                        {n.icon}
                        <div className='min-w-0 flex-1'>
                          <div className='text-[13px] font-medium text-[var(--foreground-strong)]'>
                            {n.title}
                          </div>
                          <div className='text-xs text-[var(--foreground-tertiary)]'>
                            {n.desc}
                          </div>
                          {n.trackId && (
                            <div className='mt-1 flex items-center gap-2 font-mono text-xs text-[var(--foreground-muted)]'>
                              <span>trackId: {n.trackId}</span>
                              <button
                                type='button'
                                onClick={() =>
                                  void copyToClipboard(
                                    n.trackId!,
                                    `已复制 ${n.trackId}`
                                  )
                                }
                                className='font-sans text-primary hover:underline'
                              >
                                复制
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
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
                          '部分自媒体授权即将过期',
                          '37 个小红书专业号登录态已失效，请提醒客户重连。'
                        )
                      }
                    >
                      右上角 Warning
                    </Button>
                    <Button
                      type='button'
                      variant='danger-soft'
                      size='xs'
                      onClick={() =>
                        appNotify.error(
                          '对象存储签名校验失败',
                          'OSS AccessKey 权限不足或 Bucket 区域配置不匹配。',
                          'trk_8a3f92c1'
                        )
                      }
                    >
                      右上角 Error (含 trackId)
                    </Button>
                  </div>
                </Card>
              </div>

              {/* Alert 4 态 + Popconfirm / AlertDialog / Dialog 真机触发 */}
              <Card className='space-y-4 p-5'>
                <div>
                  <h3 className='text-subtitle text-[var(--foreground-strong)]'>
                    Alert 页内提示条（4 态）与轻量/高危二次确认
                  </h3>
                  <p className='text-xs text-[var(--foreground-tertiary)]'>
                    区分就地气泡确认（Radix Popconfirm）与全屏阻断危险弹窗（Radix AlertDialog）
                  </p>
                </div>

                <div className='grid grid-cols-1 gap-3 md:grid-cols-2'>
                  <Alert variant='info'>
                    <Info />
                    <div>
                      <AlertTitle>信息说明（Info）</AlertTitle>
                      <AlertDescription>
                        新配置的套餐权益将在 60 秒内刷新至终端客户工作台。
                      </AlertDescription>
                    </div>
                  </Alert>
                  <Alert variant='success'>
                    <Check />
                    <div>
                      <AlertTitle>校验通过（Success）</AlertTitle>
                      <AlertDescription>
                        全部 4 路大模型通道探针正常，平均首 Token 延迟 1.18s。
                      </AlertDescription>
                    </div>
                  </Alert>
                  <Alert variant='warning'>
                    <TriangleAlert />
                    <div>
                      <AlertTitle>风险预警（Warning）</AlertTitle>
                      <AlertDescription>
                        单次算力调账 ≥ 100,000 点将强制触发大额二次确认流程。
                      </AlertDescription>
                    </div>
                  </Alert>
                  <Alert variant='danger'>
                    <TriangleAlert />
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
          </div>
        </div>
      </Main>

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
