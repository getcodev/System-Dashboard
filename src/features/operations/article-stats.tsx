import { useMemo, useState } from 'react'
import {
  Eye,
  FileSpreadsheet,
  RotateCcw,
  Send,
  TriangleAlert,
} from 'lucide-react'
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { appMessage, appNotify } from '@/lib/feedback'
import {
  type DrilldownArticleItem,
  useMockStore,
} from '@/mocks/mock-db'
import {
  createDefaultDateRange,
  DateRangePicker,
} from '@/components/biz'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

const chartConfig = {
  okCount: { label: '发布成功', color: 'var(--chart-1)' },
  failCount: { label: '失败待处理', color: 'var(--chart-5)' },
} satisfies ChartConfig

const CHANNEL_COMPARE = [
  { channel: '企业官网 · PBootCMS', total: 3420, ok: 3398, genFail: 8, pubFail: 14, rate: '99.36%' },
  { channel: '企业官网 · WordPress', total: 1280, ok: 1241, genFail: 6, pubFail: 33, rate: '96.95%' },
  { channel: '自媒体 · 百家号', total: 2190, ok: 2160, genFail: 9, pubFail: 21, rate: '98.63%' },
  { channel: '自媒体 · 微信公众号', total: 1640, ok: 1628, genFail: 4, pubFail: 8, rate: '99.27%' },
  { channel: '自媒体 · 小红书专业号', total: 980, ok: 918, genFail: 5, pubFail: 57, rate: '93.67%' },
] as const

