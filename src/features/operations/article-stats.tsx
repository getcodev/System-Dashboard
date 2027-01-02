import { useCallback, useEffect, useState } from 'react'
import {
  ExternalLink,
  Eye,
  Filter,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import {
  type ArticleDrilldownItem,
  type ArticlePreviewResponse,
  type ArticleStatsOverviewResponse,
  type StatsRangeKey,
} from '@/contracts/admin-dto'
import { appMessage } from '@/lib/feedback'
import { sanitizeArticleHtml } from '@/lib/sanitize-html'
import {
  notifyAdminError,
  operationsAdminService,
  useHasAdminPerm,
} from '@/services/admin'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { StatusIcon } from '@/components/ui/status-icon'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

const dailyChartConfig = {
  websiteSucceeded: { label: '官网成功', color: 'var(--primary)' },
  selfMediaSucceeded: { label: '自媒体成功', color: '#10b981' },
  failed: { label: '异常失败', color: '#ef4444' },
} satisfies ChartConfig

export function ArticleStatsPanel({
  range,
  refreshTick,
}: {
  range: StatsRangeKey
  refreshTick: number
}) {
  const canControlTasks = useHasAdminPerm('system:article-tasks:control')

  const [data, setData] = useState<ArticleStatsOverviewResponse | null>(null)
  const [drillOpen, setDrillOpen] = useState(false)
  const [drillBiz, setDrillBiz] = useState<'all' | 'website' | 'self_media'>('all')
  const [drillStatus, setDrillStatus] = useState<string>('all')
  const [drillPlatform, setDrillPlatform] = useState<string>('')
  const [drillList, setDrillList] = useState<ArticleDrilldownItem[]>([])
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [resetting, setResetting] = useState(false)

  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewData, setPreviewData] = useState<ArticlePreviewResponse | null>(
    null
  )

  const loadStats = useCallback(async () => {
    try {
      const res = await operationsAdminService.getArticleStats(range)
      setData(res)
    } catch (err) {
      notifyAdminError(err, '加载发文统计失败')
    }
  }, [range])

  useEffect(() => {
    void loadStats()
  }, [loadStats, refreshTick])

  const loadDrilldown = useCallback(
    async (opts?: {
      bizType?: 'all' | 'website' | 'self_media'
      status?: string
      platform?: string
    }) => {
      const b = opts?.bizType ?? drillBiz
      const st = opts?.status ?? drillStatus
      const pf = opts?.platform ?? drillPlatform
      try {
        const res = await operationsAdminService.getArticleDrilldown({
          range,
          bizType: b === 'all' ? undefined : b,
          status: st === 'all' ? undefined : st,
          platform: pf || undefined,
          page: 1,
          pageSize: 50,
        })
        setDrillList(res.list)
        setSelectedIds([])
      } catch (err) {
        notifyAdminError(err, '加载发文下钻明细失败')
      }
    },
    [drillBiz, drillPlatform, drillStatus, range]
  )

  const openDrilldownWith = (opts: {
    bizType?: 'all' | 'website' | 'self_media'
    status?: string
    platform?: string
  }) => {
    const b = opts.bizType ?? 'all'
    const st = opts.status ?? 'all'
    const pf = opts.platform ?? ''
    setDrillBiz(b)
    setDrillStatus(st)
    setDrillPlatform(pf)
    setDrillOpen(true)
    void loadDrilldown({ bizType: b, status: st, platform: pf })
  }

  const handlePreview = async (row: ArticleDrilldownItem) => {
    try {
      const res = await operationsAdminService.getArticlePreview(
        row.bizType,
        row.refUid
      )
      setPreviewData(res)
      setPreviewOpen(true)
    } catch (err) {
      notifyAdminError(err, '获取文章正文快照失败')
    }
  }

  const handleResetFailures = async (
    mode: 'selected' | 'all',
    bizType: 'website' | 'self_media',
    stage: 'generate' | 'publish'
  ) => {
    setResetting(true)
    try {
      const res = await operationsAdminService.resetFailures({
        range,
        bizType,
        stage,
        mode,
        ids: mode === 'selected' ? selectedIds : undefined,
      })
      appMessage.success(
        `已重放 ${res.affected} 条异常记录（回退待生成 ${res.resetToGenerate} 条，待发布 ${res.resetToPublish} 条）`
      )
      await Promise.all([loadStats(), loadDrilldown()])
    } catch (err) {
      notifyAdminError(err, '批量重置失败记录未通过')
    } finally {
      setResetting(false)
    }
  }

  if (!data) return null

  const allFailures = [
    ...data.generateFailureReasons,
    ...data.publishFailureReasons,
  ]

  return (
    <>
      {/* 1. 核心指标卡（点击失败数字直接打开下钻重放台） */}
      <div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
        <div className='rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] px-4 py-3.5 shadow-[var(--shadow-card)]'>
          <div className='text-xs text-[var(--foreground-tertiary)]'>
            周期总处理文章（{data.rangeLabel}）
          </div>
          <div className='mt-1.5 font-mono text-[22px] font-medium text-[var(--foreground-strong)] tabular-nums'>
            {data.summary.totalArticles.toLocaleString()}
          </div>
          <div className='mt-1.5 font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
            官网 {data.websiteSummary.totalArticles} · 自媒体{' '}
            {data.selfMediaSummary.totalArticles}
          </div>
        </div>

        <div className='rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] px-4 py-3.5 shadow-[var(--shadow-card)]'>
          <div className='text-xs text-[var(--foreground-tertiary)]'>
            已成功发布（综合成功率）
          </div>
          <div className='mt-1.5 flex items-baseline gap-2 font-mono tabular-nums'>
            <span className='text-[22px] font-medium text-[var(--success-fg)]'>
              {data.summary.publishedSucceeded.toLocaleString()}
            </span>
            <Badge variant='success'>{data.summary.successRate}%</Badge>
          </div>
          <div className='mt-1.5 font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
            折算模型成本 ¥{data.summary.estimatedCostRmb.toFixed(2)}
          </div>
        </div>

        <button
          type='button'
          onClick={() =>
            openDrilldownWith({ bizType: 'all', status: 'generate_failed' })
          }
          className='rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] px-4 py-3.5 text-start shadow-[var(--shadow-card)] transition-colors hover:border-[var(--warning-border)] hover:bg-[var(--surface-hover)]'
        >
          <div className='flex items-center justify-between text-xs text-[var(--foreground-tertiary)]'>
            <span>AI 生成阶段失败</span>
            <span className='text-primary'>点击下钻重放</span>
          </div>
          <div className='mt-1.5 font-mono text-[22px] font-medium text-[var(--warning-fg)] tabular-nums'>
            {data.summary.generateFailed}
          </div>
          <div className='mt-1.5 text-xs text-[var(--foreground-tertiary)]'>
            失败预冻算力已自动原路解冻退回
          </div>
        </button>

        <button
          type='button'
          onClick={() =>
            openDrilldownWith({ bizType: 'all', status: 'publish_failed' })
          }
          className='rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] px-4 py-3.5 text-start shadow-[var(--shadow-card)] transition-colors hover:border-[var(--danger-border)] hover:bg-[var(--surface-hover)]'
        >
          <div className='flex items-center justify-between text-xs text-[var(--foreground-tertiary)]'>
            <span>站点 / 平台推送失败</span>
            <span className='text-primary'>点击下钻重放</span>
          </div>
          <div className='mt-1.5 font-mono text-[22px] font-medium text-[var(--danger-fg)] tabular-nums'>
            {data.summary.publishFailed}
          </div>
          <div className='mt-1.5 text-xs text-[var(--foreground-tertiary)]'>
            支持按平台或报错原因一键重置待发布
          </div>
        </button>
      </div>

      {/* 2. 队列诊断建议 + 趋势图 */}
      <div className='grid grid-cols-1 gap-3.5 lg:grid-cols-[1.35fr_1fr]'>
        <div className='rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]'>
          <div className='mb-3 flex items-center justify-between'>
            <div>
              <div className='text-[14px] font-medium text-[var(--foreground-strong)]'>
                按日双渠道发布成功与异常柱状对比
              </div>
              <div className='text-xs text-[var(--foreground-tertiary)]'>
                统计窗口：{data.from.slice(0, 10)} 至 {data.to.slice(0, 10)}
              </div>
            </div>
            <Button
              variant='outline'
              size='xs'
              onClick={() => openDrilldownWith({ bizType: 'all', status: 'all' })}
            >
              <Filter className='size-3.5' />
              全量明细下钻
            </Button>
          </div>

          <ChartContainer
            config={dailyChartConfig}
            className='aspect-auto h-[210px] w-full'
          >
            <BarChart
              data={data.dailyTrend}
              margin={{ top: 6, right: 8, left: -16, bottom: 0 }}
            >
              <CartesianGrid vertical={false} strokeDasharray='3 3' />
              <XAxis dataKey='date' tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar
                dataKey='websiteSucceeded'
                stackId='a'
                fill='var(--color-websiteSucceeded)'
                radius={[0, 0, 0, 0]}
                maxBarSize={24}
              />
              <Bar
                dataKey='selfMediaSucceeded'
                stackId='a'
                fill='var(--color-selfMediaSucceeded)'
                radius={[4, 4, 0, 0]}
                maxBarSize={24}
              />
            </BarChart>
          </ChartContainer>
        </div>

        <div className='flex flex-col justify-between gap-3 rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]'>
          <div className='text-[14px] font-medium text-[var(--foreground-strong)]'>
            双队列实时吞吐与运维处置建议
          </div>
          <div className='space-y-2.5'>
            {data.queueSuggestions.map((q) => (
              <div
                key={q.bizType}
                className='rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-3'
              >
                <div className='flex items-center justify-between'>
                  <span className='text-[13px] font-medium text-foreground'>
                    {q.label}
                  </span>
                  <span className='font-mono text-xs text-[var(--foreground-secondary)] tabular-nums'>
                    近1h 成功 {q.lastHourSucceeded} 篇
                  </span>
                </div>
                <div className='mt-1.5 flex flex-wrap gap-3 font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                  <span>待生成 {q.pendingGenerate}</span>
                  <span>待审稿 {q.pendingReview}</span>
                  <span>待发布 {q.pendingPublish}</span>
                  <span className='text-[var(--danger-fg)]'>
                    异常滞留 {q.overdue}
                  </span>
                </div>
                <div className='mt-1.5 text-xs leading-5 text-[var(--foreground-secondary)]'>
                  {q.suggestion}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. 分平台履约矩阵表 */}
      <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] shadow-[var(--shadow-card)]'>
        <div className='flex items-center justify-between border-b border-[var(--row-border)] px-4 py-3'>
          <div className='text-[14px] font-medium text-[var(--foreground-strong)]'>
            各渠道 / 平台履约成功率与在途队列明细
          </div>
          <span className='text-xs text-[var(--foreground-tertiary)]'>
            点击失败数或右侧操作可进入单平台下钻与正文预览
          </span>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>分发渠道 / 平台</TableHead>
              <TableHead>业务类型</TableHead>
              <TableHead className='text-end'>总任务数</TableHead>
              <TableHead className='text-end'>成功发布</TableHead>
              <TableHead className='text-end'>生成失败</TableHead>
              <TableHead className='text-end'>发布失败</TableHead>
              <TableHead className='text-end'>在途排队</TableHead>
              <TableHead className='ps-6'>履约成功率</TableHead>
              <TableHead className='text-end'>下钻操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.platformRows.map((row) => (
              <TableRow key={`${row.bizType}-${row.platform}`}>
                <TableCell className='font-medium text-foreground'>
                  {row.label}
                </TableCell>
                <TableCell>
                  <Badge
                    variant={row.bizType === 'website' ? 'primary' : 'neutral'}
                  >
                    {row.bizLabel}
                  </Badge>
                </TableCell>
                <TableCell className='text-end font-mono tabular-nums'>
                  {row.total}
                </TableCell>
                <TableCell className='text-end font-mono text-[var(--success-fg)] tabular-nums'>
                  {row.succeeded}
                </TableCell>
                <TableCell className='text-end font-mono tabular-nums'>
                  {row.generateFailed > 0 ? (
                    <button
                      type='button'
                      onClick={() =>
                        openDrilldownWith({
                          bizType: row.bizType,
                          platform: row.platform,
                          status: 'generate_failed',
                        })
                      }
                      className='font-medium text-[var(--warning-fg)] underline-offset-2 hover:underline'
                    >
                      {row.generateFailed}
                    </button>
                  ) : (
                    <span className='text-[var(--foreground-muted)]'>0</span>
                  )}
                </TableCell>
                <TableCell className='text-end font-mono tabular-nums'>
                  {row.publishFailed > 0 ? (
                    <button
                      type='button'
                      onClick={() =>
                        openDrilldownWith({
                          bizType: row.bizType,
                          platform: row.platform,
                          status: 'publish_failed',
                        })
                      }
                      className='font-medium text-[var(--danger-fg)] underline-offset-2 hover:underline'
                    >
                      {row.publishFailed}
                    </button>
                  ) : (
                    <span className='text-[var(--foreground-muted)]'>0</span>
                  )}
                </TableCell>
                <TableCell className='text-end font-mono text-[var(--foreground-secondary)] tabular-nums'>
                  {row.pendingGenerate + row.pendingReview + row.pendingPublish}
                </TableCell>
                <TableCell className='ps-6 font-mono tabular-nums'>
                  <StatusBadge
                    tone={row.successRate >= 98 ? 'success' : 'warning'}
                    label={`${row.successRate}%`}
                  />
                </TableCell>
                <TableCell className='text-end'>
                  <Button
                    variant='ghost'
                    size='xs'
                    onClick={() =>
                      openDrilldownWith({
                        bizType: row.bizType,
                        platform: row.platform,
                        status: 'all',
                      })
                    }
                  >
                    查看明细
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* 4. 失败根因聚类诊断台 */}
      <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] shadow-[var(--shadow-card)]'>
        <div className='border-b border-[var(--row-border)] px-4 py-3 text-[14px] font-medium text-[var(--foreground-strong)]'>
          失败根因聚类与修复指引（共 {allFailures.length} 类活跃异常）
        </div>
        {allFailures.length === 0 ? (
          <div className='px-4 py-8 text-center text-xs text-[var(--foreground-tertiary)]'>
            当前统计周期内全部失败记录均已重放清零
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>阶段 / 平台</TableHead>
                <TableHead>错误代码与异常描述</TableHead>
                <TableHead>推荐修复建议</TableHead>
                <TableHead className='text-end'>影响条数</TableHead>
                <TableHead className='ps-5'>最近发生时间</TableHead>
                <TableHead className='text-end'>处置</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {allFailures.map((f, idx) => (
                <TableRow key={`${f.rawReason}-${idx}`}>
                  <TableCell>
                    <div className='flex items-center gap-1.5'>
                      <Badge
                        variant={f.stage === 'generate' ? 'warning' : 'danger'}
                      >
                        {f.stage === 'generate' ? '生成失败' : '发布失败'}
                      </Badge>
                      <span className='text-[13px] font-medium'>
                        {f.platformLabel}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className='font-mono text-xs text-[var(--danger-fg)]'>
                      {f.rawReason}
                    </div>
                    <div className='text-xs text-[var(--foreground-secondary)]'>
                      {f.reason}
                    </div>
                  </TableCell>
                  <TableCell className='max-w-[300px] text-xs text-[var(--foreground-tertiary)]'>
                    {f.suggestion}
                  </TableCell>
                  <TableCell className='text-end font-mono font-medium text-[var(--danger-fg)] tabular-nums'>
                    {f.count}
                  </TableCell>
                  <TableCell className='ps-5 font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                    {f.lastOccurredAt}
                  </TableCell>
                  <TableCell className='text-end'>
                    <Button
                      variant='outline'
                      size='xs'
                      onClick={() =>
                        openDrilldownWith({
                          bizType: f.bizType,
                          platform: f.platform,
                          status:
                            f.stage === 'generate'
                              ? 'generate_failed'
                              : 'publish_failed',
                        })
                      }
                    >
                      下钻重放
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {/* 5. 960px 发文下钻与失败批量重置弹窗 */}
      <Dialog open={drillOpen} onOpenChange={setDrillOpen}>
        <DialogContent size='lg'>
          <DialogHeader>
            <DialogTitle>发文履约下钻与失败重放工作台</DialogTitle>
            <DialogDescription>
              支持筛选单渠道/单状态明细、检视白名单消毒后的正文 HTML 快照，并批量重置失败队列。
            </DialogDescription>
          </DialogHeader>

          <div className='flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] px-3 py-2'>
            <div className='flex flex-wrap items-center gap-2'>
              <Select
                value={drillBiz}
                onValueChange={(v) => {
                  const next = v as 'all' | 'website' | 'self_media'
                  setDrillBiz(next)
                  void loadDrilldown({ bizType: next })
                }}
              >
                <SelectTrigger size='sm' className='w-[136px]'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>全部业务渠道</SelectItem>
                  <SelectItem value='website'>网站 CMS 发布</SelectItem>
                  <SelectItem value='self_media'>自媒体分发</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={drillStatus}
                onValueChange={(v) => {
                  setDrillStatus(v)
                  void loadDrilldown({ status: v })
                }}
              >
                <SelectTrigger size='sm' className='w-[144px]'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>全部状态</SelectItem>
                  <SelectItem value='publish_failed'>发布失败</SelectItem>
                  <SelectItem value='generate_failed'>生成失败</SelectItem>
                  <SelectItem value='succeeded'>已成功发布</SelectItem>
                  <SelectItem value='pending_publish'>待重新发布</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {canControlTasks && (
              <div className='flex flex-wrap items-center gap-2'>
                {selectedIds.length > 0 && (
                  <Popconfirm
                    title={`确认重放已选中的 ${selectedIds.length} 条记录？`}
                    description='选中记录将回退至待发布/待生成状态等待执行器重新拉取。'
                    onConfirm={async () => {
                      const sample = drillList.find((d) =>
                        selectedIds.includes(d.id)
                      )
                      if (sample) {
                        await handleResetFailures(
                          'selected',
                          sample.bizType,
                          sample.stage
                        )
                      }
                    }}
                  >
                    <Button size='xs' loading={resetting}>
                      <RotateCcw className='size-3.5' />
                      重放已选 ({selectedIds.length})
                    </Button>
                  </Popconfirm>
                )}

                <Popconfirm
                  title='一键重置全部自媒体发布失败记录？'
                  description='将把当前周期内自媒体 publish_failed 记录批量回退为 pending_publish。'
                  onConfirm={() =>
                    handleResetFailures('all', 'self_media', 'publish')
                  }
                >
                  <Button variant='outline' size='xs' loading={resetting}>
                    重置自媒体发布失败
                  </Button>
                </Popconfirm>

                <Popconfirm
                  title='一键重置全部官网发布失败记录？'
                  description='将把当前周期内官网 publish_failed 记录批量回退为 pending_publish。'
                  onConfirm={() =>
                    handleResetFailures('all', 'website', 'publish')
                  }
                >
                  <Button variant='outline' size='xs' loading={resetting}>
                    重置官网发布失败
                  </Button>
                </Popconfirm>
              </div>
            )}
          </div>

          <div className='max-h-[420px] overflow-auto rounded-[8px] border border-[var(--surface-border)]'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className='w-9'>
                    <Checkbox
                      checked={
                        drillList.length > 0 &&
                        selectedIds.length === drillList.length
                      }
                      onCheckedChange={(checked) =>
                        setSelectedIds(
                          checked ? drillList.map((d) => d.id) : []
                        )
                      }
                      aria-label='全选'
                    />
                  </TableHead>
                  <TableHead>文章标题与单号</TableHead>
                  <TableHead>渠道 / 目标站点或账号</TableHead>
                  <TableHead>客户账号</TableHead>
                  <TableHead>状态与错误摘要</TableHead>
                  <TableHead className='text-end'>正文预览</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {drillList.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className='py-8 text-center text-xs text-[var(--foreground-tertiary)]'
                    >
                      当前筛选条件下暂无匹配记录
                    </TableCell>
                  </TableRow>
                ) : (
                  drillList.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <Checkbox
                          checked={selectedIds.includes(item.id)}
                          onCheckedChange={(checked) =>
                            setSelectedIds((prev) =>
                              checked
                                ? [...prev, item.id]
                                : prev.filter((x) => x !== item.id)
                            )
                          }
                          aria-label={`选择 ${item.title}`}
                        />
                      </TableCell>
                      <TableCell className='max-w-[260px]'>
                        <div className='truncate text-[13px] font-medium text-foreground'>
                          {item.title}
                        </div>
                        <div className='font-mono text-[11px] text-[var(--foreground-muted)] tabular-nums'>
                          {item.refUid} · {item.updatedAt}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className='text-xs font-medium'>
                          {item.platformLabel}
                        </div>
                        <div className='text-xs text-[var(--foreground-tertiary)]'>
                          {item.accountOrTarget}
                        </div>
                      </TableCell>
                      <TableCell className='font-mono text-xs'>
                        @{item.username}
                      </TableCell>
                      <TableCell className='max-w-[220px]'>
                        <StatusBadge
                          tone={
                            item.status === 'succeeded'
                              ? 'success'
                              : item.status.includes('failed')
                                ? 'danger'
                                : 'info'
                          }
                          label={item.status}
                        />
                        {item.errorMessage && (
                          <div className='mt-0.5 truncate text-xs text-[var(--danger-fg)]'>
                            {item.errorMessage}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className='text-end'>
                        <Button
                          variant='outline'
                          size='xs'
                          disabled={!item.hasBody}
                          onClick={() => void handlePreview(item)}
                        >
                          <Eye className='size-3.5' />
                          预览
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>

      {/* 6. 720px 白名单 HTML 消毒正文预览抽屉 */}
      <Sheet open={previewOpen} onOpenChange={setPreviewOpen}>
        <SheetContent size='lg'>
          <SheetHeader>
            <SheetTitle>{previewData?.title || '文章正文快照预览'}</SheetTitle>
            <SheetDescription>
              {previewData?.bizLabel} · {previewData?.platformLabel} ·{' '}
              {previewData?.accountOrTarget}
            </SheetDescription>
          </SheetHeader>

          <div className='flex-1 space-y-4 overflow-y-auto p-5'>
            <Alert variant='info'>
              <StatusIcon tone='primary' size={16} />
              <div className='min-w-0 flex-1'>
                <AlertTitle className='flex items-center gap-1.5'>
                  <ShieldCheck className='size-3.5 text-primary' />
                  <span>已启用 DOMParser 严格标签白名单消毒渲染</span>
                </AlertTitle>
                <AlertDescription>
                  自动剥离一切 <code className='font-mono'>&lt;script&gt;</code>、内联事件属性与危险协议链接，安全还原真实排版快照。
                </AlertDescription>
              </div>
            </Alert>

            {previewData?.publishedUrl && (
              <div className='flex items-center justify-between rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] px-3 py-2 text-xs'>
                <span className='truncate font-mono text-[var(--foreground-secondary)]'>
                  外网落地链接：{previewData.publishedUrl}
                </span>
                <a
                  href={previewData.publishedUrl}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='inline-flex shrink-0 items-center gap-1 text-primary hover:underline'
                >
                  打开原网页
                  <ExternalLink className='size-3' />
                </a>
              </div>
            )}

            <article
              className='space-y-3 rounded-[10px] border border-[var(--surface-border)] bg-[var(--surface)] p-5 text-[14px] leading-7 text-foreground [&_blockquote]:border-s-2 [&_blockquote]:border-primary [&_blockquote]:bg-[var(--surface-muted)] [&_blockquote]:px-3.5 [&_blockquote]:py-2 [&_blockquote]:text-[13px] [&_h2]:mt-4 [&_h2]:text-[16px] [&_h2]:font-medium [&_h3]:mt-3 [&_h3]:text-[15px] [&_h3]:font-medium [&_li]:ms-5 [&_li]:list-disc [&_table]:w-full [&_table]:border-collapse [&_table]:text-[13px] [&_td]:border [&_td]:border-[var(--surface-border)] [&_td]:px-3 [&_td]:py-1.5 [&_th]:border [&_th]:border-[var(--surface-border)] [&_th]:bg-[var(--surface-muted)] [&_th]:px-3 [&_th]:py-1.5 [&_th]:text-start [&_th]:font-medium'
              dangerouslySetInnerHTML={{
                __html: sanitizeArticleHtml(previewData?.bodyHtml || ''),
              }}
            />
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
