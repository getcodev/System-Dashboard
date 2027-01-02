import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { cn } from '@/lib/utils'
import {
  createDefaultDateRange,
  DateRangePicker,
} from '@/components/biz'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

const chartConfig = {
  promptK: { label: 'Prompt 输入 (千Token)', color: 'var(--chart-1)' },
  completionK: { label: 'Completion 输出 (千Token)', color: 'var(--chart-2)' },
} satisfies ChartConfig

const BY_BUSINESS = [
  { scene: '企业官网 SEO 深度文章生成', calls: '9,840', tokens: '29.6M', cost: '¥1,210.4', share: '61.0%' },
  { scene: '14 平台自媒体差异化改写', calls: '6,420', tokens: '12.4M', cost: '¥468.2', share: '23.6%' },
  { scene: '热点雷达摘要提炼与追榜', calls: '4,180', tokens: '4.2M', cost: '¥142.8', share: '7.2%' },
  { scene: 'GEO 引用诊断与 Copilot 对话', calls: '2,190', tokens: '3.9M', cost: '¥162.6', share: '8.2%' },
] as const

const BY_MODEL = [
  { channel: 'DeepSeek-V3 官方主力池', model: 'deepseek-chat', calls: '11,420', rate: '99.64%', ttft: '1.08s', cost: '¥984.0', avg: '¥0.086' },
  { channel: '通义千问 Qwen-Max 企业池', model: 'qwen-max-latest', calls: '5,890', rate: '99.41%', ttft: '1.31s', cost: '¥640.0', avg: '¥0.108' },
  { channel: '豆包 Doubao-Pro 高并发池', model: 'doubao-1.5-pro-32k', calls: '4,910', rate: '99.88%', ttft: '0.78s', cost: '¥222.0', avg: '¥0.045' },
  { channel: 'GPT-4o 海外高阶备路', model: 'gpt-4o-2024-11', calls: '410', rate: '98.92%', ttft: '2.14s', cost: '¥138.0', avg: '¥0.336' },
] as const

const TOP_FAILURES = [
  { code: 'UPSTREAM_429_RATE_LIMIT', count: 38, channel: 'DeepSeek-V3 / Azure 4o', action: '路由池已在 200ms 内无感切流至通义千问备路，客户侧零感知' },
  { code: 'CONTEXT_LENGTH_EXCEEDED', count: 11, channel: '客户超长知识库附件', action: '建议开启知识库分块检索蒸馏，限制单次引用 <= 12,000 字' },
  { code: 'UPSTREAM_GATEWAY_502', count: 6, channel: '跨境公网瞬时抖动', action: '指数退避重试 1 次后全部恢复成功' },
] as const

