import { useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Activity, Plus, SlidersHorizontal } from 'lucide-react'
import { useForm } from 'react-hook-form'
import z from 'zod'
import { appMessage, appNotify } from '@/lib/feedback'
import { cn } from '@/lib/utils'
import { type ModelChannelItem, useMockStore } from '@/mocks/mock-db'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { SecretCopy } from '@/components/secret-copy'
import { Tracker } from '@/components/telemetry'
import { Badge } from '@/components/ui/badge'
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

const SCENARIOS = [
  { name: 'SEO 官网深度文章批量生成', baseK: 482.6 },
  { name: '14 自媒体平台差异化改写', baseK: 294.1 },
  { name: '企业私有知识库文档蒸馏', baseK: 118.4 },
  { name: '行业热点雷达选题提炼', baseK: 64.8 },
]

const FAILOVERS = [
  { name: 'HTTP 429 并发速率触顶 → 毫秒级切备路', base: 142 },
  { name: 'HTTP 502/504 上游网关抖动 → 自动重试成功', base: 48 },
  { name: '首 Token 超过 8s 阈值 → 降级高速节点', base: 27 },
  { name: '内容安全策略拦截 → 幂等退回冻结算力', base: 9 },
]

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
  const toggleChannel = useMockStore((s) => s.toggleChannel)
  const updateChannelConfig = useMockStore((s) => s.updateChannelConfig)
  const addChannel = useMockStore((s) => s.addChannel)

  const [windowMode, setWindowMode] = useState<'1d' | '7d'>('1d')
  const [editingChannel, setEditingChannel] =
    useState<ModelChannelItem | null>(null)
  const [quotaVal, setQuotaVal] = useState('1200')
  const [rpmVal, setRpmVal] = useState('600')
  const [coolingVal, setCoolingVal] = useState(false)

  const [addOpen, setAddOpen] = useState(false)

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

  const mult = windowMode === '7d' ? 6.4 : 1

  const openGovernance = (ch: ModelChannelItem) => {
    setEditingChannel(ch)
    setQuotaVal(String(ch.quota))
    setRpmVal(String(ch.rpm))
    setCoolingVal(ch.cooling)
  }

  const handleSaveChannel = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingChannel) return
    const nextQuota = Math.max(100, Number(quotaVal) || editingChannel.quota)
    const nextRpm = Math.max(30, Number(rpmVal) || editingChannel.rpm)
    updateChannelConfig(editingChannel.id, {
      quota: nextQuota,
      rpm: nextRpm,
      cooling: coolingVal,
    })
    appNotify.success(
      `已更新「${editingChannel.name}」治理配额`,
      `日预算上限 ¥${nextQuota.toLocaleString('zh-CN')} · RPM ${nextRpm}`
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
        {/* 独立顶卡：融合全局预算水位与巡检/接入动作，零悬空裸标题 */}
        <Card className='p-5'>
          <div className='mb-3 flex flex-wrap items-center justify-between gap-2.5'>
            <div className='flex flex-wrap items-center gap-2.5'>
              <h1 className='text-card-title text-[var(--foreground-strong)]'>
                共享池单日预算水位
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
                onClick={() =>
                  appMessage.success(
                    '全量探针巡检正常 · 平均首字延迟 1.18s'
                  )
                }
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
        </Card>

        {/* 中部 2×2 通道治理卡片网格 */}
        <div className='grid grid-cols-1 gap-3.5 lg:grid-cols-2'>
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

                {/* 3 列浅底指标槽 */}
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

                <div className='flex items-center gap-3'>
                  <div className='h-[5px] flex-1 overflow-hidden rounded-full bg-[var(--g-200)]'>
                    <div
                      style={{ width: `${pct}%` }}
                      className={cn(
                        'h-full rounded-full transition-all duration-300',
                        pct >= 80
                          ? 'bg-[var(--danger)]'
                          : pct >= 60
                            ? 'bg-[var(--warning)]'
                            : 'bg-primary'
                      )}
                    />
                  </div>
                  <Button
                    type='button'
                    variant='outline'
                    size='xs'
                    onClick={() => openGovernance(ch)}
                  >
                    <SlidersHorizontal className='size-3.5' />
                    限额治理
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>

        {/* 底部双栏：算力场景消耗 & 自动容灾归因 */}
        <div className='grid grid-cols-1 gap-3.5 lg:grid-cols-2'>
          <Card className='p-5'>
            <div className='flex items-center justify-between gap-2'>
              <h2 className='text-card-title text-[var(--foreground-strong)]'>
                算力场景消耗
              </h2>
              <div className='inline-flex h-7 items-center rounded-[8px] border border-[var(--surface-border)] bg-[var(--surface-muted)] p-0.5'>
                {(
                  [
                    ['1d', '今日'],
                    ['7d', '近 7 日'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type='button'
                    aria-pressed={windowMode === val}
                    onClick={() => setWindowMode(val)}
                    className={cn(
                      'h-full rounded-[6px] px-2.5 text-xs transition-colors',
                      windowMode === val
                        ? 'bg-[var(--surface)] font-medium text-foreground shadow-[0_1px_2px_rgba(15,23,42,0.07)]'
                        : 'text-[var(--foreground-tertiary)] hover:text-foreground'
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div
              key={`sc-${windowMode}`}
              className='gf-tab-enter-right mt-3.5 space-y-2.5'
            >
              {SCENARIOS.map((sc) => (
                <div key={sc.name} className='space-y-1.5'>
                  <div className='flex items-baseline justify-between text-[13px]'>
                    <span className='text-[var(--foreground-strong)]'>
                      {sc.name}
                    </span>
                    <span className='font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                      {(sc.baseK * mult).toFixed(1)}k 点
                    </span>
                  </div>
                  <div className='h-[5px] w-full overflow-hidden rounded-full bg-[var(--g-200)]'>
                    <div
                      style={{
                        width: `${((sc.baseK / 482.6) * 100).toFixed(1)}%`,
                      }}
                      className='h-full rounded-full bg-primary'
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className='p-5'>
            <div className='flex items-center justify-between gap-2'>
              <h2 className='text-card-title text-[var(--foreground-strong)]'>
                自动容灾与降级归因
              </h2>
              <Badge variant='neutral' className='tabular-nums'>
                {Math.round(226 * mult)} 次自愈
              </Badge>
            </div>

            <div
              key={`fo-${windowMode}`}
              className='gf-tab-enter-right mt-3.5 space-y-2.5'
            >
              {FAILOVERS.map((fo) => (
                <div key={fo.name} className='space-y-1.5'>
                  <div className='flex items-baseline justify-between text-[13px]'>
                    <span className='text-[var(--foreground-strong)]'>
                      {fo.name}
                    </span>
                    <span className='font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                      {Math.round(fo.base * mult)} 次
                    </span>
                  </div>
                  <div className='h-[5px] w-full overflow-hidden rounded-full bg-[var(--g-200)]'>
                    <div
                      style={{
                        width: `${((fo.base / 142) * 100).toFixed(1)}%`,
                      }}
                      className='h-full rounded-full bg-[var(--warning)]'
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </Main>

      {/* 单通道限额治理 360px Sheet */}
      <Sheet
        open={!!editingChannel}
        onOpenChange={(open) => !open && setEditingChannel(null)}
      >
        <SheetContent size='md' className='flex flex-col'>
          {editingChannel && (
            <>
              <SheetHeader>
                <SheetTitle>通道限额与权重治理</SheetTitle>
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
                  <Label
                    htmlFor='ch-quota'
                    className='text-[13px] font-normal text-[var(--foreground-secondary)]'
                  >
                    单日预算上限 (RMB ¥)
                  </Label>
                  <Input
                    id='ch-quota'
                    type='number'
                    min={100}
                    value={quotaVal}
                    onChange={(e) => setQuotaVal(e.target.value)}
                    className='font-mono tabular-nums'
                  />
                  <p className='text-xs text-[var(--foreground-tertiary)]'>
                    达到 85% 触发告警，达到 100% 自动熔断切流至备路
                  </p>
                </div>

                <div className='space-y-1.5'>
                  <Label
                    htmlFor='ch-rpm'
                    className='text-[13px] font-normal text-[var(--foreground-secondary)]'
                  >
                    并发速率上限 (RPM)
                  </Label>
                  <Input
                    id='ch-rpm'
                    type='number'
                    min={30}
                    value={rpmVal}
                    onChange={(e) => setRpmVal(e.target.value)}
                    className='font-mono tabular-nums'
                  />
                </div>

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
                  onClick={() => setEditingChannel(null)}
                >
                  取消
                </Button>
                <Button type='submit' form='ch-gov-form' size='sm'>
                  保存配置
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
            <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-start sm:gap-3'>
              <Label className='pt-2 text-[13px] font-normal text-[var(--foreground-secondary)]'>
                通道名称 <span className='text-[var(--danger-fg)]'>*</span>
              </Label>
              <div>
                <Input
                  {...addForm.register('name')}
                  aria-invalid={!!addForm.formState.errors.name}
                />
                {addForm.formState.errors.name && (
                  <p className='mt-1 text-xs text-[var(--danger-fg)]'>
                    {addForm.formState.errors.name.message}
                  </p>
                )}
              </div>
            </div>

            <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-start sm:gap-3'>
              <Label className='pt-2 text-[13px] font-normal text-[var(--foreground-secondary)]'>
                接入节点 <span className='text-[var(--danger-fg)]'>*</span>
              </Label>
              <div>
                <Input
                  {...addForm.register('provider')}
                  aria-invalid={!!addForm.formState.errors.provider}
                />
              </div>
            </div>

            <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-start sm:gap-3'>
              <Label className='pt-2 text-[13px] font-normal text-[var(--foreground-secondary)]'>
                模型标识 <span className='text-[var(--danger-fg)]'>*</span>
              </Label>
              <div>
                <Input
                  {...addForm.register('model')}
                  className='font-mono'
                  aria-invalid={!!addForm.formState.errors.model}
                />
              </div>
            </div>

            <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-start sm:gap-3'>
              <Label className='pt-2 text-[13px] font-normal text-[var(--foreground-secondary)]'>
                API 密钥 <span className='text-[var(--danger-fg)]'>*</span>
              </Label>
              <div>
                <Input
                  type='password'
                  {...addForm.register('apiKeyRaw')}
                  className='font-mono'
                  aria-invalid={!!addForm.formState.errors.apiKeyRaw}
                />
                {addForm.formState.errors.apiKeyRaw && (
                  <p className='mt-1 text-xs text-[var(--danger-fg)]'>
                    {addForm.formState.errors.apiKeyRaw.message}
                  </p>
                )}
              </div>
            </div>

            <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-start sm:gap-3'>
              <Label className='pt-2 text-[13px] font-normal text-[var(--foreground-secondary)]'>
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
