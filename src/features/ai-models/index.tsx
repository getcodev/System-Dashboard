import { useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Activity,
  ArrowUpDown,
  Eye,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import z from 'zod'
import { appMessage, appNotify } from '@/lib/feedback'
import { cn } from '@/lib/utils'
import { type ModelChannelItem, useMockStore } from '@/mocks/mock-db'
import { CodeViewer, NumberStepper, ParamSlider } from '@/components/biz'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { SecretCopy } from '@/components/secret-copy'
import { Tracker } from '@/components/telemetry'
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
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

const addChannelSchema = z.object({
  name: z.string().trim().min(2, '请输入通道显示名称'),
  provider: z.string().trim().min(2, '请输入服务商与接入节点'),
  model: z.string().trim().min(2, '请输入上游模型标识'),
  quota: z.number().min(100, '单日预算不得低于 ¥100'),
  rpm: z.number().min(30, 'RPM 不得低于 30'),
  apiKeyRaw: z.string().trim().min(8, '请输入不少于 8 位的 API Key'),
})

type AddChannelForm = z.infer<typeof addChannelSchema>

export function AiModels() {
  const channels = useMockStore((s) => s.channels)
  const routingPools = useMockStore((s) => s.routingPools)
  const sharedCredentials = useMockStore((s) => s.sharedCredentials)
  const billingRateConfig = useMockStore((s) => s.billingRateConfig)
  const modelCallLogs = useMockStore((s) => s.modelCallLogs)

  const toggleChannel = useMockStore((s) => s.toggleChannel)
  const updateChannelConfig = useMockStore((s) => s.updateChannelConfig)
  const addChannel = useMockStore((s) => s.addChannel)
  const updateRoutingPool = useMockStore((s) => s.updateRoutingPool)
  const updateBillingRateConfig = useMockStore((s) => s.updateBillingRateConfig)

  const [activeTab, setActiveTab] = useState('channels')
  const [editingChannel, setEditingChannel] =
    useState<ModelChannelItem | null>(null)
  const [workDetailChannel, setWorkDetailChannel] =
    useState<ModelChannelItem | null>(null)
  const [quotaVal, setQuotaVal] = useState('1200')
  const [rpmVal, setRpmVal] = useState(600)
  const [tempVal, setTempVal] = useState(70)
  const [coolingVal, setCoolingVal] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [logSearch, setLogSearch] = useState('')

  const addForm = useForm<AddChannelForm>({
    resolver: zodResolver(addChannelSchema),
    defaultValues: {
      name: 'DeepSeek-R1 推理增强池',
      provider: 'DeepSeek API · 华北备路',
      model: 'deepseek-reasoner',
      quota: 600,
      rpm: 240,
      apiKeyRaw: 'sk-ds-91f8a2c40e71b3158d4c',
    },
  })

  const summary = useMemo(() => {
    const totalQuota = channels.reduce((s, c) => s + c.quota, 0)
    const totalUsed = channels.reduce((s, c) => s + c.used, 0)
    const coolingReserve = channels
      .filter((c) => c.cooling)
      .reduce((s, c) => s + Math.max(0, c.quota - c.used), 0)
    const remain = Math.max(0, totalQuota - totalUsed - coolingReserve)
    const totalCalls = channels.reduce((s, c) => s + c.calls, 0)
    const onlineCount = channels.filter((c) => c.enabled).length
    return {
      totalQuota: Math.max(1, totalQuota),
      totalUsed,
      coolingReserve,
      remain,
      totalCalls,
      onlineCount,
    }
  }, [channels])

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase()
    if (!q) return modelCallLogs
    return modelCallLogs.filter(
      (l) =>
        l.customerName.toLowerCase().includes(q) ||
        l.channelName.toLowerCase().includes(q) ||
        l.traceId.toLowerCase().includes(q)
    )
  }, [logSearch, modelCallLogs])

  const openGovernance = (ch: ModelChannelItem) => {
    setEditingChannel(ch)
    setQuotaVal(String(ch.quota))
    setRpmVal(ch.rpm)
    setTempVal(70)
    setCoolingVal(ch.cooling)
  }

  const handleSaveChannel = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingChannel) return
    const nextQuota = Math.max(100, Number(quotaVal) || editingChannel.quota)
    updateChannelConfig(editingChannel.id, {
      quota: nextQuota,
      rpm: rpmVal,
      cooling: coolingVal,
    })
    appNotify.success(
      `已更新「${editingChannel.name}」治理配额`,
      `日预算上限 ¥${nextQuota.toLocaleString('zh-CN')} · RPM ${rpmVal} · Temperature ${(tempVal / 100).toFixed(2)}`
    )
    setEditingChannel(null)
  }

  const onSubmitAdd = (values: AddChannelForm) => {
    addChannel(values)
    setAddOpen(false)
    appNotify.success(
      `已接入「${values.name}」`,
      'API 密钥已按 AES-256-GCM 密文入库并加入调度权重'
    )
  }

  return (
    <>
      <TopBar section='核心工作台' title='大模型通道池' />

      <Main>
        {/* 顶卡：全局预算水位 + 4 维生产工作台无频闪 Tabs */}
        <Card className='p-0'>
          <div className='p-5 pb-3'>
            <div className='mb-3 flex flex-wrap items-center justify-between gap-2.5'>
              <div className='flex flex-wrap items-center gap-2.5'>
                <h1 className='text-card-title text-[var(--foreground-strong)]'>
                  平台全局大模型共享池治理中枢
                </h1>
                <Badge variant='success'>{summary.onlineCount} 路在线</Badge>
                <span className='text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                  今日调度{' '}
                  <b className='font-mono font-medium text-[var(--foreground-strong)]'>
                    {summary.totalCalls.toLocaleString('zh-CN')}
                  </b>{' '}
                  次 · 成功率{' '}
                  <b className='font-medium text-[var(--success-fg)]'>99.58%</b>
                </span>
              </div>

              <div className='flex items-center gap-2'>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => {
                    const m = appMessage.loading('正在并发探活全部在线模型通道...')
                    window.setTimeout(
                      () =>
                        m.success('全量探针巡检正常 · 平均首字延迟 1.18s'),
                      800
                    )
                  }}
                >
                  <Activity className='size-3.5' />
                  健康巡检
                </Button>
                <Button
                  type='button'
                  size='sm'
                  onClick={() => setAddOpen(true)}
                >
                  <Plus className='size-3.5' />
                  接入通道
                </Button>
              </div>
            </div>

            <div className='flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-[var(--g-200)]'>
              <div
                style={{
                  width: `${((summary.totalUsed / summary.totalQuota) * 100).toFixed(1)}%`,
                }}
                className='h-full bg-primary transition-all duration-300'
              />
              <div
                style={{
                  width: `${((summary.coolingReserve / summary.totalQuota) * 100).toFixed(1)}%`,
                }}
                className='h-full bg-[var(--warning)] transition-all duration-300'
              />
            </div>

            <div className='mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[var(--foreground-tertiary)] tabular-nums'>
              <span className='inline-flex items-center gap-1.5'>
                <i className='size-2 rounded-[2px] bg-primary' />
                已消耗 ¥{summary.totalUsed.toLocaleString('zh-CN')}
              </span>
              <span className='inline-flex items-center gap-1.5'>
                <i className='size-2 rounded-[2px] bg-[var(--warning)]' />
                备路冷却预留 ¥{summary.coolingReserve.toLocaleString('zh-CN')}
              </span>
              <span className='inline-flex items-center gap-1.5'>
                <i className='size-2 rounded-[2px] bg-[var(--g-300)]' />
                剩余可用 ¥{summary.remain.toLocaleString('zh-CN')} / 总预算 ¥
                {summary.totalQuota.toLocaleString('zh-CN')}
              </span>
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <div className='px-5'>
              <TabsList variant='underline'>
                <TabsTrigger value='channels'>
                  1. 模型通道与实时负载 ({channels.length})
                </TabsTrigger>
                <TabsTrigger value='pools'>
                  2. 模型路由池编排 ({routingPools.length})
                </TabsTrigger>
                <TabsTrigger value='credentials'>
                  3. 共享凭证与供应商 ({sharedCredentials.length})
                </TabsTrigger>
                <TabsTrigger value='billing'>
                  4. 算力计费倍率与调用日志
                </TabsTrigger>
              </TabsList>
            </div>
          </Tabs>
        </Card>

        {/* Tab 1：模型通道与实时负载 + 24h 分时探针 Tracker */}
        {activeTab === 'channels' && (
          <div className='gf-tab-enter-right grid grid-cols-1 gap-3.5 lg:grid-cols-2'>
            {channels.map((ch) => {
              const pct = Math.min(
                100,
                Math.round((ch.used / Math.max(1, ch.quota)) * 100)
              )
              return (
                <Card
                  key={ch.id}
                  className={cn(
                    'gap-3 p-5 transition-[border-color,box-shadow,transform] duration-150 hover:-translate-y-px hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-card-hover)]',
                    !ch.enabled && 'opacity-72'
                  )}
                >
                  <div className='flex items-start justify-between gap-3'>
                    <div className='min-w-0 flex-1'>
                      <div className='flex flex-wrap items-center gap-2'>
                        <span className='truncate text-[15px] font-medium text-[var(--foreground-strong)]'>
                          {ch.name}
                        </span>
                        {!ch.enabled ? (
                          <Badge variant='neutral'>已停用</Badge>
                        ) : ch.cooling ? (
                          <Badge variant='info'>冷却备路</Badge>
                        ) : pct >= 80 ? (
                          <Badge variant='danger'>预算预警</Badge>
                        ) : (
                          <Badge variant='success'>主力负载</Badge>
                        )}
                      </div>
                      <div className='mt-0.5 text-xs text-[var(--foreground-tertiary)]'>
                        {ch.provider} ·{' '}
                        <span className='font-mono'>{ch.model}</span>
                      </div>
                    </div>

                    <Switch
                      checked={ch.enabled}
                      onCheckedChange={() => {
                        const willEnable = !ch.enabled
                        toggleChannel(ch.id)
                        if (willEnable) {
                          appNotify.success(
                            `已启用「${ch.name}」`,
                            '已重新加入在线调度权重'
                          )
                        } else {
                          appNotify.info(
                            `已切出「${ch.name}」`,
                            '流量已平滑摘除至同级通道'
                          )
                        }
                      }}
                      aria-label={`启停 ${ch.name}`}
                    />
                  </div>

                  <div className='grid grid-cols-3 gap-3 rounded-[8px] bg-[var(--surface-muted)] px-3 py-2'>
                    <div>
                      <div className='text-xs text-[var(--foreground-muted)]'>
                        今日调用
                      </div>
                      <div className='font-mono text-sm font-medium text-foreground tabular-nums'>
                        {ch.calls.toLocaleString('zh-CN')}
                      </div>
                    </div>
                    <div>
                      <div className='text-xs text-[var(--foreground-muted)]'>
                        24h 成功率
                      </div>
                      <div
                        className={cn(
                          'font-mono text-sm font-medium tabular-nums',
                          ch.rate >= 99.5
                            ? 'text-[var(--success-fg)]'
                            : 'text-foreground'
                        )}
                      >
                        {ch.rate}%
                      </div>
                    </div>
                    <div>
                      <div className='text-xs text-[var(--foreground-muted)]'>
                        首字延迟 / RPM
                      </div>
                      <div className='font-mono text-sm font-medium text-foreground tabular-nums'>
                        {ch.latency} · {ch.rpm}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className='mb-1.5 flex items-center justify-between text-xs text-[var(--foreground-tertiary)]'>
                      <span>24h 分时探针</span>
                      <span className='font-mono tabular-nums'>
                        ¥{ch.used.toLocaleString('zh-CN')} / ¥
                        {ch.quota.toLocaleString('zh-CN')} ({pct}%)
                      </span>
                    </div>
                    <Tracker data={ch.slots24h} />
                  </div>

                  <div className='flex flex-wrap items-center justify-between gap-2 pt-0.5'>
                    <SecretCopy
                      value={ch.apiKeyRaw}
                      maskedValue={ch.apiKeyMasked}
                    />

                    <div className='flex items-center gap-1.5'>
                      {ch.cooling && (
                        <Button
                          type='button'
                          variant='soft'
                          size='xs'
                          onClick={() => {
                            updateChannelConfig(ch.id, {
                              quota: ch.quota,
                              rpm: ch.rpm,
                              cooling: false,
                            })
                            appMessage.success(`已清除「${ch.name}」冷却状态`)
                          }}
                        >
                          <RotateCcw className='size-3' />
                          清除冷却
                        </Button>
                      )}
                      <Button
                        type='button'
                        variant='outline'
                        size='xs'
                        onClick={() => setWorkDetailChannel(ch)}
                      >
                        <Eye className='size-3' />
                        并发诊断
                      </Button>
                      <Button
                        type='button'
                        variant='outline'
                        size='xs'
                        onClick={() => openGovernance(ch)}
                      >
                        <SlidersHorizontal className='size-3' />
                        限额治理
                      </Button>
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>
        )}

        {/* Tab 2：模型路由池编排 */}
        {activeTab === 'pools' && (
          <div className='gf-tab-enter-right space-y-3.5'>
            {routingPools.map((pool) => (
              <Card key={pool.id} className='space-y-3.5 p-5'>
                <div className='flex flex-wrap items-center justify-between gap-3'>
                  <div>
                    <div className='flex items-center gap-2'>
                      <h2 className='text-subtitle text-[var(--foreground-strong)]'>
                        {pool.name}
                      </h2>
                      <Badge variant='primary' className='font-mono'>
                        {pool.code}
                      </Badge>
                    </div>
                    <div className='mt-0.5 text-xs text-[var(--foreground-tertiary)]'>
                      绑定业务：{pool.scene} · 容灾策略：{pool.fallbackStrategy}
                    </div>
                  </div>

                  <div className='flex items-center gap-3'>
                    <span className='text-xs text-[var(--foreground-tertiary)]'>
                      最大自动切流次数 (maxChannelSwitches)
                    </span>
                    <NumberStepper
                      size='xs'
                      value={pool.maxChannelSwitches}
                      min={0}
                      max={5}
                      onChange={(v) => {
                        updateRoutingPool({ ...pool, maxChannelSwitches: v })
                        appMessage.success(`已更新「${pool.name}」最大切流次数为 ${v}`)
                      }}
                    />
                  </div>
                </div>

                <div className='flex flex-wrap items-center gap-2'>
                  {pool.memberChannelIds.map((cid, idx) => {
                    const ch = channels.find((c) => c.id === cid)
                    return (
                      <div
                        key={cid}
                        className='inline-flex items-center gap-2 rounded-[8px] border border-[var(--surface-border)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs'
                      >
                        <Badge variant={idx === 0 ? 'primary' : 'neutral'}>
                          优先级 #{idx + 1}
                        </Badge>
                        <span className='font-medium text-foreground'>
                          {ch?.name || cid}
                        </span>
                        {idx > 0 && (
                          <button
                            type='button'
                            onClick={() => {
                              const nextIds = [...pool.memberChannelIds]
                              const prev = nextIds[idx - 1]!
                              nextIds[idx - 1] = nextIds[idx]!
                              nextIds[idx] = prev
                              updateRoutingPool({
                                ...pool,
                                memberChannelIds: nextIds,
                              })
                              appMessage.info('已上调该通道调度优先级')
                            }}
                            className='inline-flex items-center gap-0.5 text-primary hover:underline'
                          >
                            <ArrowUpDown className='size-3' />
                            上移
                          </button>
                        )}
                      </div>
                    )
                  })}
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Tab 3：共享凭证与供应商 */}
        {activeTab === 'credentials' && (
          <Card className='gf-tab-enter-right overflow-hidden p-0'>
            <Table>
              <TableHeader>
                <TableRow className='hover:bg-transparent'>
                  <TableHead>供应商 / 凭证名称</TableHead>
                  <TableHead>共享 API Key (D-02 脱敏)</TableHead>
                  <TableHead className='text-end'>今日消耗 / 日预算</TableHead>
                  <TableHead className='ps-6 text-end'>近 60s RPM / TPM</TableHead>
                  <TableHead className='ps-6'>状态</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sharedCredentials.map((cred) => (
                  <TableRow key={cred.id}>
                    <TableCell>
                      <div className='font-medium text-[var(--foreground-strong)]'>
                        {cred.name}
                      </div>
                      <div className='text-xs text-[var(--foreground-muted)]'>
                        {cred.vendor} · 绑定 {cred.boundChannels} 路通道
                      </div>
                    </TableCell>
                    <TableCell>
                      <SecretCopy
                        value={cred.apiKeyRaw}
                        maskedValue={cred.apiKeyMasked}
                      />
                    </TableCell>
                    <TableCell className='text-end font-mono text-xs tabular-nums'>
                      ¥{cred.usedTodayRmb} / ¥{cred.dailyBudgetRmb}
                    </TableCell>
                    <TableCell className='ps-6 text-end font-mono text-xs tabular-nums'>
                      {cred.rpm60s} RPM · {(cred.tpm60s / 1000).toFixed(0)}k TPM
                    </TableCell>
                    <TableCell className='ps-6'>
                      <StatusBadge
                        tone={
                          cred.status === 'healthy'
                            ? 'success'
                            : cred.status === 'warning'
                              ? 'warning'
                              : 'info'
                        }
                        label={
                          cred.status === 'healthy'
                            ? '负载健康'
                            : cred.status === 'warning'
                              ? '预算 >=80%'
                              : '备路待命'
                        }
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        )}

        {/* Tab 4：算力计费倍率与调用日志 */}
        {activeTab === 'billing' && (
          <div className='gf-tab-enter-right space-y-3.5'>
            <Card className='space-y-4 p-5'>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <div>
                  <h2 className='text-card-title text-[var(--foreground-strong)]'>
                    平台权威算力计费汇率与预冻结门禁
                  </h2>
                  <p className='text-xs text-[var(--foreground-tertiary)]'>
                    严禁信任客户端上报 Token；所有扣费均由服务端事务行锁按上游真实 Usage 乘汇率权威记账
                  </p>
                </div>
                <Button
                  type='button'
                  size='sm'
                  onClick={() =>
                    appMessage.success('全局算力汇率与预冻结参数已生效')
                  }
                >
                  保存计费策略
                </Button>
              </div>

              <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4'>
                <div className='rounded-[8px] border border-[var(--row-border)] p-3.5'>
                  <div className='mb-2 text-xs text-[var(--foreground-tertiary)]'>
                    人民币基准汇率 (点 / ¥1 RMB)
                  </div>
                  <NumberStepper
                    size='sm'
                    value={billingRateConfig.creditsPerRmb}
                    min={100}
                    max={10000}
                    step={100}
                    inputWidthClassName='w-20'
                    onChange={(v) =>
                      updateBillingRateConfig({
                        ...billingRateConfig,
                        creditsPerRmb: v,
                      })
                    }
                  />
                </div>
                <div className='rounded-[8px] border border-[var(--row-border)] p-3.5'>
                  <div className='mb-2 text-xs text-[var(--foreground-tertiary)]'>
                    平台商业化倍率 (multiplier ×)
                  </div>
                  <NumberStepper
                    size='sm'
                    value={billingRateConfig.multiplier}
                    min={1}
                    max={5}
                    step={0.05}
                    onChange={(v) =>
                      updateBillingRateConfig({
                        ...billingRateConfig,
                        multiplier: v,
                      })
                    }
                  />
                </div>
                <div className='rounded-[8px] border border-[var(--row-border)] p-3.5'>
                  <div className='mb-2 text-xs text-[var(--foreground-tertiary)]'>
                    单篇长文预冻结算力 (preFreeze)
                  </div>
                  <NumberStepper
                    size='sm'
                    value={billingRateConfig.preFreezeCredits}
                    min={10}
                    max={500}
                    step={5}
                    onChange={(v) =>
                      updateBillingRateConfig({
                        ...billingRateConfig,
                        preFreezeCredits: v,
                      })
                    }
                  />
                </div>
                <div className='rounded-[8px] border border-[var(--row-border)] p-3.5'>
                  <div className='mb-2 text-xs text-[var(--foreground-tertiary)]'>
                    单次调用保底算力 (minFloor)
                  </div>
                  <NumberStepper
                    size='sm'
                    value={billingRateConfig.minFloorCredits}
                    min={1}
                    max={50}
                    onChange={(v) =>
                      updateBillingRateConfig({
                        ...billingRateConfig,
                        minFloorCredits: v,
                      })
                    }
                  />
                </div>
              </div>
            </Card>

            <Card className='overflow-hidden p-0'>
              <div className='flex flex-wrap items-center justify-between gap-2 border-b border-[var(--row-border)] px-5 py-3.5'>
                <h2 className='text-card-title text-[var(--foreground-strong)]'>
                  最近大模型调用与实扣明细日志
                </h2>
                <Input
                  size='sm'
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder='检索客户、通道或 traceId...'
                  className='w-64'
                />
              </div>
              <Table>
                <TableHeader>
                  <TableRow className='hover:bg-transparent'>
                    <TableHead>时间 / TraceId</TableHead>
                    <TableHead>租户 / 业务场景</TableHead>
                    <TableHead>命中通道</TableHead>
                    <TableHead className='text-end'>Prompt / Comp</TableHead>
                    <TableHead className='ps-6 text-end'>实扣算力</TableHead>
                    <TableHead className='ps-6'>状态</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className='font-mono text-xs tabular-nums'>
                        <div>{log.time}</div>
                        <div className='text-[var(--foreground-muted)]'>
                          {log.traceId}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className='font-medium text-foreground'>
                          {log.customerName}
                        </div>
                        <div className='text-xs text-[var(--foreground-tertiary)]'>
                          {log.scene}
                        </div>
                      </TableCell>
                      <TableCell className='text-xs'>
                        <div>{log.channelName}</div>
                        <div className='font-mono text-[var(--foreground-muted)]'>
                          {log.model} · {log.firstTokenMs}ms
                        </div>
                      </TableCell>
                      <TableCell className='text-end font-mono text-xs tabular-nums'>
                        {log.promptTokens} / {log.completionTokens}
                      </TableCell>
                      <TableCell className='ps-6 text-end font-mono text-xs font-medium tabular-nums'>
                        {log.creditsCharged} 点
                      </TableCell>
                      <TableCell className='ps-6'>
                        <StatusBadge
                          tone={
                            log.status === 'success'
                              ? 'success'
                              : log.status === 'fallback_ok'
                                ? 'info'
                                : 'danger'
                          }
                          label={
                            log.status === 'success'
                              ? '直连成功'
                              : log.status === 'fallback_ok'
                                ? '备路自愈'
                                : log.errorCode || '失败已退费'
                          }
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </div>
        )}
      </Main>

      {/* 单通道限额治理 Sheet（集成 ParamSlider） */}
      <Sheet
        open={!!editingChannel}
        onOpenChange={(open) => !open && setEditingChannel(null)}
      >
        <SheetContent size='md' className='flex flex-col'>
          {editingChannel && (
            <>
              <SheetHeader>
                <SheetTitle>通道限额与参数治理</SheetTitle>
                <SheetDescription className='font-mono'>
                  {editingChannel.model}
                </SheetDescription>
              </SheetHeader>

              <form
                id='ch-gov-form'
                onSubmit={handleSaveChannel}
                className='flex-1 space-y-4 overflow-y-auto p-5'
              >
                <div className='space-y-1.5'>
                  <Label className='text-xs text-[var(--foreground-tertiary)]'>
                    已入库凭据（默认脱敏 · D-02）
                  </Label>
                  <div>
                    <SecretCopy
                      value={editingChannel.apiKeyRaw}
                      maskedValue={editingChannel.apiKeyMasked}
                    />
                  </div>
                </div>

                <div className='space-y-1.5'>
                  <Label className='text-[13px] font-normal text-[var(--foreground-secondary)]'>
                    单日预算上限 (RMB ¥)
                  </Label>
                  <Input
                    type='number'
                    min={100}
                    value={quotaVal}
                    onChange={(e) => setQuotaVal(e.target.value)}
                    className='font-mono tabular-nums'
                  />
                </div>

                <ParamSlider
                  label='并发速率上限 (RPM)'
                  value={rpmVal}
                  min={30}
                  max={1200}
                  step={30}
                  formatValue={(v) => `${v} RPM`}
                  onChange={setRpmVal}
                />

                <ParamSlider
                  label='默认采样温度 (Temperature)'
                  value={tempVal}
                  min={0}
                  max={100}
                  step={5}
                  formatValue={(v) => (v / 100).toFixed(2)}
                  onChange={setTempVal}
                />

                <div className='flex items-center justify-between gap-3 border-t border-[var(--surface-border)] pt-3.5 text-[13px] text-[var(--foreground-secondary)]'>
                  <span>冷却备路模式（仅主池限流时接管）</span>
                  <Switch
                    checked={coolingVal}
                    onCheckedChange={setCoolingVal}
                  />
                </div>
              </form>

              <SheetFooter>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => {
                    const m = appMessage.loading('正在向该 Endpoint 发送实测握手...')
                    window.setTimeout(
                      () =>
                        m.success(
                          `连通性实测通过：首字延迟 ${editingChannel.latency}`
                        ),
                      650
                    )
                  }}
                >
                  <Play className='size-3' />
                  连通实测
                </Button>
                <Button type='submit' form='ch-gov-form' size='sm'>
                  保存配置
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* WorkDetail 通道实时并发槽与最近调用诊断抽屉 */}
      <Sheet
        open={Boolean(workDetailChannel)}
        onOpenChange={(o) => !o && setWorkDetailChannel(null)}
      >
        <SheetContent size='lg' className='flex flex-col'>
          {workDetailChannel && (
            <>
              <SheetHeader>
                <SheetTitle>
                  通道实时并发槽与调用诊断 · {workDetailChannel.name}
                </SheetTitle>
              </SheetHeader>
              <div className='flex-1 space-y-4 overflow-y-auto p-5'>
                <div className='grid grid-cols-3 gap-3'>
                  <Card className='p-3.5'>
                    <div className='text-xs text-[var(--foreground-tertiary)]'>
                      活跃并发槽位
                    </div>
                    <div className='mt-1 font-mono text-base font-medium text-primary tabular-nums'>
                      14 / 32 Slots
                    </div>
                  </Card>
                  <Card className='p-3.5'>
                    <div className='text-xs text-[var(--foreground-tertiary)]'>
                      近 60s 实时吞吐
                    </div>
                    <div className='mt-1 font-mono text-base font-medium text-foreground tabular-nums'>
                      {Math.round(workDetailChannel.rpm * 0.62)} RPM
                    </div>
                  </Card>
                  <Card className='p-3.5'>
                    <div className='text-xs text-[var(--foreground-tertiary)]'>
                      P95 首字延迟
                    </div>
                    <div className='mt-1 font-mono text-base font-medium text-[var(--success-fg)] tabular-nums'>
                      {workDetailChannel.latency}
                    </div>
                  </Card>
                </div>

                <CodeViewer
                  title={`${workDetailChannel.model} · live-probe-telemetry.json`}
                  statusBadge='200 HEALTHY'
                  statusTone='ok'
                  code={JSON.stringify(
                    {
                      channelId: workDetailChannel.id,
                      model: workDetailChannel.model,
                      provider: workDetailChannel.provider,
                      activeRequests: 14,
                      rpmLimit: workDetailChannel.rpm,
                      apiKey: workDetailChannel.apiKeyMasked,
                      circuitBreaker: workDetailChannel.cooling
                        ? 'HALF_OPEN_STANDBY'
                        : 'CLOSED_HEALTHY',
                    },
                    null,
                    2
                  )}
                />
              </div>
              <SheetFooter>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => setWorkDetailChannel(null)}
                >
                  关闭诊断
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* 接入新模型通道 Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>接入新大模型通道</DialogTitle>
            <DialogDescription>
              API 密钥入库后仅以 AES-256-GCM 密文落盘，严禁明文日志回显。
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={addForm.handleSubmit(onSubmitAdd)}
            className='space-y-3.5 pt-1'
          >
            <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-center'>
              <Label className='text-[13px] font-normal text-[var(--foreground-secondary)]'>
                通道名称 <span className='text-[var(--danger-fg)]'>*</span>
              </Label>
              <Input {...addForm.register('name')} />
            </div>

            <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-center'>
              <Label className='text-[13px] font-normal text-[var(--foreground-secondary)]'>
                接入节点 <span className='text-[var(--danger-fg)]'>*</span>
              </Label>
              <Input {...addForm.register('provider')} />
            </div>

            <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-center'>
              <Label className='text-[13px] font-normal text-[var(--foreground-secondary)]'>
                模型标识 <span className='text-[var(--danger-fg)]'>*</span>
              </Label>
              <Input {...addForm.register('model')} className='font-mono' />
            </div>

            <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-center'>
              <Label className='text-[13px] font-normal text-[var(--foreground-secondary)]'>
                API 密钥 <span className='text-[var(--danger-fg)]'>*</span>
              </Label>
              <Input
                type='password'
                {...addForm.register('apiKeyRaw')}
                className='font-mono'
              />
            </div>

            <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-center'>
              <Label className='text-[13px] font-normal text-[var(--foreground-secondary)]'>
                日预算 / RPM
              </Label>
              <div className='grid grid-cols-2 gap-2.5'>
                <Input
                  type='number'
                  {...addForm.register('quota', { valueAsNumber: true })}
                  className='font-mono tabular-nums'
                />
                <Input
                  type='number'
                  {...addForm.register('rpm', { valueAsNumber: true })}
                  className='font-mono tabular-nums'
                />
              </div>
            </div>

            <DialogFooter className='border-t border-[var(--row-border)] pt-3.5'>
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={() => setAddOpen(false)}
              >
                取消
              </Button>
              <Button type='submit' size='sm'>
                加密入库并启用
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