export function ModelOperationsStats() {
  const [dateRange, setDateRange] = useState(() =>
    createDefaultDateRange('7d')
  )
  const [scope, setScope] = useState<'pool' | 'all' | 'byok'>('pool')

  const mult = scope === 'all' ? 1.18 : scope === 'byok' ? 0.18 : 1

  const dailyBars = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => ({
        day: `12/${27 + i > 31 ? `0${27 + i - 31}` : 27 + i}`,
        promptK: Math.round((1800 + i * 160) * mult),
        completionK: Math.round((4600 + i * 390) * mult),
      })),
    [mult]
  )

  return (
    <>
      <TopBar section='运营统计中心' title='模型统计' />
      <Main>
        {/* 顶栏：范围分段器 + 日期区间选择器 */}
        <Card className='flex flex-row flex-wrap items-center justify-between gap-3 px-5 py-3'>
          <div className='inline-flex h-8 items-center rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-0.5'>
            {(
              [
                ['pool', '平台全局共享池'],
                ['all', '全量汇总口径'],
                ['byok', '客户自有模型 (BYOK)'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type='button'
                aria-pressed={scope === key}
                onClick={() => setScope(key)}
                className={cn(
                  'h-full rounded-[6px] px-3 text-xs transition-colors',
                  scope === key
                    ? 'bg-[var(--surface)] font-medium text-foreground shadow-xs'
                    : 'text-[var(--foreground-tertiary)] hover:text-foreground'
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <DateRangePicker value={dateRange} onChange={setDateRange} />
        </Card>

        {/* 核心指标卡 */}
        <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4'>
          {[
            {
              label: '周期模型总调用',
              val: Math.round(22630 * mult).toLocaleString('zh-CN'),
              unit: '次',
              sub: '环比上周 +14.2%',
            },
            {
              label: '端到端调用成功率',
              val: '99.58',
              unit: '%',
              sub: '含自动切流兜底 112 次',
            },
            {
              label: 'Prompt / Completion 占比',
              val: '28 : 72',
              unit: '%',
              sub: `总计 ${(50.1 * mult).toFixed(1)}M Tokens`,
            },
            {
              label: '预估 RMB 算力总成本',
              val: `¥${(1984 * mult).toFixed(1)}`,
              unit: '',
              sub: '单次均价 ¥0.088 · 首字 1.12s',
            },
          ].map((k) => (
            <Card key={k.label} className='p-5'>
              <div className='text-[13px] text-[var(--foreground-tertiary)]'>
                {k.label}
              </div>
              <div className='mt-2 flex items-baseline gap-1'>
                <span className='text-stat text-foreground'>{k.val}</span>
                {k.unit && (
                  <span className='text-xs text-[var(--foreground-muted)]'>
                    {k.unit}
                  </span>
                )}
              </div>
              <div className='mt-2 text-xs text-[var(--foreground-muted)] tabular-nums'>
                {k.sub}
              </div>
            </Card>
          ))}
        </div>

        {/* 3 张智能经营洞察卡 */}
        <div className='grid grid-cols-1 gap-3.5 lg:grid-cols-3'>
          {[
            {
              badge: '最高成本场景',
              tone: 'primary' as const,
              title: '企业官网 SEO 深度长文占总成本 61.0%',
              desc: '单篇平均输出 2,150 Tokens，当前算力倍率 1.25× 下毛利空间健康（约 46%）。',
            },
            {
              badge: '增速最快模型',
              tone: 'success' as const,
              title: '豆包 Doubao-Pro 调用量周环比 +38%',
              desc: '首字延迟仅 0.78s，已承接全部热点雷达实时摘要与轻量改写流量。',
            },
            {
              badge: '高集中度单点预警',
              tone: 'warning' as const,
              title: 'DeepSeek 主凭证日预算水位达 82%',
              desc: '建议在「大模型通道池 → 共享凭证」追加第二把企业备用 Key 分摊波峰 RPM。',
            },
          ].map((ins) => (
            <Card key={ins.title} className='space-y-2 p-4'>
              <div>
                <Badge variant={ins.tone}>{ins.badge}</Badge>
              </div>
              <div className='text-[13px] font-medium text-[var(--foreground-strong)]'>
                {ins.title}
              </div>
              <div className='text-xs text-[var(--foreground-tertiary)]'>
                {ins.desc}
              </div>
            </Card>
          ))}
        </div>

        {/* 每日 Token 消耗柱状趋势 + 业务场景占比表 */}
        <div className='grid grid-cols-1 gap-3.5 xl:grid-cols-12'>
          <Card className='p-5 xl:col-span-6'>
            <h2 className='text-card-title mb-3 text-[var(--foreground-strong)]'>
              每日 Prompt 与 Completion Token 吞吐分布
            </h2>
            <div className='h-[228px] w-full'>
              <ChartContainer
                config={chartConfig}
                className='aspect-auto h-full w-full'
              >
                <BarChart
                  data={dailyBars}
                  margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray='4 4' vertical={false} />
                  <XAxis dataKey='day' tickLine={false} axisLine={false} />
                  <YAxis tickLine={false} axisLine={false} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar
                    dataKey='promptK'
                    stackId='a'
                    fill='var(--color-promptK)'
                    radius={[0, 0, 4, 4]}
                  />
                  <Bar
                    dataKey='completionK'
                    stackId='a'
                    fill='var(--color-completionK)'
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ChartContainer>
            </div>
          </Card>

          <Card className='overflow-hidden p-0 xl:col-span-6'>
            <div className='border-b border-[var(--row-border)] px-5 py-3.5'>
              <h2 className='text-card-title text-[var(--foreground-strong)]'>
                按业务场景消耗占比 (byBusiness)
              </h2>
            </div>
            <Table>
              <TableHeader>
                <TableRow className='hover:bg-transparent'>
                  <TableHead>业务场景</TableHead>
                  <TableHead className='text-end'>调用次数</TableHead>
                  <TableHead className='ps-5 text-end'>Tokens</TableHead>
                  <TableHead className='ps-5 text-end'>成本 / 占比</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {BY_BUSINESS.map((b) => (
                  <TableRow key={b.scene}>
                    <TableCell className='font-medium text-foreground'>
                      {b.scene}
                    </TableCell>
                    <TableCell className='text-end font-mono text-xs tabular-nums'>
                      {b.calls}
                    </TableCell>
                    <TableCell className='ps-5 text-end font-mono text-xs tabular-nums'>
                      {b.tokens}
                    </TableCell>
                    <TableCell className='ps-5 text-end font-mono text-xs tabular-nums'>
                      {b.cost} ({b.share})
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </div>

        {/* 按模型通道成本效率明细表 + Top 上游报错归因表 */}
        <div className='grid grid-cols-1 gap-3.5 xl:grid-cols-12'>
          <Card className='overflow-hidden p-0 xl:col-span-7'>
            <div className='border-b border-[var(--row-border)] px-5 py-3.5'>
              <h2 className='text-card-title text-[var(--foreground-strong)]'>
                按模型通道成本效率明细 (byModel)
              </h2>
            </div>
            <Table>
              <TableHeader>
                <TableRow className='hover:bg-transparent'>
                  <TableHead>通道名称</TableHead>
                  <TableHead className='text-end'>调用数</TableHead>
                  <TableHead className='ps-5 text-end'>成功率</TableHead>
                  <TableHead className='ps-5 text-end'>首字延迟</TableHead>
                  <TableHead className='ps-5 text-end'>总成本 / 均价</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {BY_MODEL.map((m) => (
                  <TableRow key={m.channel}>
                    <TableCell>
                      <div className='font-medium text-[var(--foreground-strong)]'>
                        {m.channel}
                      </div>
                      <div className='font-mono text-xs text-[var(--foreground-muted)]'>
                        {m.model}
                      </div>
                    </TableCell>
                    <TableCell className='text-end font-mono text-xs tabular-nums'>
                      {m.calls}
                    </TableCell>
                    <TableCell className='ps-5 text-end font-mono text-xs text-[var(--success-fg)] tabular-nums'>
                      {m.rate}
                    </TableCell>
                    <TableCell className='ps-5 text-end font-mono text-xs tabular-nums'>
                      {m.ttft}
                    </TableCell>
                    <TableCell className='ps-5 text-end font-mono text-xs tabular-nums'>
                      {m.cost} ({m.avg})
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <Card className='overflow-hidden p-0 xl:col-span-5'>
            <div className='border-b border-[var(--row-border)] px-5 py-3.5'>
              <h2 className='text-card-title text-[var(--foreground-strong)]'>
                Top 上游报错码与排障建议 (topFailures)
              </h2>
            </div>
            <Table>
              <TableHeader>
                <TableRow className='hover:bg-transparent'>
                  <TableHead>错误码 / 次数</TableHead>
                  <TableHead>自动处置与建议</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {TOP_FAILURES.map((f) => (
                  <TableRow key={f.code}>
                    <TableCell>
                      <div className='font-mono text-xs font-medium text-[var(--danger-fg)]'>
                        {f.code}
                      </div>
                      <div className='mt-0.5 flex items-center gap-1.5 text-xs text-[var(--foreground-muted)]'>
                        <StatusBadge tone='warning' label={`${f.count} 次`} />
                        <span>{f.channel}</span>
                      </div>
                    </TableCell>
                    <TableCell className='whitespace-normal text-xs text-[var(--foreground-secondary)]'>
                      {f.action}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </div>
      </Main>
    </>
  )
}