export function ArticleOperationsStats() {
  const articles = useMockStore((s) => s.drilldownArticles)
  const replayFailedArticles = useMockStore((s) => s.replayFailedArticles)

  const [dateRange, setDateRange] = useState(() =>
    createDefaultDateRange('7d')
  )
  const [drillOpen, setDrillOpen] = useState(false)
  const [drillFilter, setDrillFilter] = useState<'all' | 'failed'>('all')
  const [checkedIds, setCheckedIds] = useState<string[]>([])
  const [previewArticle, setPreviewArticle] =
    useState<DrilldownArticleItem | null>(null)

  const trendData = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => ({
        day: `12/${27 + i > 31 ? `0${27 + i - 31}` : 27 + i}`,
        okCount: 1280 + i * 95 + (i % 2) * 110,
        failCount: 28 - (i % 3) * 6 + (i === 5 ? 19 : 0),
      })),
    []
  )

  const failedList = useMemo(
    () => articles.filter((a) => a.status === 'failed'),
    [articles]
  )

  const visibleDrillList = useMemo(
    () =>
      drillFilter === 'failed'
        ? articles.filter((a) => a.status === 'failed')
        : articles,
    [articles, drillFilter]
  )

  const openDrilldown = (mode: 'all' | 'failed') => {
    setDrillFilter(mode)
    setCheckedIds(
      articles.filter((a) => a.status === 'failed').map((a) => a.id)
    )
    setDrillOpen(true)
  }

  const handleBatchReplay = () => {
    const targets =
      checkedIds.length > 0 ? checkedIds : failedList.map((a) => a.id)
    const count = replayFailedArticles(targets)
    if (count > 0) {
      appNotify.success(
        `已批量重置 ${count} 篇失败文章回待执行队列`,
        '生成中断与投递超时任务已重新进入优先调度通道。'
      )
      setCheckedIds([])
    } else {
      appMessage.info('当前未勾选任何处于失败状态的文章')
    }
  }

  return (
    <>
      <TopBar section='运营统计中心' title='发文统计' />
      <Main>
        {/* 顶栏日期区间与下钻重放快捷条 */}
        <Card className='flex flex-row flex-wrap items-center justify-between gap-3 px-5 py-3'>
          <div className='flex flex-wrap items-center gap-2.5'>
            <Badge variant='primary'>跨渠道投递监控</Badge>
            <span className='font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
              最后刷新：2027-01-02 17:15:00
            </span>
          </div>
          <div className='flex flex-wrap items-center gap-2'>
            <DateRangePicker value={dateRange} onChange={setDateRange} />
            <Button
              type='button'
              size='sm'
              onClick={() => openDrilldown('failed')}
            >
              <RotateCcw className='size-3.5' />
              失败明细下钻与批量重放 ({failedList.length})
            </Button>
          </div>
        </Card>

        {/* 三组核心汇总指标卡 */}
        <div className='grid grid-cols-1 gap-3.5 lg:grid-cols-3'>
          {[
            {
              title: '全平台发文汇总',
              total: '9,510',
              ok: '9,345',
              rate: '98.26%',
              meta: '总耗 28.4M Tokens · 预估成本 ¥1,984',
            },
            {
              title: '企业官网 CMS 发布',
              total: '4,700',
              ok: '4,639',
              rate: '98.70%',
              meta: '生成失败 14 · 站点推送失败 47',
            },
            {
              title: '14 平台自媒体矩阵',
              total: '4,810',
              ok: '4,706',
              rate: '97.84%',
              meta: '生成失败 18 · Cookie/风控失败 86',
            },
          ].map((g) => (
            <Card key={g.title} className='space-y-2.5 p-5'>
              <div className='flex items-center justify-between'>
                <span className='text-[13px] font-medium text-[var(--foreground-secondary)]'>
                  {g.title}
                </span>
                <Badge variant='success' className='font-mono tabular-nums'>
                  成功率 {g.rate}
                </Badge>
              </div>
              <div className='flex items-baseline gap-2'>
                <button
                  type='button'
                  onClick={() => openDrilldown('all')}
                  className='text-stat text-foreground hover:text-primary'
                >
                  {g.ok}
                </button>
                <span className='font-mono text-xs text-[var(--foreground-muted)] tabular-nums'>
                  / 计划 {g.total} 篇
                </span>
              </div>
              <div className='text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                {g.meta}
              </div>
            </Card>
          ))}
        </div>

        {/* 每日成功与失败趋势图 + 待发队列积压诊断 */}
        <div className='grid grid-cols-1 gap-3.5 xl:grid-cols-12'>
          <Card className='p-5 xl:col-span-8'>
            <div className='mb-3 flex items-center justify-between'>
              <h2 className='text-card-title text-[var(--foreground-strong)]'>
                每日发文成功与异常波动趋势
              </h2>
              <span className='text-xs text-[var(--foreground-tertiary)]'>
                点击右上「失败明细下钻」可一键重放失败队列
              </span>
            </div>
            <div className='h-[236px] w-full'>
              <ChartContainer
                config={chartConfig}
                className='aspect-auto h-full w-full'
              >
                <AreaChart
                  data={trendData}
                  margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray='4 4' vertical={false} />
                  <XAxis dataKey='day' tickLine={false} axisLine={false} />
                  <YAxis tickLine={false} axisLine={false} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Area
                    type='monotone'
                    dataKey='okCount'
                    name='发布成功'
                    stroke='var(--color-okCount)'
                    fill='var(--color-okCount)'
                    fillOpacity={0.14}
                    strokeWidth={2}
                  />
                  <Area
                    type='monotone'
                    dataKey='failCount'
                    name='失败篇数'
                    stroke='var(--color-failCount)'
                    fill='var(--color-failCount)'
                    fillOpacity={0.18}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ChartContainer>
            </div>
          </Card>

          <Card className='space-y-3 p-5 xl:col-span-4'>
            <h2 className='text-card-title text-[var(--foreground-strong)]'>
              待发队列积压诊断与处置建议
            </h2>
            {[
              {
                title: '小红书 Cookie 批量过期（57 篇挂起）',
                desc: '建议在「平台账号巡检」一键下发客户端扫码续期通知，续期后重放即可恢复。',
              },
              {
                title: 'WordPress 站点宝塔 WAF 403（33 篇）',
                desc: '目标客户服务器防火墙拦截含外链图片 POST，建议指引客户白名单放行签名头。',
              },
              {
                title: '上游 429 瞬时切流（14 篇）',
                desc: '预冻结算力已全部幂等退回，点击下方按钮可立即重置回待生成队列。',
              },
            ].map((sug) => (
              <div
                key={sug.title}
                className='rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-3'
              >
                <div className='flex items-center gap-1.5 text-[13px] font-medium text-foreground'>
                  <TriangleAlert className='size-3.5 text-[var(--warning-fg)]' />
                  <span>{sug.title}</span>
                </div>
                <div className='mt-1 text-xs text-[var(--foreground-tertiary)]'>
                  {sug.desc}
                </div>
              </div>
            ))}
          </Card>
        </div>

        {/* 各渠道投递成功率对比表 */}
        <Card className='overflow-hidden p-0'>
          <div className='flex items-center justify-between border-b border-[var(--row-border)] px-5 py-3.5'>
            <h2 className='text-card-title text-[var(--foreground-strong)]'>
              各渠道投递成功率与双阶段失败归因（点击数字下钻明细）
            </h2>
            <Button
              type='button'
              variant='outline'
              size='xs'
              onClick={() => openDrilldown('all')}
            >
              <FileSpreadsheet className='size-3.5' />
              查看全量文章明细
            </Button>
          </div>
          <Table>
            <TableHeader>
              <TableRow className='hover:bg-transparent'>
                <TableHead>分发渠道</TableHead>
                <TableHead className='text-end'>计划总篇数</TableHead>
                <TableHead className='ps-6 text-end'>发布成功</TableHead>
                <TableHead className='ps-6 text-end'>生成阶段失败</TableHead>
                <TableHead className='ps-6 text-end'>投递阶段失败</TableHead>
                <TableHead className='ps-6 text-end'>端到端成功率</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {CHANNEL_COMPARE.map((row) => (
                <TableRow key={row.channel}>
                  <TableCell className='font-medium text-[var(--foreground-strong)]'>
                    {row.channel}
                  </TableCell>
                  <TableCell className='text-end font-mono tabular-nums'>
                    {row.total.toLocaleString('zh-CN')}
                  </TableCell>
                  <TableCell className='ps-6 text-end font-mono text-[var(--success-fg)] tabular-nums'>
                    {row.ok.toLocaleString('zh-CN')}
                  </TableCell>
                  <TableCell className='ps-6 text-end font-mono tabular-nums'>
                    <button
                      type='button'
                      onClick={() => openDrilldown('failed')}
                      className='text-[var(--warning-fg)] underline decoration-dotted hover:text-primary'
                    >
                      {row.genFail}
                    </button>
                  </TableCell>
                  <TableCell className='ps-6 text-end font-mono tabular-nums'>
                    <button
                      type='button'
                      onClick={() => openDrilldown('failed')}
                      className='font-medium text-[var(--danger-fg)] underline decoration-dotted hover:text-primary'
                    >
                      {row.pubFail}
                    </button>
                  </TableCell>
                  <TableCell className='ps-6 text-end font-mono font-medium tabular-nums'>
                    {row.rate}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </Main>

      {/* 960px (size="lg") 文章明细下钻与批量重放弹窗 ArticleDrilldownDialog */}
      <Dialog open={drillOpen} onOpenChange={setDrillOpen}>
        <DialogContent size='lg'>
          <DialogHeader>
            <DialogTitle>文章执行明细下钻与异常批量重放</DialogTitle>
            <DialogDescription>
              支持预览安全排版 HTML 正文，并将生成/投递失败的文章一键重置回待执行队列。
            </DialogDescription>
          </DialogHeader>

          <div className='flex flex-wrap items-center justify-between gap-2 pb-1'>
            <div className='inline-flex h-8 items-center rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-0.5 text-xs'>
              <button
                type='button'
                onClick={() => setDrillFilter('all')}
                className={`h-full rounded-[6px] px-3 ${
                  drillFilter === 'all'
                    ? 'bg-[var(--surface)] font-medium text-foreground shadow-xs'
                    : 'text-[var(--foreground-tertiary)]'
                }`}
              >
                全部抽样 ({articles.length})
              </button>
              <button
                type='button'
                onClick={() => setDrillFilter('failed')}
                className={`h-full rounded-[6px] px-3 ${
                  drillFilter === 'failed'
                    ? 'bg-[var(--surface)] font-medium text-[var(--danger-fg)] shadow-xs'
                    : 'text-[var(--foreground-tertiary)]'
                }`}
              >
                仅看失败待重放 ({failedList.length})
              </button>
            </div>

            <Button
              type='button'
              size='sm'
              disabled={failedList.length === 0}
              onClick={handleBatchReplay}
            >
              <Send className='size-3.5' />
              一键重置失败任务回队列 ({checkedIds.length || failedList.length})
            </Button>
          </div>

          <div className='max-h-[380px] overflow-y-auto rounded-[10px] border border-[var(--surface-border)]'>
            <Table>
              <TableHeader>
                <TableRow className='hover:bg-transparent'>
                  <TableHead className='w-10'>选</TableHead>
                  <TableHead>文章标题 / 单号</TableHead>
                  <TableHead>渠道目标</TableHead>
                  <TableHead>状态 / 失败原因</TableHead>
                  <TableHead className='text-end'>Tokens</TableHead>
                  <TableHead className='text-end'>预览</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleDrillList.map((art) => {
                  const checked = checkedIds.includes(art.id)
                  return (
                    <TableRow key={art.id}>
                      <TableCell>
                        <Checkbox
                          checked={checked}
                          disabled={art.status !== 'failed'}
                          onCheckedChange={(on) =>
                            setCheckedIds((prev) =>
                              on
                                ? [...prev, art.id]
                                : prev.filter((x) => x !== art.id)
                            )
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <div className='max-w-[260px] truncate font-medium text-[var(--foreground-strong)]'>
                          {art.title}
                        </div>
                        <div className='font-mono text-xs text-[var(--foreground-muted)]'>
                          {art.articleUid} · {art.customerName}
                        </div>
                      </TableCell>
                      <TableCell className='text-xs'>
                        <div>{art.channelType}</div>
                        <div className='text-[var(--foreground-tertiary)]'>
                          {art.targetName}
                        </div>
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          tone={
                            art.status === 'published'
                              ? 'success'
                              : art.status === 'queued'
                                ? 'info'
                                : 'danger'
                          }
                          label={
                            art.status === 'published'
                              ? '已发布'
                              : art.status === 'queued'
                                ? '已重置排队中'
                                : `${art.stage}失败`
                          }
                        />
                        {art.failReason && (
                          <div className='mt-0.5 max-w-[220px] truncate text-xs text-[var(--foreground-tertiary)]'>
                            {art.failReason}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className='text-end font-mono text-xs tabular-nums'>
                        {art.tokens.toLocaleString('zh-CN')}
                      </TableCell>
                      <TableCell className='text-end'>
                        <Button
                          type='button'
                          variant='outline'
                          size='xs'
                          onClick={() => setPreviewArticle(art)}
                        >
                          <Eye className='size-3' />
                          正文
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          {previewArticle && (
            <div className='rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-4'>
              <div className='mb-2 flex items-center justify-between'>
                <span className='text-[13px] font-medium text-[var(--foreground-strong)]'>
                  安全排版正文 HTML 预览 · {previewArticle.title}
                </span>
                <Button
                  type='button'
                  variant='ghost'
                  size='xs'
                  onClick={() => setPreviewArticle(null)}
                >
                  收起预览
                </Button>
              </div>
              <div
                className='space-y-2 text-xs leading-6 text-[var(--foreground-secondary)] [&_h2]:text-[13px] [&_h2]:font-medium [&_h2]:text-foreground'
                dangerouslySetInnerHTML={{
                  __html: previewArticle.htmlPreview,
                }}
              />
            </div>
          )}

          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => setDrillOpen(false)}
            >
              关闭窗口
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
