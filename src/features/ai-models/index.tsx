import { useMemo, useState } from 'react'
import { Activity, RefreshCw, SlidersHorizontal, Zap } from 'lucide-react'
import { toast } from 'sonner'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { BarList, CategoryBar, Tracker } from '@/components/telemetry'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { type ModelChannelItem, useMockStore } from '@/mocks/mock-db'

const SCENARIO_CONSUMPTION = [
  {
    key: 'seo-article',
    name: 'SEO 官网深度文章批量生成',
    sub: '平均 1,850 字/篇',
    value: 482600,
    formattedValue: '482.6k 点',
  },
  {
    key: 'media-rewrite',
    name: '14 自媒体平台差异化改写',
    sub: '防同质化多版本分发',
    value: 294100,
    formattedValue: '294.1k 点',
  },
  {
    key: 'kb-distill',
    name: '企业私有知识库文档蒸馏',
    sub: '产品手册问答抽取',
    value: 118400,
    formattedValue: '118.4k 点',
  },
  {
    key: 'radar-brief',
    name: '行业热点雷达选题提炼',
    sub: '实时热榜聚类跟写',
    value: 64800,
    formattedValue: '64.8k 点',
  },
  {
    key: 'title-combo',
    name: '组合引擎长尾标题语义润色',
    sub: '高频轻量请求',
    value: 31500,
    formattedValue: '31.5k 点',
  },
]

const FAILOVER_REASONS = [
  {
    key: '429',
    name: 'HTTP 429 并发速率触顶 → 毫秒级切备路',
    value: 142,
    formattedValue: '142 次',
  },
  {
    key: '502',
    name: 'HTTP 502/504 上游网关抖动 → 自动重试成功',
    value: 48,
    formattedValue: '48 次',
  },
  {
    key: 'timeout',
    name: '首 Token 超过 8s 超时阈值 → 降级高速节点',
    value: 27,
    formattedValue: '27 次',
  },
  {
    key: 'safety',
    name: '内容安全策略拦截 → 幂等退回冻结算力',
    value: 9,
    formattedValue: '9 次',
  },
]

