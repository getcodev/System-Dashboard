import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowUpRight, Download, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import {
  BarList,
  Sparkline,
  SvgTelemetryChart,
  Tracker,
} from '@/components/telemetry'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { PLAN_CATALOG, generateTrendSeries, useMockStore } from '@/mocks/mock-db'

const RECENT_TASKS = [
  {
    id: 'T-9081',
    title: '冬季精密设备维保指南',
    client: '恒泰精密',
    channel: '企业官网 · PBootCMS',
    time: '08:28:14',
    credits: '120 点',
    status: 'ok' as const,
    statusText: '已发布',
  },
  {
    id: 'T-9080',
    title: '敏感肌屏障修护成分解析',
    client: '北岸美妆',
    channel: '微信公众号',
    time: '08:26:52',
    credits: '86 点',
    status: 'ok' as const,
    statusText: '已发布',
  },
  {
    id: 'T-9079',
    title: '全屋定制板材环保等级对照',
    client: '森和家居',
    channel: '百家号',
    time: '08:24:09',
    credits: '—',
    status: 'run' as const,
    statusText: '生成中',
  },
  {
    id: 'T-9078',
    title: '企业股权激励税务合规实务',
    client: '瑞德财税',
    channel: '今日头条',
    time: '08:19:33',
    credits: '95 点',
    status: 'warn' as const,
    statusText: '待审核',
  },
  {
    id: 'T-9077',
    title: '工商业分布式储能并网流程',
    client: '中科储能',
    channel: '搜狐号',
    time: '08:14:05',
    credits: '110 点',
    status: 'ok' as const,
    statusText: '已发布',
  },
]

