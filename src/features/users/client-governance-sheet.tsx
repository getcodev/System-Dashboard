import { useEffect, useState } from 'react'
import { Ban, Coins, Edit3, Lock } from 'lucide-react'
import { appMessage } from '@/lib/feedback'
import { cn } from '@/lib/utils'
import {
  type ClientState,
  type MockCustomer,
  PLAN_CATALOG,
  type PlanCode,
  useMockStore,
} from '@/mocks/mock-db'
import { SELF_MEDIA_PLATFORMS } from '@/mocks/platforms'
import { Badge, StatusBadge, type StatusTone } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

const STATE_META: Record<ClientState, { label: string; tone: StatusTone }> = {
  active: { label: '正常服务', tone: 'success' },
  expiring: { label: '7日临期', tone: 'warning' },
  trial: { label: '试用体验', tone: 'info' },
  disabled: { label: '已停用', tone: 'neutral' },
}

export function ClientGovernanceSheet({
  customer,
  defaultTab = 'overview',
  open,
  onOpenChange,
  onOpenCredit,
  onRequestDisable,
  onRequestDeleteZero,
}: {
  customer: MockCustomer | null
  defaultTab?: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onOpenCredit: (customer: MockCustomer) => void
  onRequestDisable: (id: string) => void
  onRequestDeleteZero: (customer: MockCustomer) => void
}) {
  const applyCustomerPlan = useMockStore((s) => s.applyCustomerPlan)
  const renewCustomerYear = useMockStore((s) => s.renewCustomerYear)
  const updateCustomerPlatformLimits = useMockStore(
    (s) => s.updateCustomerPlatformLimits
  )

  const [activeTab, setActiveTab] = useState(defaultTab)
  const [pickedPlan, setPickedPlan] = useState<PlanCode>('pro')
  const [platformLimits, setPlatformLimits] = useState<Record<string, number>>(
    {}
  )

  useEffect(() => {
    if (open && customer) {
      setActiveTab(defaultTab)
      setPickedPlan(customer.planCode)
      setPlatformLimits({ ...customer.platformLimits })
    }
  }, [open, defaultTab, customer])

  if (!customer) return null

  const st = STATE_META[customer.state]

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent size='lg' className='flex flex-col'>
        {/* 头部固定不动，切换 Tab 零重绘零频闪 */}
        <SheetHeader className='flex-row items-center justify-start gap-3 py-3.5'>
          <span className='grid size-8 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
            {customer.name.slice(0, 1)}
          </span>
          <div className='min-w-0 flex-1'>
            <SheetTitle className='truncate'>{customer.name}</SheetTitle>
            <div className='font-mono text-xs text-[var(--foreground-tertiary)]'>
              {customer.id} · @{customer.username}
            </div>
          </div>
          <StatusBadge tone={st.tone} label={st.label} />
        </SheetHeader>

        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className='flex min-h-0 flex-1 flex-col gap-0'
        >
          <div className='px-5 pt-2'>
            <TabsList variant='underline'>
              <TabsTrigger value='overview'>基本档案</TabsTrigger>
              <TabsTrigger value='plan'>套餐与续费</TabsTrigger>
              <TabsTrigger value='accounts'>
                14 平台上限
                <Badge variant='count' className='ms-1'>
                  {customer.mediaUsed}
                </Badge>
              </TabsTrigger>
              <TabsTrigger value='ledger'>算力流水</TabsTrigger>
              <TabsTrigger value='logs'>审计轨迹</TabsTrigger>
            </TabsList>
          </div>

          <div className='flex-1 overflow-y-auto p-5'>
            {/* 1. 基本档案 */}
            <TabsContent value='overview' className='space-y-6'>
              <section>
                <h3 className='mb-3 text-sm font-medium text-foreground'>
                  租户档案
                </h3>
                <dl className='grid grid-cols-2 gap-x-6 gap-y-4 text-sm'>
                  <div>
                    <dt className='text-xs text-[var(--foreground-tertiary)]'>
                      客户编号
                    </dt>
                    <dd className='mt-0.5 font-mono text-foreground'>
                      {customer.id}
                    </dd>
                  </div>
                  <div>
                    <dt className='text-xs text-[var(--foreground-tertiary)]'>
                      主登录账号
                    </dt>
                    <dd className='mt-0.5 font-mono text-foreground'>
                      @{customer.username}
                    </dd>
                  </div>
                  <div>
                    <dt className='text-xs text-[var(--foreground-tertiary)]'>
                      所属行业
                    </dt>
                    <dd className='mt-0.5 text-foreground'>
                      {customer.industry}
                    </dd>
                  </div>
                  <div>
                    <dt className='text-xs text-[var(--foreground-tertiary)]'>
                      服务状态
                    </dt>
                    <dd className='mt-0.5'>
                      <StatusBadge tone={st.tone} label={st.label} />
                    </dd>
                  </div>
                  <div>
                    <dt className='text-xs text-[var(--foreground-tertiary)]'>
                      订阅套餐
                    </dt>
                    <dd className='mt-0.5'>
                      <Badge variant={customer.planTone}>
                        {customer.planName}
                      </Badge>
                    </dd>
                  </div>
                  <div>
                    <dt className='text-xs text-[var(--foreground-tertiary)]'>
                      服务到期
                    </dt>
                    <dd className='mt-0.5 font-mono text-foreground tabular-nums'>
                      {customer.expire}
                    </dd>
                  </div>
                  <div>
                    <dt className='text-xs text-[var(--foreground-tertiary)]'>
                      可用算力
                    </dt>
                    <dd className='mt-0.5 font-mono text-foreground tabular-nums'>
                      {customer.credits.toLocaleString('zh-CN')} 点
                    </dd>
                  </div>
                  <div>
                    <dt className='text-xs text-[var(--foreground-tertiary)]'>
                      最近活跃
                    </dt>
                    <dd className='mt-0.5 text-foreground'>{customer.active}</dd>
                  </div>
                  <div className='col-span-2'>
                    <dt className='text-xs text-[var(--foreground-tertiary)]'>
                      经营地址（保留变量 <code className='font-mono'>{'{地址}'}</code>）
                    </dt>
                    <dd className='mt-0.5 text-foreground'>
                      {customer.address}
                    </dd>
                  </div>
                </dl>
              </section>

              <section>
                <h3 className='mb-3 text-sm font-medium text-foreground'>
                  实时配额水位
                </h3>
                <div className='space-y-3'>
                  {[
                    {
                      label: '企业站点绑定',
                      used: customer.siteUsed,
                      limit: customer.siteLimit,
                    },
                    {
                      label: '自媒体矩阵号',
                      used: customer.mediaUsed,
                      limit: customer.mediaLimit,
                    },
                    {
                      label: '私有知识库存储 (GB)',
                      used: customer.kbUsedGb,
                      limit: customer.kbLimitGb,
                    },
                  ].map((q) => {
                    const ratio = q.used / Math.max(1, q.limit)
                    const pct = Math.min(100, Math.round(ratio * 100))
                    return (
                      <div key={q.label}>
                        <div className='mb-1.5 flex items-center justify-between text-[13px]'>
                          <span className='text-[var(--foreground-strong)]'>
                            {q.label}
                          </span>
                          <span className='font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                            {q.used} / {q.limit}
                          </span>
                        </div>
                        <div className='h-[5px] w-full overflow-hidden rounded-full bg-[var(--g-200)]'>
                          <div
                            style={{ width: `${pct}%` }}
                            className={cn(
                              'h-full rounded-full transition-all duration-300',
                              ratio >= 0.9 ? 'bg-[var(--warning)]' : 'bg-primary'
                            )}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>

              <section>
                <h3 className='mb-3 text-sm font-medium text-[var(--danger-fg)]'>
                  高危治理区
                </h3>
                <Card className='border-[var(--danger-border)]'>
                  <div className='flex items-center justify-between gap-4 p-4'>
                    <div className='min-w-0 flex-1'>
                      <div className='text-[13px] font-medium text-[var(--foreground-strong)]'>
                        停用客户账号
                      </div>
                      <div className='text-xs text-[var(--foreground-tertiary)]'>
                        立即阻断全部写接口与发布调度；历史账本保留，可随时恢复。
                      </div>
                    </div>
                    <Button
                      type='button'
                      variant='danger-soft'
                      size='sm'
                      disabled={customer.state === 'disabled'}
                      onClick={() => onRequestDisable(customer.id)}
                    >
                      停用账号
                    </Button>
                  </div>

                  <div className='flex items-center justify-between gap-4 border-t border-[var(--row-border)] p-4'>
                    <div className='min-w-0 flex-1'>
                      <div className='text-[13px] font-medium text-[var(--foreground-strong)]'>
                        物理删除客户
                      </div>
                      <div className='text-xs text-[var(--foreground-tertiary)]'>
                        {customer.paid
                          ? '该客户已产生付费或算力流水，受财务账本红线保护，禁止物理删除。'
                          : '仅限零流水测试号清退，删除后不可恢复。'}
                      </div>
                    </div>

                    {customer.paid ? (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span tabIndex={0} className='inline-flex'>
                            <Button
                              type='button'
                              variant='danger-soft'
                              size='sm'
                              disabled
                            >
                              删除客户
                            </Button>
                          </span>
                        </TooltipTrigger>
                        <TooltipContent>
                          禁用原因：存在付费/算力流水（财务账本红线 D-12）
                        </TooltipContent>
                      </Tooltip>
                    ) : (
                      <Button
                        type='button'
                        variant='danger-soft'
                        size='sm'
                        onClick={() => onRequestDeleteZero(customer)}
                      >
                        删除客户
                      </Button>
                    )}
                  </div>
                </Card>
              </section>
            </TabsContent>

            {/* 2. 套餐与续费 */}
            <TabsContent value='plan' className='space-y-6'>
              <section>
                <div className='mb-3 flex items-center justify-between'>
                  <h3 className='text-sm font-medium text-foreground'>
                    目标套餐规格
                  </h3>
                  <span className='text-xs text-[var(--foreground-tertiary)]'>
                    当前到期{' '}
                    <span className='font-mono font-medium text-[var(--foreground-strong)] tabular-nums'>
                      {customer.expire}
                    </span>
                  </span>
                </div>

                <div className='grid grid-cols-1 gap-2.5 sm:grid-cols-2'>
                  {PLAN_CATALOG.map((p) => {
                    const checked = pickedPlan === p.code
                    return (
                      <button
                        key={p.code}
                        type='button'
                        role='radio'
                        aria-checked={checked}
                        onClick={() => setPickedPlan(p.code)}
                        className={cn(
                          'flex flex-col gap-1 rounded-[8px] border p-3.5 text-start transition-[border-color,background-color,box-shadow] duration-150',
                          checked
                            ? 'border-primary bg-[color-mix(in_srgb,var(--primary)_4%,var(--surface))] shadow-[0_0_0_3px_color-mix(in_srgb,var(--primary)_10%,transparent)]'
                            : 'border-[var(--surface-border)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
                        )}
                      >
                        <div className='flex items-center gap-2'>
                          <span className='text-sm font-medium text-[var(--foreground-strong)]'>
                            {p.name}
                          </span>
                          {p.code === customer.planCode && (
                            <Badge variant='primary'>当前</Badge>
                          )}
                          <span className='ms-auto font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                            ¥{p.priceRmb.toLocaleString('zh-CN')}
                          </span>
                        </div>
                        <div className='text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                          {p.siteLimit} 个官网站点 · {p.mediaLimit} 个自媒体号
                        </div>
                      </button>
                    )
                  })}
                </div>
              </section>

              <div className='flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] px-4 py-3.5'>
                <div>
                  <div className='text-[13px] font-medium text-[var(--foreground-strong)]'>
                    变更权益并顺延周期
                  </div>
                  <div className='text-xs text-[var(--foreground-tertiary)]'>
                    保存后 60 秒内实时刷新客户端 RBAC 权限快照
                  </div>
                </div>
                <div className='flex items-center gap-2'>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    onClick={() => {
                      const nextExp = renewCustomerYear(customer.id)
                      appMessage.success(`已顺延服务期至 ${nextExp}`)
                    }}
                  >
                    +1 年续期
                  </Button>
                  <Button
                    type='button'
                    size='sm'
                    onClick={() => {
                      applyCustomerPlan(customer.id, pickedPlan)
                      const p = PLAN_CATALOG.find((x) => x.code === pickedPlan)
                      appMessage.success(
                        `已将「${customer.name}」变更为${p?.name ?? ''}`
                      )
                    }}
                  >
                    应用套餐
                  </Button>
                </div>
              </div>
            </TabsContent>

            {/* 3. 14 平台上限与已绑账号巡检 */}
            <TabsContent value='accounts' className='space-y-6'>
              <section>
                <h3 className='mb-2.5 text-sm font-medium text-foreground'>
                  已绑定矩阵账号健康态
                </h3>
                <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)]'>
                  <Table>
                    <TableHeader>
                      <TableRow className='hover:bg-transparent'>
                        <TableHead>自媒体平台</TableHead>
                        <TableHead>绑定账号</TableHead>
                        <TableHead>授权状态</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {customer.boundAccounts.length > 0 ? (
                        customer.boundAccounts.map((acc) => (
                          <TableRow key={`${acc.platform}-${acc.account}`}>
                            <TableCell className='font-medium text-[var(--foreground-strong)]'>
                              {acc.platform}
                            </TableCell>
                            <TableCell className='font-mono text-[var(--foreground-tertiary)]'>
                              {acc.account}
                            </TableCell>
                            <TableCell>
                              {acc.valid ? (
                                <StatusBadge tone='success' label='授权有效' />
                              ) : (
                                <StatusBadge
                                  tone='danger'
                                  label='Cookie 过期'
                                />
                              )}
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell
                            colSpan={3}
                            className='py-6 text-center text-xs text-[var(--foreground-muted)]'
                          >
                            该租户暂未在桌面端授权绑定自媒体账号
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </section>

              <section>
                <div className='mb-2.5 flex flex-wrap items-center justify-between gap-2'>
                  <h3 className='text-sm font-medium text-foreground'>
                    14 自媒体平台单平台上限（设为 0 即禁止绑定）
                  </h3>
                  <Button
                    type='button'
                    size='xs'
                    onClick={() => {
                      updateCustomerPlatformLimits(customer.id, platformLimits)
                      appMessage.success('14 平台绑定上限已保存并实时下发')
                    }}
                  >
                    保存平台配额
                  </Button>
                </div>
                <div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
                  {SELF_MEDIA_PLATFORMS.map((p) => {
                    const val = platformLimits[p.key] ?? 0
                    return (
                      <div
                        key={p.key}
                        className={cn(
                          'flex items-center justify-between rounded-[8px] border px-3 py-2',
                          val > 0
                            ? 'border-[var(--surface-border)] bg-[var(--surface)]'
                            : 'border-[var(--row-border)] bg-[var(--surface-muted)] opacity-65'
                        )}
                      >
                        <div className='flex min-w-0 items-center gap-2'>
                          <img
                            src={p.icon}
                            alt={p.name}
                            className='size-5 shrink-0 rounded object-contain'
                          />
                          <span className='truncate text-[13px] text-[var(--foreground-strong)]'>
                            {p.name}
                          </span>
                        </div>
                        <div className='flex items-center gap-1.5'>
                          <Input
                            size='sm'
                            type='number'
                            min={0}
                            max={200}
                            value={val}
                            onChange={(e) =>
                              setPlatformLimits((prev) => ({
                                ...prev,
                                [p.key]: Math.max(
                                  0,
                                  Number(e.target.value) || 0
                                ),
                              }))
                            }
                            className='h-7 w-16 text-end font-mono text-xs tabular-nums'
                          />
                          <span className='text-xs text-[var(--foreground-muted)]'>
                            号
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>
            </TabsContent>

            {/* 4. 算力流水 */}
            <TabsContent value='ledger'>
              <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)]'>
                <Table>
                  <TableHeader>
                    <TableRow className='hover:bg-transparent'>
                      <TableHead>记账时间</TableHead>
                      <TableHead>算力场景</TableHead>
                      <TableHead className='text-end'>变动 (点)</TableHead>
                      <TableHead className='text-end'>结余 (点)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {customer.ledger.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell className='font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                          {entry.time}
                        </TableCell>
                        <TableCell className='text-foreground'>
                          {entry.scene}
                        </TableCell>
                        <TableCell
                          className={cn(
                            'text-end font-mono tabular-nums',
                            entry.delta > 0 &&
                              'font-medium text-[var(--success-fg)]'
                          )}
                        >
                          {entry.delta > 0 ? '+' : ''}
                          {entry.delta.toLocaleString('zh-CN')}
                        </TableCell>
                        <TableCell className='text-end font-mono tabular-nums'>
                          {entry.balanceAfter.toLocaleString('zh-CN')}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            {/* 5. 审计轨迹 */}
            <TabsContent value='logs'>
              <div className='space-y-4'>
                {customer.logs.map((log, idx) => {
                  const IconComp =
                    log.icon === 'coins'
                      ? Coins
                      : log.icon === 'ban'
                        ? Ban
                        : log.icon === 'lock'
                          ? Lock
                          : Edit3
                  const isLast = idx === customer.logs.length - 1
                  return (
                    <div
                      key={log.id}
                      className={cn(
                        'relative grid grid-cols-[20px_minmax(0,1fr)] gap-3',
                        !isLast &&
                          'before:absolute before:start-[9px] before:top-[22px] before:-bottom-4 before:w-px before:bg-[var(--surface-border)]'
                      )}
                    >
                      <span
                        className={cn(
                          'grid size-5 place-items-center rounded-full',
                          log.tone === 'primary' &&
                            'bg-[var(--primary-subtle)] text-primary',
                          log.tone === 'success' &&
                            'bg-[var(--success-bg)] text-[var(--success-fg)]',
                          log.tone === 'danger' &&
                            'bg-[var(--danger-bg)] text-[var(--danger-fg)]',
                          log.tone === 'neutral' &&
                            'bg-[var(--g-200)] text-[var(--foreground-tertiary)]'
                        )}
                      >
                        <IconComp className='size-3' />
                      </span>
                      <div>
                        <div className='flex items-center justify-between gap-2'>
                          <span className='text-[13px] font-medium text-[var(--foreground-strong)]'>
                            {log.title}
                          </span>
                          <span className='font-mono text-xs text-[var(--foreground-muted)] tabular-nums'>
                            {log.time}
                          </span>
                        </div>
                        <div className='mt-0.5 text-xs text-[var(--foreground-tertiary)]'>
                          {log.detail}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </TabsContent>
          </div>
        </Tabs>

        <SheetFooter>
          <Button
            type='button'
            variant='outline'
            size='sm'
            onClick={() => onOpenChange(false)}
          >
            关闭
          </Button>
          <Button
            type='button'
            size='sm'
            onClick={() => onOpenCredit(customer)}
          >
            <Coins className='size-3.5' />
            手工调账
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
