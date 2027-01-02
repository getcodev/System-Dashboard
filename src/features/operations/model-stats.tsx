import { useCallback, useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowUpRight, Sparkles, TrendingUp } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import {
  type ModelStatsOverviewResponse,
  type ModelStatsScope,
  type StatsRangeKey,
} from '@/contracts/admin-dto'
import { notifyAdminError, operationsAdminService } from '@/services/admin'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { Progress } from '@/components/ui/progress'
import { StatusIcon } from '@/components/ui/status-icon'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

const modelTrendConfig = {
  totalTokens: { label: '总推理 Tokens', color: 'var(--primary)' },
} satisfies ChartConfig

export function ModelStatsPanel({
  range,
  scope,
  refreshTick,
}: {
  range: StatsRangeKey
  scope: ModelStatsScope
  refreshTick: number
}) {
  const [data, setData] = useState<ModelStatsOverviewResponse | null>(null)

  const loadData = useCallback(async () => {
    try {
      const res = await operationsAdminService.getModelStats(range, scope)
      setData(res)
    } catch (err) {
      notifyAdminError(err, '加载大模型统计失败')
    }
  }, [range, scope])

  useEffect(() => {
    void loadData()
  }, [loadData, refreshTick])

  if (!data) return null

  return (
    <>
      {/* 口径提示条 */}
      <Alert variant='info' className='py-2.5'>
        <StatusIcon tone='primary' size={16} />
        <AlertDescription className='mt-0 flex flex-1 flex-wrap items-center justify-between gap-2 text-xs'>
          <span>{data.scopeNotice}</span>
          <Button variant='ghost' size='xs' asChild>
            <Link to='/ai-models' search={{ tab: 'channels' }}>
              进入大模型六层调度池
              <ArrowUpRight className='size-3.5' />
            </Link>
          </Button>
        </AlertDescription>
      </Alert>

      {/* 8 核心指标矩阵（4x2 紧凑卡片） */}
      <div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
        {[
          {
            label: '调度总请求次数',
            val: data.summary.calls.toLocaleString(),
            sub: `环比 ${data.summary.callChangePct ? `+${data.summary.callChangePct}%` : '-'}`,
          },
          {
            label: '推理综合成功率',
            val: `${data.summary.successRate}%`,
            sub: `成功 ${data.summary.successCalls} / 失败 ${data.summary.failedCalls}`,
          },
          {
            label: '总消耗 Token 规模',
            val: `${(data.summary.totalTokens / 10000).toFixed(1)} 万`,
            sub: `输入 ${data.summary.promptShare}% · 输出 ${data.summary.completionShare}%`,
          },
          {
            label: '折算现金总成本 (RMB)',
            val: `¥${data.summary.estimatedCostRmb.toFixed(2)}`,
            sub: `上期 ¥${data.summary.previousCostRmb.toFixed(2)}`,
          },
          {
            label: '单次平均吞吐 Token',
            val: data.summary.avgTokens.toLocaleString(),
            sub: `输入 ${(data.summary.promptTokens / Math.max(1, data.summary.calls)).toFixed(0)} Tok/次`,
          },
          {
            label: '单次平均折算成本',
            val: `¥${data.summary.avgCostRmb.toFixed(4)}`,
            sub: scope === 'custom' ? '客户自有密钥免平台成本' : '按通道实时单价核算',
          },
          {
            label: '平均端到端延迟',
            val: data.summary.avgLatencyMs
              ? `${(data.summary.avgLatencyMs / 1000).toFixed(2)} s`
              : '-',
            sub: '含长文流式输出完整耗时',
          },
          {
            label: '资源池在线健康度',
            val: `${data.channelHealth.enabledChannels} / ${data.channelHealth.totalChannels}`,
            sub: `冷却通道 ${data.channelHealth.coolingChannels} · 配额预警 ${data.channelHealth.quotaAlertCount}`,
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className='rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] px-4 py-3 shadow-[var(--shadow-card)]'
          >
            <div className='text-xs text-[var(--foreground-tertiary)]'>
              {kpi.label}
            </div>
            <div className='mt-1 font-mono text-[20px] font-medium text-[var(--foreground-strong)] tabular-nums'>
              {kpi.val}
            </div>
            <div className='mt-1 truncate font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
              {kpi.sub}
            </div>
          </div>
        ))}
      </div>

      {/* 3 张自动洞察卡 + Token 日趋势 */}
      <div className='grid grid-cols-1 gap-3.5 lg:grid-cols-[1.35fr_1fr]'>
        <div className='rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]'>
          <div className='mb-3 flex items-center justify-between'>
            <div>
              <div className='text-[14px] font-medium text-[var(--foreground-strong)]'>
                按日总 Token 吞吐曲线
              </div>
              <div className='text-xs text-[var(--foreground-tertiary)]'>
                周期：{data.rangeLabel} · 采样于 {data.refreshedAt}
              </div>
            </div>
            <TrendingUp className='size-4 text-primary' />
          </div>

          <ChartContainer
            config={modelTrendConfig}
            className='aspect-auto h-[210px] w-full'
          >
            <AreaChart
              data={data.dailyTrend}
              margin={{ top: 6, right: 8, left: -8, bottom: 0 }}
            >
              <CartesianGrid vertical={false} strokeDasharray='3 3' />
              <XAxis dataKey='date' tickLine={false} axisLine={false} />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) => `${Math.round(v / 10000)}w`}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Area
                type='monotone'
                dataKey='totalTokens'
                stroke='var(--color-totalTokens)'
                fill='var(--color-totalTokens)'
                fillOpacity={0.18}
                strokeWidth={2}
              />
            </AreaChart>
          </ChartContainer>
        </div>

        <div className='space-y-2.5 rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]'>
          <div className='flex items-center gap-1.5 text-[14px] font-medium text-[var(--foreground-strong)]'>
            <Sparkles className='size-4 text-primary' />
            <span>成本结构洞察与共享账号水位</span>
          </div>
          {data.insights.map((ins) => (
            <div
              key={ins.key}
              className='rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-2.5'
            >
              <div className='flex items-center justify-between gap-2'>
                <span className='text-xs text-[var(--foreground-tertiary)]'>
                  {ins.title}
                </span>
                <Badge variant={ins.tone === 'warn' ? 'warning' : 'primary'}>
                  {ins.headline}
                </Badge>
              </div>
              <div className='mt-1 text-xs leading-5 text-[var(--foreground-secondary)]'>
                {ins.detail}
              </div>
            </div>
          ))}

          {data.channelHealth.alerts.map((al) => (
            <div key={al.id} className='space-y-1 pt-1'>
              <div className='flex items-center justify-between text-xs'>
                <span className='font-medium text-foreground'>{al.name}</span>
                <span className='font-mono text-[var(--warning-fg)] tabular-nums'>
                  日预算已用 {al.usagePct}%
                </span>
              </div>
              <Progress value={al.usagePct} tone='warning' className='h-1.5' />
            </div>
          ))}
        </div>
      </div>

      {/* 11 列按业务场景核算表 */}
      <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] shadow-[var(--shadow-card)]'>
        <div className='border-b border-[var(--row-border)] px-4 py-3 text-[14px] font-medium text-[var(--foreground-strong)]'>
          按业务场景消耗与单位成本分摊表（11 列完整契约）
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>业务场景</TableHead>
              <TableHead className='text-end'>总调用</TableHead>
              <TableHead className='text-end'>成功率</TableHead>
              <TableHead className='text-end'>输入 Tokens</TableHead>
              <TableHead className='text-end'>输出 Tokens</TableHead>
              <TableHead className='text-end'>总 Tokens</TableHead>
              <TableHead className='text-end'>Token 占比</TableHead>
              <TableHead className='text-end'>折算成本 (¥)</TableHead>
              <TableHead className='text-end'>成本占比</TableHead>
              <TableHead className='text-end'>单次均价</TableHead>
              <TableHead className='ps-5'>平均耗时</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.byBusiness.map((row) => (
              <TableRow key={row.bizKey}>
                <TableCell className='font-medium text-foreground'>
                  {row.bizLabel}
                </TableCell>
                <TableCell className='text-end font-mono tabular-nums'>
                  {row.calls.toLocaleString()}
                </TableCell>
                <TableCell className='text-end font-mono tabular-nums'>
                  {row.successRate}%
                </TableCell>
                <TableCell className='text-end font-mono text-xs text-[var(--foreground-secondary)] tabular-nums'>
                  {row.promptTokens.toLocaleString()}
                </TableCell>
                <TableCell className='text-end font-mono text-xs text-[var(--foreground-secondary)] tabular-nums'>
                  {row.completionTokens.toLocaleString()}
                </TableCell>
                <TableCell className='text-end font-mono font-medium tabular-nums'>
                  {row.totalTokens.toLocaleString()}
                </TableCell>
                <TableCell className='text-end font-mono tabular-nums'>
                  {row.tokenShare}%
                </TableCell>
                <TableCell className='text-end font-mono font-medium text-primary tabular-nums'>
                  ¥{row.estimatedCostRmb.toFixed(2)}
                </TableCell>
                <TableCell className='text-end font-mono tabular-nums'>
                  {row.costShare}%
                </TableCell>
                <TableCell className='text-end font-mono text-xs tabular-nums'>
                  ¥{row.avgCostRmb.toFixed(4)}
                </TableCell>
                <TableCell className='ps-5 font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                  {row.avgLatencyMs ? `${(row.avgLatencyMs / 1000).toFixed(1)}s` : '-'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* 按模型与供应商核算表 */}
      <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] shadow-[var(--shadow-card)]'>
        <div className='border-b border-[var(--row-border)] px-4 py-3 text-[14px] font-medium text-[var(--foreground-strong)]'>
          按上游供应商与模型编码明细对账表
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>供应商</TableHead>
              <TableHead>模型编码 (modelCode)</TableHead>
              <TableHead>归属口径</TableHead>
              <TableHead className='text-end'>调用次数</TableHead>
              <TableHead className='text-end'>成功率</TableHead>
              <TableHead className='text-end'>总 Tokens</TableHead>
              <TableHead className='text-end'>折算成本 (¥)</TableHead>
              <TableHead className='ps-5'>平均耗时</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.byModel.map((m) => (
              <TableRow key={`${m.provider}-${m.modelCode}`}>
                <TableCell className='font-medium'>{m.providerLabel}</TableCell>
                <TableCell className='font-mono text-xs'>{m.modelCode}</TableCell>
                <TableCell>
                  <Badge
                    variant={
                      m.providerScope === 'platform' ? 'primary' : 'neutral'
                    }
                  >
                    {m.providerScope === 'platform' ? '平台资源池' : '客户自有'}
                  </Badge>
                </TableCell>
                <TableCell className='text-end font-mono tabular-nums'>
                  {m.calls.toLocaleString()}
                </TableCell>
                <TableCell className='text-end font-mono tabular-nums'>
                  <StatusBadge tone='success' label={`${m.successRate}%`} />
                </TableCell>
                <TableCell className='text-end font-mono tabular-nums'>
                  {m.totalTokens.toLocaleString()}
                </TableCell>
                <TableCell className='text-end font-mono font-medium tabular-nums'>
                  ¥{m.estimatedCostRmb.toFixed(2)}
                </TableCell>
                <TableCell className='ps-5 font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                  {m.avgLatencyMs ? `${(m.avgLatencyMs / 1000).toFixed(1)}s` : '-'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  )
}