export function Dashboard() {
  const [range, setRange] = useState<7 | 14 | 30>(14)
  const clients = useMockStore((s) => s.clients)
  const channels = useMockStore((s) => s.channels)

  const trendData = useMemo(() => generateTrendSeries(range), [range])

  const planDistribution = useMemo(() => {
    const baseCounts: Record<string, number> = {
      pro: 543,
      standard: 431,
      flagship: 334,
      trial: 186,
    }
    return PLAN_CATALOG.map((p) => ({
      key: p.code,
      name: p.name,
      sub: p.productName,
      value: (baseCounts[p.code] ?? 100) + clients.filter((c) => c.planCode === p.code).length,
      formattedValue: `${((baseCounts[p.code] ?? 100) + clients.filter((c) => c.planCode === p.code).length).toLocaleString('zh-CN')} 户`,
    })).sort((a, b) => b.value - a.value)
  }, [clients])

  const primaryChannel = channels[0]
  const enabledChannels = channels.filter((c) => c.enabled).length
  const coolingChannels = channels.filter((c) => c.cooling).length

  const kpis = [
    {
      label: '终端客户规模',
      value: (2822 + clients.length).toLocaleString('zh-CN'),
      unit: '户',
      delta: '↑ 8.4%',
      deltaUp: true,
      sub: '今日新增 24 户',
      spark: [2410, 2460, 2515, 2590, 2640, 2710, 2785, 2846],
    },
    {
      label: '有效付费会员',
      value: '1,392',
      unit: '户',
      delta: '↑ 5.2%',
      deltaUp: true,
      sub: '试用中 186 户',
      spark: [1180, 1210, 1235, 1260, 1295, 1320, 1360, 1392],
    },
    {
      label: '今日发布成功',
      value: '1,284',
      unit: '篇',
      delta: '98.6%',
      deltaUp: true,
      sub: '成功率 · 运行中 38',
      spark: [920, 1040, 980, 1120, 1165, 1090, 1215, 1284],
    },
    {
      label: '平台模型成本',
      value: '¥286.42',
      unit: '',
      delta: '↓ 3.1%',
      deltaUp: true,
      sub: '今日 14,634 次调用',
      spark: [320, 312, 334, 298, 305, 295, 291, 286],
    },
    {
      label: '今日算力消耗',
      value: '48,620',
      unit: '点',
      delta: '2.84M',
      deltaUp: true,
      sub: '总可用 · 冻结 7.4K',
      spark: [36200, 39400, 41000, 43800, 42100, 45900, 47200, 48620],
    },
  ]

  return (
    <>
      <TopBar section='核心工作台' title='经营总览' />

      <Main className='flex flex-1 flex-col gap-4'>
        {/* Page Heading */}
        <div className='flex flex-wrap items-end justify-between gap-3'>
          <div>
            <div className='flex items-center gap-2'>
              <h1 className='text-xl font-semibold tracking-tight text-foreground'>
                经营总览
              </h1>
              <span className='inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2 py-0.5 text-[11px] text-muted-foreground'>
                <span className='size-1.5 rounded-full bg-emerald-500' />
                遥测在线 · 60s
              </span>
            </div>
            <p className='mt-0.5 text-xs text-muted-foreground'>
              查看客户规模、跨渠道内容发布吞吐及平台模型算力实时水位。
            </p>
          </div>

          <div className='flex items-center gap-2'>
            <div
              role='group'
              aria-label='时间窗口'
              className='inline-flex h-8 items-center rounded-md border border-border bg-muted/50 p-0.5 text-xs'
            >
              {([7, 14, 30] as const).map((d) => (
                <button
                  key={d}
                  type='button'
                  onClick={() => setRange(d)}
                  className={
                    range === d
                      ? 'rounded-[5px] bg-card px-2.5 py-1 font-medium text-foreground shadow-2xs'
                      : 'px-2.5 py-1 text-muted-foreground hover:text-foreground'
                  }
                >
                  近 {d} 天
                </button>
              ))}
            </div>

            <Button
              variant='outline'
              size='sm'
              className='h-8 text-xs'
              onClick={() => toast.success('已同步最新遥测快照')}
            >
              <RefreshCw className='size-3.5' />
              刷新
            </Button>
            <Button
              size='sm'
              className='h-8 text-xs'
              onClick={() => toast.info('预览提示：正式环境将导出当前区间 CSV/PDF 经营简报')}
            >
              <Download className='size-3.5' />
              导出简报
            </Button>
          </div>
        </div>

        {/* 5 Telemetry Metric Cards (Pure Ink Numbers + Micro SVG Sparkline) */}
        <section className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5'>
          {kpis.map((kpi) => (
            <Card key={kpi.label} className='gap-0 py-3.5 shadow-2xs'>
              <CardContent className='px-4'>
                <div className='text-xs text-muted-foreground'>{kpi.label}</div>
                <div className='mt-2 flex items-end justify-between gap-2'>
                  <div className='flex items-baseline gap-1'>
                    <span className='text-[22px] leading-none font-semibold tracking-tight tabular-nums text-foreground'>
                      {kpi.value}
                    </span>
                    {kpi.unit && (
                      <span className='text-xs text-muted-foreground'>
                        {kpi.unit}
                      </span>
                    )}
                  </div>
                  <Sparkline data={kpi.spark} width={68} height={24} tone='ink' />
                </div>
                <div className='mt-2.5 flex items-center gap-2 border-t border-border/60 pt-2 text-[11px] text-muted-foreground'>
                  <span className='font-medium tabular-nums text-emerald-600 dark:text-emerald-400'>
                    {kpi.delta}
                  </span>
                  <span className='h-2.5 w-px bg-border' />
                  <span className='truncate'>{kpi.sub}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </section>

        {/* Main Telemetry Grid: Left SVG Trend (8 cols) + Right Resource & Plan Stack (4 cols) */}
        <section className='grid grid-cols-1 gap-3.5 lg:grid-cols-12'>
          <Card className='gap-3 py-4 shadow-2xs lg:col-span-8'>
            <CardHeader className='flex-row items-start justify-between gap-2 px-5 pb-0'>
              <div>
                <CardTitle className='text-sm font-semibold'>
                  全渠道内容发布趋势
                </CardTitle>
                <CardDescription className='text-xs'>
                  移动光标可磁吸读取单日网站与自媒体成功开篇吞吐量
                </CardDescription>
              </div>
              <Link
                to='/module/$slug'
                params={{ slug: 'article-stats' }}
                className='inline-flex items-center gap-0.5 text-xs text-muted-foreground hover:text-foreground'
              >
                发文归因
                <ArrowUpRight className='size-3.5' />
              </Link>
            </CardHeader>
            <CardContent className='px-5'>
              <SvgTelemetryChart
                data={trendData}
                primaryLabel='网站发布'
                secondaryLabel='自媒体发布'
                unit=' 篇'
                height={222}
              />
              <div className='mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 text-xs text-muted-foreground'>
                <span>
                  今日累计 <strong className='tabular-nums text-foreground'>1,284 篇</strong>
                </span>
                <span>
                  较昨日均值{' '}
                  <strong className='tabular-nums text-emerald-600 dark:text-emerald-400'>
                    +12.8%
                  </strong>
                </span>
                <span>
                  全渠道综合成功率{' '}
                  <strong className='tabular-nums text-foreground'>98.6%</strong>
                </span>
              </div>
            </CardContent>
          </Card>

          <div className='flex flex-col gap-3.5 lg:col-span-4'>
            {/* Resource Health & 24h Tracker */}
            <Card className='gap-3 py-4 shadow-2xs'>
              <CardHeader className='flex-row items-center justify-between px-4.5 pb-0'>
                <div>
                  <CardTitle className='text-sm font-semibold'>
                    资源池运行状态
                  </CardTitle>
                  <CardDescription className='text-xs'>
                    主力生成通道近 24 小时分时可用率
                  </CardDescription>
                </div>
                <Link
                  to='/ai-models'
                  className='inline-flex items-center gap-0.5 text-xs text-muted-foreground hover:text-foreground'
                >
                  通道池
                  <ArrowUpRight className='size-3.5' />
                </Link>
              </CardHeader>
              <CardContent className='flex flex-col gap-3 px-4.5'>
                {primaryChannel && <Tracker data={primaryChannel.slots24h} />}

                <div className='grid grid-cols-2 divide-x divide-border border-t border-border/70 pt-2.5 text-xs'>
                  <div className='pr-3'>
                    <div className='text-[11px] text-muted-foreground'>
                      在线模型通道
                    </div>
                    <div className='mt-0.5 text-base font-semibold tabular-nums text-foreground'>
                      {enabledChannels}{' '}
                      <span className='text-xs font-normal text-muted-foreground'>
                        / {channels.length}
                      </span>
                    </div>
                    <div className='text-[11px] text-muted-foreground'>
                      {coolingChannels > 0
                        ? `${coolingChannels} 条限流冷却中`
                        : '全部响应正常'}
                    </div>
                  </div>
                  <div className='pl-3'>
                    <div className='text-[11px] text-muted-foreground'>
                      绑定自媒体账号
                    </div>
                    <div className='mt-0.5 text-base font-semibold tabular-nums text-foreground'>
                      426{' '}
                      <span className='text-xs font-normal text-muted-foreground'>
                        个
                      </span>
                    </div>
                    <div className='text-[11px] text-muted-foreground'>
                      正常 418 · 授权临期 8
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Plan Distribution BarList */}
            <Card className='flex-1 gap-3 py-4 shadow-2xs'>
              <CardHeader className='flex-row items-center justify-between px-4.5 pb-0'>
                <div>
                  <CardTitle className='text-sm font-semibold'>
                    会员套餐持有分布
                  </CardTitle>
                  <CardDescription className='text-xs'>
                    近 30 天续费率 86.4%
                  </CardDescription>
                </div>
                <Link
                  to='/users'
                  className='inline-flex items-center gap-0.5 text-xs text-muted-foreground hover:text-foreground'
                >
                  客户列表
                  <ArrowUpRight className='size-3.5' />
                </Link>
              </CardHeader>
              <CardContent className='px-4.5'>
                <BarList data={planDistribution} />
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Bottom Operational Row: Recent Tasks Table (7 cols) + Pending Inbox (5 cols) */}
        <section className='grid grid-cols-1 gap-3.5 lg:grid-cols-12'>
          <Card className='gap-0 overflow-hidden py-0 shadow-2xs lg:col-span-7'>
            <CardHeader className='flex-row items-center justify-between px-5 py-3.5'>
              <div>
                <CardTitle className='text-sm font-semibold'>
                  最近发布执行流
                </CardTitle>
                <CardDescription className='text-xs'>
                  跨企业 CMS 站点与自媒体平台的实时任务队列
                </CardDescription>
              </div>
              <Link
                to='/module/$slug'
                params={{ slug: 'self-media-tasks' }}
                className='inline-flex items-center gap-0.5 text-xs text-muted-foreground hover:text-foreground'
              >
                全部任务
                <ArrowUpRight className='size-3.5' />
              </Link>
            </CardHeader>
            <div className='overflow-x-auto border-t border-border/70'>
              <table className='w-full border-collapse text-left text-xs'>
                <thead>
                  <tr className='border-b border-border/70 bg-muted/40 text-[11px] text-muted-foreground'>
                    <th className='px-5 py-2.5 font-medium'>稿件标题 / 客户</th>
                    <th className='px-3 py-2.5 font-medium'>目标渠道</th>
                    <th className='px-3 py-2.5 font-medium'>更新时间</th>
                    <th className='px-3 py-2.5 font-medium'>算力结算</th>
                    <th className='px-5 py-2.5 text-right font-medium'>状态</th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-border/60'>
                  {RECENT_TASKS.map((task) => (
                    <tr key={task.id} className='hover:bg-muted/30'>
                      <td className='px-5 py-2.5'>
                        <span className='font-medium text-foreground'>
                          {task.title}
                        </span>
                        <span className='ml-1.5 text-muted-foreground'>
                          · {task.client}
                        </span>
                      </td>
                      <td className='px-3 py-2.5 text-muted-foreground'>
                        {task.channel}
                      </td>
                      <td className='px-3 py-2.5 font-mono text-[11px] tabular-nums text-muted-foreground'>
                        {task.time}
                      </td>
                      <td className='px-3 py-2.5 tabular-nums text-foreground'>
                        {task.credits}
                      </td>
                      <td className='px-5 py-2.5 text-right'>
                        <span className='inline-flex items-center gap-1.5 text-[11px] font-medium text-foreground'>
                          <span
                            className={
                              task.status === 'ok'
                                ? 'size-1.5 rounded-full bg-emerald-500'
                                : task.status === 'run'
                                  ? 'size-1.5 rounded-full bg-sky-500'
                                  : 'size-1.5 rounded-full bg-amber-500'
                            }
                          />
                          {task.statusText}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className='gap-0 py-0 shadow-2xs lg:col-span-5'>
            <CardHeader className='flex-row items-center justify-between px-5 py-3.5'>
              <div>
                <CardTitle className='text-sm font-semibold'>
                  待处理运营事项
                </CardTitle>
                <CardDescription className='text-xs'>
                  需人工介入审核或跟进续费的实时提醒
                </CardDescription>
              </div>
              <span className='rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] tabular-nums text-foreground'>
                3 项待办
              </span>
            </CardHeader>
            <CardContent className='divide-y divide-border/70 border-t border-border/70 px-5 py-0'>
              <div className='flex items-start justify-between gap-3 py-3'>
                <div className='flex items-start gap-2.5'>
                  <span className='mt-1.5 size-1.5 shrink-0 rounded-full bg-rose-500' />
                  <div>
                    <div className='text-xs font-medium text-foreground'>
                      共享模型凭证额度预警
                    </div>
                    <p className='mt-0.5 text-[11px] text-muted-foreground'>
                      「火山方舟 · 默认主力生成池 A」今日额度已消耗 86.1%
                    </p>
                    <Link
                      to='/ai-models'
                      className='mt-1 inline-block text-[11px] font-medium text-foreground underline underline-offset-4'
                    >
                      前往调整配额 →
                    </Link>
                  </div>
                </div>
                <span className='shrink-0 text-[11px] text-muted-foreground'>
                  12 分钟前
                </span>
              </div>

              <div className='flex items-start justify-between gap-3 py-3'>
                <div className='flex items-start gap-2.5'>
                  <span className='mt-1.5 size-1.5 shrink-0 rounded-full bg-amber-500' />
                  <div>
                    <div className='text-xs font-medium text-foreground'>
                      近 7 天临期会员跟进
                    </div>
                    <p className='mt-0.5 text-[11px] text-muted-foreground'>
                      谨诚律所、瑞德财税、晨曦医疗等客户套餐即将到期
                    </p>
                    <Link
                      to='/users'
                      search={{ status: ['expiring'] }}
                      className='mt-1 inline-block text-[11px] font-medium text-foreground underline underline-offset-4'
                    >
                      筛选临期客户 →
                    </Link>
                  </div>
                </div>
                <span className='shrink-0 text-[11px] text-muted-foreground'>
                  今日
                </span>
              </div>

              <div className='flex items-start justify-between gap-3 py-3'>
                <div className='flex items-start gap-2.5'>
                  <span className='mt-1.5 size-1.5 shrink-0 rounded-full bg-sky-500' />
                  <div>
                    <div className='text-xs font-medium text-foreground'>
                      实名认证资质待核验
                    </div>
                    <p className='mt-0.5 text-[11px] text-muted-foreground'>
                      共 6 条企业营业执照与律所执业证申请等待审核
                    </p>
                    <Link
                      to='/module/$slug'
                      params={{ slug: 'authentication' }}
                      className='mt-1 inline-block text-[11px] font-medium text-foreground underline underline-offset-4'
                    >
                      前往核验 →
                    </Link>
                  </div>
                </div>
                <span className='shrink-0 text-[11px] text-muted-foreground'>
                  今日
                </span>
              </div>
            </CardContent>
          </Card>
        </section>
      </Main>
    </>
  )
}