export function AiModels() {
  const channels = useMockStore((s) => s.channels)
  const toggleChannel = useMockStore((s) => s.toggleChannel)
  const updateChannelQuota = useMockStore((s) => s.updateChannelQuota)

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [quotaInput, setQuotaInput] = useState<string>('800')

  const selectedChannel = useMemo(
    () => channels.find((c) => c.id === selectedId) ?? null,
    [channels, selectedId]
  )

  const summary = useMemo(() => {
    let totalCalls = 0
    let totalQuota = 0
    let totalUsed = 0
    let coolingReserve = 0
    let weightedSuccess = 0

    for (const ch of channels) {
      totalCalls += ch.todayCalls
      totalQuota += ch.dailyQuotaRmb
      totalUsed += ch.usedTodayRmb
      if (ch.cooling) coolingReserve += Math.max(0, ch.dailyQuotaRmb - ch.usedTodayRmb)
      weightedSuccess += ch.successRate * ch.todayCalls
    }

    const avgSuccess =
      totalCalls > 0 ? (weightedSuccess / totalCalls).toFixed(2) : '99.90'

    return {
      totalCalls,
      totalQuota,
      totalUsed,
      coolingReserve,
      remaining: Math.max(0, totalQuota - totalUsed - coolingReserve),
      avgSuccess,
      activeCount: channels.filter((c) => c.enabled).length,
    }
  }, [channels])

  const handleOpenChannel = (ch: ModelChannelItem) => {
    setSelectedId(ch.id)
    setQuotaInput(String(ch.dailyQuotaRmb))
  }

  const handleSaveQuota = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedChannel) return
    const nextQuota = Math.max(50, Number(quotaInput) || 100)
    updateChannelQuota(selectedChannel.id, nextQuota)
    toast.success(
      `已更新「${selectedChannel.name}」单日预算上限为 ¥${nextQuota.toLocaleString()}`
    )
    setSelectedId(null)
  }

  return (
    <>
      <TopBar section='核心工作台' title='大模型通道池' />

      <Main className='flex flex-1 flex-col gap-5'>
        <div className='flex flex-wrap items-end justify-between gap-3'>
          <div>
            <h1 className='text-lg font-semibold tracking-tight'>
              大模型资源池与分时健康遥测
            </h1>
            <p className='text-xs text-muted-foreground'>
              统一调度平台共享 API 凭据池、单日预算熔断水位、24 小时分时可用率与主备自动故障转移。
            </p>
          </div>
          <Button
            variant='outline'
            size='sm'
            className='h-8 text-xs'
            onClick={() =>
              toast.success('已完成全部启用通道心跳探活，主干节点响应正常')
            }
          >
            <RefreshCw className='me-1.5 size-3.5' />
            全量通道探活
          </Button>
        </div>

        {/* 顶部 3 卡遥测摘要 */}
        <div className='grid grid-cols-1 gap-3.5 lg:grid-cols-12'>
          <Card className='gap-2 py-4 shadow-2xs lg:col-span-3'>
            <CardHeader className='flex flex-row items-center justify-between px-4 pb-0'>
              <span className='text-xs text-muted-foreground'>
                今日全平台调度总请求
              </span>
              <Zap className='size-3.5 text-muted-foreground' />
            </CardHeader>
            <CardContent className='px-4'>
              <div className='font-mono text-2xl font-semibold tracking-tight tabular-nums'>
                {summary.totalCalls.toLocaleString()}
              </div>
              <div className='mt-1 text-[11px] text-muted-foreground'>
                在线承接通道 {summary.activeCount} / {channels.length} 条
              </div>
            </CardContent>
          </Card>

          <Card className='gap-2 py-4 shadow-2xs lg:col-span-3'>
            <CardHeader className='flex flex-row items-center justify-between px-4 pb-0'>
              <span className='text-xs text-muted-foreground'>
                24h 加权请求成功率
              </span>
              <Activity className='size-3.5 text-muted-foreground' />
            </CardHeader>
            <CardContent className='px-4'>
              <div className='font-mono text-2xl font-semibold tracking-tight tabular-nums'>
                {summary.avgSuccess}%
              </div>
              <div className='mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground'>
                <span className='size-1.5 rounded-full bg-emerald-500' />
                <span>主备自动降级已吸收 217 次瞬时波动</span>
              </div>
            </CardContent>
          </Card>

          <Card className='gap-2.5 py-4 shadow-2xs lg:col-span-6'>
            <CardHeader className='flex flex-row items-baseline justify-between px-4 pb-0'>
              <span className='text-xs text-muted-foreground'>
                平台共享凭据池今日预算水位（自动熔断保护）
              </span>
              <span className='font-mono text-xs font-semibold tabular-nums'>
                ¥{summary.totalUsed.toFixed(0)} / ¥{summary.totalQuota}
              </span>
            </CardHeader>
            <CardContent className='px-4'>
              <CategoryBar
                segments={[
                  {
                    key: 'used',
                    label: '今日已消耗 (¥)',
                    value: Math.round(summary.totalUsed),
                    tone: 'ink',
                  },
                  {
                    key: 'cooling',
                    label: '限流冷却预留 (¥)',
                    value: Math.round(summary.coolingReserve),
                    tone: 'amber',
                  },
                  {
                    key: 'free',
                    label: '剩余可用额度 (¥)',
                    value: Math.round(summary.remaining),
                    tone: 'muted',
                  },
                ]}
              />
            </CardContent>
          </Card>
        </div>

        {/* 通道池列表 + 24h Tracker */}
        <Card className='gap-0 overflow-hidden py-0 shadow-2xs'>
          <CardHeader className='border-b border-border/80 bg-muted/25 px-5 py-3.5'>
            <div className='flex flex-wrap items-center justify-between gap-2'>
              <CardTitle className='text-sm font-semibold'>
                上游模型通道矩阵与 24 小时分时健康度
              </CardTitle>
              <div className='flex items-center gap-3 text-[11px] text-muted-foreground'>
                <span className='inline-flex items-center gap-1'>
                  <span className='size-2 rounded-[2px] bg-emerald-500' />
                  健康
                </span>
                <span className='inline-flex items-center gap-1'>
                  <span className='size-2 rounded-[2px] bg-amber-500' />
                  高延迟/限流
                </span>
                <span className='inline-flex items-center gap-1'>
                  <span className='size-2 rounded-[2px] bg-rose-500' />
                  熔断切换
                </span>
              </div>
            </div>
          </CardHeader>

          <CardContent className='divide-y divide-border/70 p-0'>
            {channels.map((ch) => {
              const usagePct = Math.min(
                100,
                Math.round((ch.usedTodayRmb / Math.max(1, ch.dailyQuotaRmb)) * 100)
              )
              return (
                <div
                  key={ch.id}
                  className={cn(
                    'grid grid-cols-1 items-center gap-4 px-5 py-4 transition-colors lg:grid-cols-12',
                    !ch.enabled && 'bg-muted/20 opacity-70'
                  )}
                >
                  {/* 左侧：通道身份与定价 */}
                  <div className='space-y-1 lg:col-span-4'>
                    <div className='flex flex-wrap items-center gap-2'>
                      <span
                        className={cn(
                          'size-2 shrink-0 rounded-full',
                          !ch.enabled
                            ? 'bg-zinc-400'
                            : ch.cooling
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                        )}
                      />
                      <span className='text-sm font-semibold'>{ch.name}</span>
                      <Badge
                        variant='outline'
                        className='h-5 rounded px-1.5 text-[10px] font-normal'
                      >
                        {ch.roleLabel}
                      </Badge>
                    </div>
                    <div className='flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-muted-foreground'>
                      <code className='font-mono text-foreground/85'>
                        {ch.modelCode}
                      </code>
                      <span>·</span>
                      <span>{ch.provider}</span>
                    </div>
                    <div className='font-mono text-[11px] text-muted-foreground tabular-nums'>
                      成本：输入 ¥{ch.inputPriceRmb.toFixed(1)} / 输出 ¥
                      {ch.outputPriceRmb.toFixed(1)}（每百万 Token）
                    </div>
                  </div>

                  {/* 中间：24h Tracker 分时健康度 */}
                  <div className='space-y-1.5 lg:col-span-5'>
                    <div className='flex items-center justify-between text-[11px] text-muted-foreground tabular-nums'>
                      <span>
                        今日调用{' '}
                        <strong className='font-mono font-medium text-foreground'>
                          {ch.todayCalls.toLocaleString()}
                        </strong>{' '}
                        次 · 平均首字{' '}
                        <strong className='font-mono font-medium text-foreground'>
                          {ch.avgLatencyMs}ms
                        </strong>
                      </span>
                      <span className='font-mono font-medium text-foreground'>
                        {ch.successRate.toFixed(2)}%
                      </span>
                    </div>
                    <Tracker data={ch.slots24h} className='h-5' />
                  </div>

                  {/* 右侧：日预算水位 + 开关 + 抽屉 */}
                  <div className='flex items-center justify-between gap-4 lg:col-span-3 lg:justify-end'>
                    <div className='min-w-[112px] text-end'>
                      <div className='font-mono text-xs font-medium tabular-nums'>
                        ¥{ch.usedTodayRmb.toFixed(0)}{' '}
                        <span className='text-muted-foreground'>
                          / ¥{ch.dailyQuotaRmb}
                        </span>
                      </div>
                      <div className='mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted'>
                        <div
                          style={{ width: `${usagePct}%` }}
                          className={cn(
                            'h-full rounded-full transition-all',
                            usagePct >= 85 ? 'bg-amber-500' : 'bg-foreground'
                          )}
                        />
                      </div>
                    </div>

                    <Switch
                      checked={ch.enabled}
                      onCheckedChange={() => {
                        toggleChannel(ch.id)
                        toast.success(
                          ch.enabled
                            ? `已将「${ch.name}」切出在线流量池`
                            : `已将「${ch.name}」重新并入在线流量池`
                        )
                      }}
                      aria-label={`切换 ${ch.name} 启用状态`}
                    />

                    <Button
                      variant='outline'
                      size='sm'
                      className='h-8 px-2.5 text-xs'
                      onClick={() => handleOpenChannel(ch)}
                    >
                      <SlidersHorizontal className='me-1 size-3.5' />
                      治理
                    </Button>
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>

        {/* 底部双栏归因 */}
        <div className='grid grid-cols-1 gap-4 lg:grid-cols-2'>
          <Card className='gap-3 py-4 shadow-2xs'>
            <CardHeader className='px-5 pb-0'>
              <CardTitle className='text-sm font-semibold'>
                各业务场景今日算力消耗分布
              </CardTitle>
            </CardHeader>
            <CardContent className='px-5'>
              <BarList data={SCENARIO_CONSUMPTION} />
            </CardContent>
          </Card>

          <Card className='gap-3 py-4 shadow-2xs'>
            <CardHeader className='px-5 pb-0'>
              <CardTitle className='text-sm font-semibold'>
                近 24 小时上游波动与自动降级归因
              </CardTitle>
            </CardHeader>
            <CardContent className='px-5'>
              <BarList data={FAILOVER_REASONS} />
            </CardContent>
          </Card>
        </div>
      </Main>

      {/* 单通道配额与调用抽屉 */}
      <Sheet
        open={!!selectedChannel}
        onOpenChange={(open) => !open && setSelectedId(null)}
      >
        <SheetContent className='sm:max-w-[460px]'>
          {selectedChannel && (
            <>
              <SheetHeader className='text-start'>
                <SheetTitle className='text-base font-semibold'>
                  {selectedChannel.name} · 通道参数治理
                </SheetTitle>
                <SheetDescription className='text-xs'>
                  模型标识：<code className='font-mono'>{selectedChannel.modelCode}</code> ·
                  密钥采用 AES-256-GCM 密文存储，前端仅支持覆写与限额治理。
                </SheetDescription>
              </SheetHeader>

              <form onSubmit={handleSaveQuota} className='mt-6 space-y-5 px-4'>
                <div className='rounded-lg border border-border/80 bg-muted/25 p-3.5 text-xs'>
                  <div className='flex justify-between'>
                    <span className='text-muted-foreground'>今日累计消耗</span>
                    <span className='font-mono font-semibold tabular-nums'>
                      ¥{selectedChannel.usedTodayRmb.toFixed(2)}
                    </span>
                  </div>
                  <div className='mt-1.5 flex justify-between'>
                    <span className='text-muted-foreground'>平均首字延迟</span>
                    <span className='font-mono tabular-nums'>
                      {selectedChannel.avgLatencyMs} ms
                    </span>
                  </div>
                  <div className='mt-1.5 flex justify-between'>
                    <span className='text-muted-foreground'>API 密钥掩码</span>
                    <span className='font-mono'>sk-getfa-••••••••9f4a</span>
                  </div>
                </div>

                <div className='space-y-1.5'>
                  <Label htmlFor='daily-quota' className='text-xs'>
                    单日自动熔断预算上限（元 / RMB）
                  </Label>
                  <Input
                    id='daily-quota'
                    type='number'
                    min={50}
                    step={50}
                    value={quotaInput}
                    onChange={(e) => setQuotaInput(e.target.value)}
                    className='h-9 font-mono text-sm tabular-nums'
                  />
                  <p className='text-[11px] text-muted-foreground'>
                    达到该金额阈值后网关自动将该通道置为冷却态，新请求无缝切往同级备路。
                  </p>
                </div>

                <div className='space-y-2'>
                  <Label className='text-xs'>最近 3 笔网关调度采样</Label>
                  <div className='divide-y divide-border/70 rounded-lg border border-border/80 text-[11px]'>
                    {[
                      {
                        time: '22:18:42',
                        tenant: '@hengtai_mfg',
                        tokens: '2,410 tok',
                        ms: `${selectedChannel.avgLatencyMs - 40}ms`,
                      },
                      {
                        time: '22:17:19',
                        tenant: '@huahang_cargo',
                        tokens: '3,180 tok',
                        ms: `${selectedChannel.avgLatencyMs + 25}ms`,
                      },
                      {
                        time: '22:15:04',
                        tenant: '@beian_beauty',
                        tokens: '1,920 tok',
                        ms: `${selectedChannel.avgLatencyMs - 12}ms`,
                      },
                    ].map((row) => (
                      <div
                        key={row.time}
                        className='flex items-center justify-between px-3 py-2 font-mono tabular-nums'
                      >
                        <span className='text-muted-foreground'>{row.time}</span>
                        <span>{row.tenant}</span>
                        <span>{row.tokens}</span>
                        <span className='text-emerald-600 dark:text-emerald-400'>
                          200 · {row.ms}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className='flex justify-end gap-2 pt-2'>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    onClick={() => setSelectedId(null)}
                  >
                    关闭
                  </Button>
                  <Button type='submit' size='sm'>
                    保存熔断限额
                  </Button>
                </div>
              </form>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}
