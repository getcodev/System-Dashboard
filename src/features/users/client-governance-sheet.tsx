import { useEffect, useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  Ban,
  ChevronRight,
  Coins,
  Copy,
  Edit3,
  Lock,
  RotateCcw,
} from 'lucide-react'
import { appMessage, copyToClipboard } from '@/lib/feedback'
import { cn } from '@/lib/utils'
import {
  CLIENT_WORKBENCH_MENUS,
  type ClientState,
  CUSTOMER_INDUSTRIES,
  type MockCustomer,
  PLAN_CATALOG,
  type PlanCode,
  useMockStore,
} from '@/mocks/mock-db'
import { SELF_MEDIA_PLATFORMS } from '@/mocks/platforms'
import { NumberStepper } from '@/components/biz'
import { Badge, StatusBadge, type StatusTone } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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

const KYC_META: Record<
  MockCustomer['kycStatus'],
  { label: string; tone: StatusTone }
> = {
  verified: { label: '企业实名已通过', tone: 'success' },
  pending: { label: '实名审核中', tone: 'warning' },
  rejected: { label: '实名已驳回', tone: 'danger' },
  unverified: { label: '未提交实名', tone: 'neutral' },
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
  const commercialPlans = useMockStore((s) => s.commercialPlans)
  const updateCustomerProfile = useMockStore((s) => s.updateCustomerProfile)
  const updateCustomerEntitlements = useMockStore(
    (s) => s.updateCustomerEntitlements
  )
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

  // Tab 1 档案可编辑态
  const [editName, setEditName] = useState('')
  const [editIndustry, setEditIndustry] = useState('')
  const [editAddress, setEditAddress] = useState('')

  // Tab 3 独立权益微调态
  const [siteOverride, setSiteOverride] = useState(8)
  const [dailyOverride, setDailyOverride] = useState(500)
  const [allowWeb, setAllowWeb] = useState(true)
  const [allowDesktop, setAllowDesktop] = useState(true)
  const [allowCustomModel, setAllowCustomModel] = useState(false)
  const [allowCustomStorage, setAllowCustomStorage] = useState(false)
  const [enabledModules, setEnabledModules] = useState<string[]>([])

  useEffect(() => {
    if (open && customer) {
      const mappedTab = defaultTab === 'logs' ? 'ledger' : defaultTab
      setActiveTab(mappedTab)
      setPickedPlan(customer.planCode)
      setPlatformLimits({ ...customer.platformLimits })
      setEditName(customer.name)
      setEditIndustry(customer.industry)
      setEditAddress(customer.address)

      const ent = customer.entitlements
      setSiteOverride(ent?.siteLimitOverride ?? customer.siteLimit)
      setDailyOverride(ent?.dailyPublishOverride ?? 500)
      setAllowWeb(ent?.allowWebPublish ?? true)
      setAllowDesktop(ent?.allowDesktopPublish ?? true)
      setAllowCustomModel(ent?.allowCustomModel ?? false)
      setAllowCustomStorage(ent?.allowCustomStorage ?? false)
      setEnabledModules(
        ent?.enabledModules ??
          CLIENT_WORKBENCH_MENUS.flatMap((g) => [...g.items])
      )
    }
  }, [open, defaultTab, customer])

  // 动态同步产品与套餐管理中启用的套餐（联动 Phase 3 & Phase 4.4）
  const activePlans = useMemo(() => {
    const enabledCommercial = commercialPlans.filter((p) => p.enabled)
    if (enabledCommercial.length > 0) return enabledCommercial
    return PLAN_CATALOG.map((p) => ({
      id: p.code,
      code: p.code,
      name: p.name,
      priceRmb: p.priceRmb,
      siteLimit: p.siteLimit,
      dailyPublishQuota: p.dailyPublishQuota ?? 2000,
      includedCredits: p.includedCredits,
      platformLimits: {},
    }))
  }, [commercialPlans])

  if (!customer) return null

  const st = STATE_META[customer.state]
  const kycMeta = KYC_META[customer.kycStatus || 'unverified']
  const isLedgerGuarded = customer.paid || customer.creditsConsumed > 0

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent size='lg' className='flex flex-col'>
        {/* 头部固定不动，5-Tab 丝滑切换零重绘零频闪 */}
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
            <TabsList variant='underline' className='gap-4'>
              <TabsTrigger value='overview'>基本档案与实名</TabsTrigger>
              <TabsTrigger value='plan'>套餐开通与续费</TabsTrigger>
              <TabsTrigger value='entitlements'>独立权益微调</TabsTrigger>
              <TabsTrigger value='accounts'>
                14 平台上限
                <Badge variant='count' className='ms-1'>
                  {customer.mediaUsed}
                </Badge>
              </TabsTrigger>
              <TabsTrigger value='ledger'>算力账本与审计</TabsTrigger>
            </TabsList>
          </div>

          <div className='flex-1 overflow-y-auto p-5'>
            {/* Tab 1：基本档案与实名状态 */}
            <TabsContent value='overview' className='space-y-6'>
              <section className='space-y-3.5'>
                <div className='flex items-center justify-between'>
                  <h3 className='text-sm font-medium text-foreground'>
                    企业档案与实名认证状态
                  </h3>
                  <Link
                    to='/approvals'
                    onClick={() => onOpenChange(false)}
                    className='inline-flex items-center gap-0.5 text-xs font-medium text-primary hover:underline'
                  >
                    查看实名核验单 <ChevronRight className='size-3.5' />
                  </Link>
                </div>

                <div className='flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] px-3.5 py-2.5'>
                  <div className='flex items-center gap-2 text-[13px]'>
                    <span className='text-[var(--foreground-tertiary)]'>
                      实名门禁：
                    </span>
                    <StatusBadge tone={kycMeta.tone} label={kycMeta.label} />
                  </div>
                  <span className='font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                    到期 {customer.expire} · 最近活跃 {customer.active}
                  </span>
                </div>

                <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2'>
                  <div className='space-y-1.5'>
                    <Label className='text-xs text-[var(--foreground-tertiary)]'>
                      企业/租户名称
                    </Label>
                    <Input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                    />
                  </div>
                  <div className='space-y-1.5'>
                    <Label className='text-xs text-[var(--foreground-tertiary)]'>
                      所属行业
                    </Label>
                    <Select
                      value={editIndustry}
                      onValueChange={setEditIndustry}
                    >
                      <SelectTrigger className='w-full'>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CUSTOMER_INDUSTRIES.map((ind) => (
                          <SelectItem key={ind} value={ind}>
                            {ind}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className='space-y-1.5 sm:col-span-2'>
                    <Label className='flex items-center gap-1.5 text-xs text-[var(--foreground-tertiary)]'>
                      <span>企业经营地址</span>
                      <span className='inline-flex items-center gap-0.5 rounded-[4px] bg-[var(--warning-bg)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--warning-fg)]'>
                        <Lock className='size-2.5' />
                        &#123;地址&#125; 保护字段
                      </span>
                    </Label>
                    <div className='flex gap-2'>
                      <Input
                        value={editAddress}
                        onChange={(e) => setEditAddress(e.target.value)}
                        className='flex-1'
                      />
                      <Button
                        type='button'
                        size='default'
                        onClick={() => {
                          updateCustomerProfile(customer.id, {
                            name: editName.trim() || customer.name,
                            industry: editIndustry,
                            address: editAddress.trim() || customer.address,
                          })
                          appMessage.success('客户档案与经营地址已更新')
                        }}
                      >
                        保存档案
                      </Button>
                    </div>
                  </div>
                </div>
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
                  高危治理区（财务账本红线 D-12）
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
                        {isLedgerGuarded
                          ? '该客户已产生财务/算力账本流水，严禁物理删除，仅允许停用。'
                          : '仅限零流水测试号清退，删除后不可恢复。'}
                      </div>
                    </div>

                    {isLedgerGuarded ? (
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
                          该客户已产生财务/算力账本流水，严禁物理删除，仅允许停用（D-12）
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

            {/* Tab 2：套餐开通与续费变更（实时读取已启用套餐目录） */}
            <TabsContent value='plan' className='space-y-6'>
              <section>
                <div className='mb-3 flex items-center justify-between'>
                  <h3 className='text-sm font-medium text-foreground'>
                    选择产品与启用套餐规格
                  </h3>
                  <span className='text-xs text-[var(--foreground-tertiary)]'>
                    当前到期{' '}
                    <span className='font-mono font-medium text-[var(--foreground-strong)] tabular-nums'>
                      {customer.expire}
                    </span>
                  </span>
                </div>

                <div className='grid grid-cols-1 gap-2.5 sm:grid-cols-2'>
                  {activePlans.map((p) => {
                    const planKey = (
                      ['flagship', 'pro', 'basic', 'trial'].includes(p.code)
                        ? p.code
                        : 'flagship'
                    ) as PlanCode
                    const checked = pickedPlan === planKey && p.code === pickedPlan
                    const isSelected = p.code === pickedPlan || checked
                    return (
                      <button
                        key={p.id}
                        type='button'
                        role='radio'
                        aria-checked={isSelected}
                        onClick={() => setPickedPlan(planKey)}
                        className={cn(
                          'flex flex-col gap-1 rounded-[8px] border p-3.5 text-start transition-[border-color,background-color,box-shadow] duration-150',
                          isSelected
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
                          {p.siteLimit} 站点 · 日发 {p.dailyPublishQuota} 篇 · 赠{' '}
                          {p.includedCredits.toLocaleString('zh-CN')} 点
                        </div>
                      </button>
                    )
                  })}
                </div>
              </section>

              <div className='flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] px-4 py-3.5'>
                <div>
                  <div className='text-[13px] font-medium text-[var(--foreground-strong)]'>
                    变更套餐权益并顺延周期
                  </div>
                  <div className='text-xs text-[var(--foreground-tertiary)]'>
                    保存后即时刷新终端客户工作台 RBAC 套餐快照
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
                        `已将「${customer.name}」变更为${p?.name ?? '新套餐'}`
                      )
                    }}
                  >
                    应用套餐变更
                  </Button>
                </div>
              </div>

              <section>
                <h3 className='mb-3 text-sm font-medium text-foreground'>
                  会员变更时间线
                </h3>
                <div className='space-y-3'>
                  {customer.logs
                    .filter((l) => l.icon === 'edit')
                    .map((log) => (
                      <div
                        key={log.id}
                        className='flex items-center justify-between rounded-[8px] border border-[var(--row-border)] px-3.5 py-2.5 text-xs'
                      >
                        <div>
                          <div className='font-medium text-foreground'>
                            {log.title}
                          </div>
                          <div className='text-[var(--foreground-tertiary)]'>
                            {log.detail}
                          </div>
                        </div>
                        <span className='font-mono text-[var(--foreground-muted)] tabular-nums'>
                          {log.time}
                        </span>
                      </div>
                    ))}
                </div>
              </section>
            </TabsContent>

            {/* Tab 3：独立权益微调（单租户覆盖套餐默认值） */}
            <TabsContent value='entitlements' className='space-y-5'>
              <div className='rounded-[8px] border border-[var(--primary-light-8)] bg-[var(--primary-subtle)] px-3.5 py-2.5 text-xs text-foreground'>
                单租户特批覆盖优先级高于所属「{customer.planName}」默认配额，适用于大客户私有增购与灰度功能放行。
              </div>

              <Card className='divide-y divide-[var(--row-border)] p-0'>
                <div className='flex items-center justify-between gap-3 px-4 py-3'>
                  <div>
                    <div className='text-[13px] font-medium text-foreground'>
                      官网 CMS 站点绑定上限特批
                    </div>
                    <div className='text-xs text-[var(--foreground-tertiary)]'>
                      覆盖套餐默认 {customer.siteLimit} 个站点限制
                    </div>
                  </div>
                  <NumberStepper
                    size='sm'
                    value={siteOverride}
                    min={1}
                    max={200}
                    onChange={setSiteOverride}
                  />
                </div>

                <div className='flex items-center justify-between gap-3 px-4 py-3'>
                  <div>
                    <div className='text-[13px] font-medium text-foreground'>
                      单日全渠道发布配额上限（篇/日）
                    </div>
                    <div className='text-xs text-[var(--foreground-tertiary)]'>
                      步长 50 篇，防止异常脚本打满队列
                    </div>
                  </div>
                  <NumberStepper
                    size='sm'
                    value={dailyOverride}
                    min={10}
                    max={10000}
                    step={50}
                    onChange={setDailyOverride}
                  />
                </div>

                {[
                  {
                    label: '允许网页工作台直接发起 CMS 发布',
                    desc: '支持企业站免客户端云端定时推送',
                    checked: allowWeb,
                    onChange: setAllowWeb,
                  },
                  {
                    label: '允许登录 Electron 桌面端发布执行器',
                    desc: '开启本地浏览器隔离会话与 14 自媒体矩阵投递',
                    checked: allowDesktop,
                    onChange: setAllowDesktop,
                  },
                  {
                    label: '允许接入客户自有大模型 API Key（BYOK）',
                    desc: '开启后自有通道调用不扣减平台共享池算力',
                    checked: allowCustomModel,
                    onChange: setAllowCustomModel,
                  },
                  {
                    label: '允许绑定客户私有 OSS / COS 存储桶',
                    desc: '文章配图直接转存至客户自有 CDN 域名',
                    checked: allowCustomStorage,
                    onChange: setAllowCustomStorage,
                  },
                ].map((sw) => (
                  <div
                    key={sw.label}
                    className='flex items-center justify-between gap-3 px-4 py-3'
                  >
                    <div>
                      <div className='text-[13px] font-medium text-foreground'>
                        {sw.label}
                      </div>
                      <div className='text-xs text-[var(--foreground-tertiary)]'>
                        {sw.desc}
                      </div>
                    </div>
                    <Switch
                      checked={sw.checked}
                      onCheckedChange={sw.onChange}
                    />
                  </div>
                ))}
              </Card>

              <section className='space-y-2.5'>
                <div className='flex items-center justify-between'>
                  <h3 className='text-sm font-medium text-foreground'>
                    终端客户工作台菜单模块开关
                  </h3>
                  <Button
                    type='button'
                    size='xs'
                    onClick={() => {
                      updateCustomerEntitlements(customer.id, {
                        siteLimitOverride: siteOverride,
                        dailyPublishOverride: dailyOverride,
                        allowWebPublish: allowWeb,
                        allowDesktopPublish: allowDesktop,
                        allowCustomModel,
                        allowCustomStorage,
                        enabledModules,
                      })
                      appMessage.success('单租户独立权益覆盖已保存生效')
                    }}
                  >
                    保存独立权益
                  </Button>
                </div>

                <div className='grid grid-cols-1 gap-2.5 sm:grid-cols-2'>
                  {CLIENT_WORKBENCH_MENUS.map((grp) => (
                    <Card key={grp.group} className='space-y-2 p-3.5'>
                      <div className='text-xs font-medium text-[var(--foreground-tertiary)]'>
                        {grp.group}
                      </div>
                      <div className='space-y-1.5'>
                        {grp.items.map((modName) => {
                          const on = enabledModules.includes(modName)
                          return (
                            <label
                              key={modName}
                              className='flex cursor-pointer items-center gap-2 text-[13px] text-[var(--foreground-secondary)] select-none'
                            >
                              <Checkbox
                                checked={on}
                                onCheckedChange={(v) =>
                                  setEnabledModules((prev) =>
                                    v === true
                                      ? [...prev, modName]
                                      : prev.filter((x) => x !== modName)
                                  )
                                }
                              />
                              <span>{modName}</span>
                            </label>
                          )
                        })}
                      </div>
                    </Card>
                  ))}
                </div>
              </section>
            </TabsContent>

            {/* Tab 4：14 平台账号上限（NumberStepper 精细调整 + 一键恢复默认） */}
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
                    14 自媒体平台绑定上限（设为 0 即禁止绑定）
                  </h3>
                  <div className='flex items-center gap-2'>
                    <Button
                      type='button'
                      variant='outline'
                      size='xs'
                      onClick={() => {
                        const matched = commercialPlans.find(
                          (p) => p.code === customer.planCode
                        )
                        const defaults: Record<string, number> = {}
                        SELF_MEDIA_PLATFORMS.forEach((p) => {
                          defaults[p.key] =
                            matched?.platformLimits?.[p.key] ?? p.defaultLimit
                        })
                        setPlatformLimits(defaults)
                        appMessage.info('已恢复为当前套餐默认平台配额')
                      }}
                    >
                      <RotateCcw className='size-3' />
                      恢复套餐默认
                    </Button>
                    <Button
                      type='button'
                      size='xs'
                      onClick={() => {
                        updateCustomerPlatformLimits(
                          customer.id,
                          platformLimits
                        )
                        appMessage.success('14 平台绑定上限已保存并实时下发')
                      }}
                    >
                      保存平台配额
                    </Button>
                  </div>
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
                        <NumberStepper
                          size='xs'
                          value={val}
                          min={0}
                          max={200}
                          inputWidthClassName='w-11'
                          ariaLabel={`${p.name}账号上限`}
                          onChange={(next) =>
                            setPlatformLimits((prev) => ({
                              ...prev,
                              [p.key]: next,
                            }))
                          }
                        />
                      </div>
                    )
                  })}
                </div>
              </section>
            </TabsContent>

            {/* Tab 5：算力账本与审计轨迹 */}
            <TabsContent value='ledger' className='space-y-6'>
              <div className='grid grid-cols-3 gap-2.5'>
                <Card className='p-3.5'>
                  <div className='text-xs text-[var(--foreground-tertiary)]'>
                    当前可用余额
                  </div>
                  <div className='mt-1 font-mono text-base font-medium text-foreground tabular-nums'>
                    {customer.credits.toLocaleString('zh-CN')} 点
                  </div>
                </Card>
                <Card className='p-3.5'>
                  <div className='text-xs text-[var(--foreground-tertiary)]'>
                    任务预冻结中
                  </div>
                  <div className='mt-1 font-mono text-base font-medium text-[var(--warning-fg)] tabular-nums'>
                    {(customer.frozenCredits || 0).toLocaleString('zh-CN')} 点
                  </div>
                </Card>
                <Card className='p-3.5'>
                  <div className='text-xs text-[var(--foreground-tertiary)]'>
                    历史累计消耗
                  </div>
                  <div className='mt-1 font-mono text-base font-medium text-[var(--foreground-secondary)] tabular-nums'>
                    {(customer.creditsConsumed || 0).toLocaleString('zh-CN')} 点
                  </div>
                </Card>
              </div>

              <section className='space-y-2.5'>
                <div className='flex items-center justify-between'>
                  <h3 className='text-sm font-medium text-foreground'>
                    最近算力账本流水
                  </h3>
                  <Link
                    to='/system-config/compute-ledger'
                    onClick={() => onOpenChange(false)}
                    className='inline-flex items-center gap-0.5 text-xs font-medium text-primary hover:underline'
                  >
                    前往全局流水账本 <ChevronRight className='size-3.5' />
                  </Link>
                </div>

                <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)]'>
                  <Table>
                    <TableHeader>
                      <TableRow className='hover:bg-transparent'>
                        <TableHead>记账时间</TableHead>
                        <TableHead>算力场景 / 幂等键</TableHead>
                        <TableHead className='text-end'>变动 (点)</TableHead>
                        <TableHead className='ps-6 text-end'>
                          结余 (点)
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {customer.ledger.map((entry) => (
                        <TableRow key={entry.id}>
                          <TableCell className='font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                            {entry.time}
                          </TableCell>
                          <TableCell>
                            <div className='text-[13px] text-foreground'>
                              {entry.scene}
                            </div>
                            {entry.idemKey && (
                              <button
                                type='button'
                                onClick={() =>
                                  void copyToClipboard(
                                    entry.idemKey!,
                                    `已复制幂等键 ${entry.idemKey}`
                                  )
                                }
                                className='inline-flex items-center gap-1 font-mono text-[11px] text-[var(--foreground-muted)] hover:text-primary'
                              >
                                {entry.idemKey}
                                <Copy className='size-2.5' />
                              </button>
                            )}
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
                          <TableCell className='ps-6 text-end font-mono tabular-nums'>
                            {entry.balanceAfter.toLocaleString('zh-CN')}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </section>

              <section className='space-y-3'>
                <h3 className='text-sm font-medium text-foreground'>
                  治理与安全审计轨迹
                </h3>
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
              </section>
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
