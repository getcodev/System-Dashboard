import { useEffect, useState } from 'react'
import { Check, ShieldAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import {
  type MockClient,
  PLAN_CATALOG,
  type PlanCode,
  useMockStore,
} from '@/mocks/mock-db'
import { SELF_MEDIA_PLATFORMS } from '@/mocks/platforms'

export function ClientGovernanceSheet({
  mode,
  client,
  defaultTab = 'profile',
  open,
  onOpenChange,
}: {
  mode: 'create' | 'edit'
  client: MockClient | null
  defaultTab?: string
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const createClient = useMockStore((s) => s.createClient)
  const updateClientProfile = useMockStore((s) => s.updateClientProfile)
  const renewClientPlan = useMockStore((s) => s.renewClientPlan)
  const updateClientPlatformLimits = useMockStore(
    (s) => s.updateClientPlatformLimits
  )

  const [activeTab, setActiveTab] = useState(defaultTab)

  // Profile / Create state
  const [username, setUsername] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [companyShortName, setCompanyShortName] = useState('')
  const [contactName, setContactName] = useState('')
  const [phone, setPhone] = useState('')
  const [industry, setIndustry] = useState('工业制造')
  const [website, setWebsite] = useState('')
  const [address, setAddress] = useState('')
  const [selectedPlan, setSelectedPlan] = useState<PlanCode>('pro')
  const [renewReason, setRenewReason] = useState('年度商业合同正式签约开通')

  // Entitlement overrides
  const [websiteLimit, setWebsiteLimit] = useState<string>('10')
  const [dailyQuota, setDailyQuota] = useState<string>('500')
  const [allowWebPublish, setAllowWebPublish] = useState(true)
  const [allowDesktopPublish, setAllowDesktopPublish] = useState(true)
  const [allowCustomModel, setAllowCustomModel] = useState(true)
  const [allowCustomStorage, setAllowCustomStorage] = useState(false)

  // 14 Self-media platform limits
  const [platformLimits, setPlatformLimits] = useState<Record<string, number>>(
    {}
  )

  useEffect(() => {
    setActiveTab(defaultTab)
  }, [defaultTab, open])

  useEffect(() => {
    if (!open) return
    if (mode === 'create') {
      setUsername('')
      setCompanyName('')
      setCompanyShortName('')
      setContactName('')
      setPhone('')
      setIndustry('工业制造')
      setWebsite('')
      setAddress('')
      setSelectedPlan('pro')
      return
    }
    if (client) {
      setUsername(client.username)
      setCompanyName(client.companyName)
      setCompanyShortName(client.companyShortName)
      setContactName(client.contactName)
      setPhone(client.phone)
      setIndustry(client.industry)
      setWebsite(client.website)
      setAddress(client.address)
      setSelectedPlan(client.planCode)
      setRenewReason('年度续约延长服务周期 12 个月')
      setWebsiteLimit(String(client.websiteLimit))
      setDailyQuota(
        client.dailyPublishQuota === null ? '' : String(client.dailyPublishQuota)
      )
      setAllowWebPublish(client.allowWebPublish)
      setAllowDesktopPublish(client.allowDesktopPublish)
      setAllowCustomModel(client.allowCustomModel)
      setAllowCustomStorage(client.allowCustomStorage)
      setPlatformLimits({ ...client.platformLimits })
    }
  }, [open, mode, client])

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!username.trim() || !companyName.trim()) {
      toast.warning('请填写客户登录账号与企业全称')
      return
    }
    createClient({
      username: username.trim(),
      companyName: companyName.trim(),
      companyShortName:
        companyShortName.trim() || companyName.trim().slice(0, 4),
      contactName: contactName.trim() || '未填写',
      phone: phone.trim() || '—',
      industry: industry.trim() || '通用企业',
      website: website.trim(),
      address: address.trim(),
      planCode: selectedPlan,
    })
    toast.success(`客户「${companyName.trim()}」已开户并实时下发套餐权益`)
    onOpenChange(false)
  }

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault()
    if (!client) return
    updateClientProfile(client.id, {
      companyName: companyName.trim(),
      companyShortName: companyShortName.trim(),
      contactName: contactName.trim(),
      phone: phone.trim(),
      industry: industry.trim(),
      website: website.trim(),
      address: address.trim(),
    })
    toast.success('客户企业资料与 {地址} 占位符数据源已更新')
  }

  const handleRenewSubmit = () => {
    if (!client) return
    if (!renewReason.trim()) {
      toast.warning('请填写开通或续费变更原因')
      return
    }
    renewClientPlan(client.id, selectedPlan, renewReason.trim())
    toast.success(`已为「${client.companyShortName}」应用新套餐并延长有效期`)
  }

  const handleSaveEntitlements = () => {
    if (!client) return
    updateClientProfile(client.id, {
      websiteLimit: Math.max(0, Number(websiteLimit) || 0),
      dailyPublishQuota:
        dailyQuota.trim() === '' ? null : Math.max(0, Number(dailyQuota) || 0),
      allowWebPublish,
      allowDesktopPublish,
      allowCustomModel,
      allowCustomStorage,
    })
    toast.success('客户实时门禁配额与独立开关已生效')
  }

  const handleSavePlatforms = () => {
    if (!client) return
    updateClientPlatformLimits(client.id, platformLimits)
    toast.success('14 大自媒体平台账号绑定上限已同步下发至客户端')
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='flex w-full flex-col gap-0 p-0 sm:max-w-[660px]'>
        <SheetHeader className='border-b border-border/80 px-6 py-4 text-start'>
          {mode === 'create' ? (
            <>
              <SheetTitle className='text-base font-semibold'>
                新建终端客户开户
              </SheetTitle>
              <SheetDescription className='text-xs'>
                创建客户独立工作台账号，同步初始化订阅套餐、站点配额与初始算力包。
              </SheetDescription>
            </>
          ) : (
            client && (
              <div className='space-y-1.5'>
                <div className='flex flex-wrap items-center gap-2'>
                  <SheetTitle className='text-base font-semibold'>
                    {client.companyName}
                  </SheetTitle>
                  <Badge variant='outline' className='text-[11px] font-normal'>
                    {client.planName}
                  </Badge>
                </div>
                <SheetDescription className='flex flex-wrap items-center gap-x-3 gap-y-1 text-xs'>
                  <span>
                    账号：<code className='font-mono'>@{client.username}</code>
                  </span>
                  <span>·</span>
                  <span>到期：{client.expiresAt}</span>
                  <span>·</span>
                  <span className='tabular-nums'>
                    可用算力：{client.creditsBalance.toLocaleString()} 点
                  </span>
                </SheetDescription>
              </div>
            )
          )}
        </SheetHeader>

        {mode === 'create' ? (
          <form
            onSubmit={handleCreateSubmit}
            className='flex-1 space-y-5 overflow-y-auto px-6 py-5'
          >
            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
              <div className='space-y-1.5'>
                <Label className='text-xs'>
                  客户登录账号 <span className='text-destructive'>*</span>
                </Label>
                <Input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder='如：huaxing_tech'
                  className='h-8 font-mono text-xs'
                />
              </div>
              <div className='space-y-1.5'>
                <Label className='text-xs'>所属行业分类</Label>
                <Input
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  placeholder='如：工业制造 / 企服财税'
                  className='h-8 text-xs'
                />
              </div>
              <div className='space-y-1.5 sm:col-span-2'>
                <Label className='text-xs'>
                  企业全称 <span className='text-destructive'>*</span>
                </Label>
                <Input
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder='营业执照完整企业名称'
                  className='h-8 text-xs'
                />
              </div>
              <div className='space-y-1.5'>
                <Label className='text-xs'>企业品牌简称</Label>
                <Input
                  value={companyShortName}
                  onChange={(e) => setCompanyShortName(e.target.value)}
                  placeholder='注入 {企业简称} 变量'
                  className='h-8 text-xs'
                />
              </div>
              <div className='space-y-1.5'>
                <Label className='text-xs'>业务联系人与手机</Label>
                <div className='flex gap-2'>
                  <Input
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder='联系人'
                    className='h-8 w-24 text-xs'
                  />
                  <Input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder='11 位手机号'
                    className='h-8 flex-1 font-mono text-xs'
                  />
                </div>
              </div>
              <div className='space-y-1.5 sm:col-span-2'>
                <Label className='text-xs'>
                  企业经营地址（绑定提示词 <code className='font-mono'>{'{地址}'}</code> 占位符）
                </Label>
                <Input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder='如：苏州市工业园区星湖街 328 号创意产业园'
                  className='h-8 text-xs'
                />
              </div>
            </div>

            <div className='space-y-2.5'>
              <Label className='text-xs'>选择初始开通套餐</Label>
              <div className='grid grid-cols-1 gap-2.5 sm:grid-cols-2'>
                {PLAN_CATALOG.map((plan) => {
                  const active = selectedPlan === plan.code
                  return (
                    <button
                      key={plan.code}
                      type='button'
                      onClick={() => setSelectedPlan(plan.code)}
                      className={cn(
                        'flex flex-col items-start rounded-lg border p-3 text-start transition-colors',
                        active
                          ? 'border-foreground bg-muted/40'
                          : 'border-border/80 hover:bg-muted/20'
                      )}
                    >
                      <div className='flex w-full items-center justify-between'>
                        <span className='text-xs font-semibold'>{plan.name}</span>
                        <span className='font-mono text-xs font-semibold tabular-nums'>
                          ¥{plan.priceRmb.toLocaleString()}
                          <span className='font-normal text-muted-foreground'>
                            /{plan.durationLabel}
                          </span>
                        </span>
                      </div>
                      <div className='mt-1.5 text-[11px] text-muted-foreground'>
                        站点上限 {plan.websiteLimit} 个 · 含{' '}
                        {(plan.includedCredits / 1000).toFixed(0)}k 算力
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className='flex justify-end gap-2 border-t border-border/70 pt-4'>
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={() => onOpenChange(false)}
              >
                取消
              </Button>
              <Button type='submit' size='sm'>
                立即创建并下发权益
              </Button>
            </div>
          </form>
        ) : (
          client && (
            <Tabs
              value={activeTab}
              onValueChange={setActiveTab}
              className='flex flex-1 flex-col overflow-hidden'
            >
              <div className='border-b border-border/80 px-6 pt-2'>
                <TabsList className='h-9 w-full justify-start gap-1 bg-transparent p-0'>
                  <TabsTrigger
                    value='profile'
                    className='rounded-none border-b-2 border-transparent px-3 pb-2 text-xs data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none'
                  >
                    基础资料
                  </TabsTrigger>
                  <TabsTrigger
                    value='renew'
                    className='rounded-none border-b-2 border-transparent px-3 pb-2 text-xs data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none'
                  >
                    开通 / 续费
                  </TabsTrigger>
                  <TabsTrigger
                    value='entitlements'
                    className='rounded-none border-b-2 border-transparent px-3 pb-2 text-xs data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none'
                  >
                    权益微调
                  </TabsTrigger>
                  <TabsTrigger
                    value='platforms'
                    className='rounded-none border-b-2 border-transparent px-3 pb-2 text-xs data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none'
                  >
                    14 平台上限
                  </TabsTrigger>
                  <TabsTrigger
                    value='logs'
                    className='rounded-none border-b-2 border-transparent px-3 pb-2 text-xs data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none'
                  >
                    变更记录 ({client.logs.length})
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className='flex-1 overflow-y-auto px-6 py-5'>
                <TabsContent value='profile' className='mt-0'>
                  <form onSubmit={handleSaveProfile} className='space-y-4'>
                    <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
                      <div className='space-y-1.5 sm:col-span-2'>
                        <Label className='text-xs'>企业全称</Label>
                        <Input
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                          className='h-8 text-xs'
                        />
                      </div>
                      <div className='space-y-1.5'>
                        <Label className='text-xs'>
                          企业简称（<code className='font-mono'>{'{企业简称}'}</code>）
                        </Label>
                        <Input
                          value={companyShortName}
                          onChange={(e) => setCompanyShortName(e.target.value)}
                          className='h-8 text-xs'
                        />
                      </div>
                      <div className='space-y-1.5'>
                        <Label className='text-xs'>所属行业</Label>
                        <Input
                          value={industry}
                          onChange={(e) => setIndustry(e.target.value)}
                          className='h-8 text-xs'
                        />
                      </div>
                      <div className='space-y-1.5'>
                        <Label className='text-xs'>联系人</Label>
                        <Input
                          value={contactName}
                          onChange={(e) => setContactName(e.target.value)}
                          className='h-8 text-xs'
                        />
                      </div>
                      <div className='space-y-1.5'>
                        <Label className='text-xs'>联系手机号</Label>
                        <Input
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className='h-8 font-mono text-xs'
                        />
                      </div>
                      <div className='space-y-1.5 sm:col-span-2'>
                        <Label className='text-xs'>企业主官网地址</Label>
                        <Input
                          value={website}
                          onChange={(e) => setWebsite(e.target.value)}
                          className='h-8 font-mono text-xs'
                        />
                      </div>
                      <div className='space-y-1.5 sm:col-span-2'>
                        <Label className='text-xs'>
                          经营服务地址（提示词保留占位符{' '}
                          <code className='font-mono'>{'{地址}'}</code> 数据源）
                        </Label>
                        <Input
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          className='h-8 text-xs'
                        />
                      </div>
                    </div>
                    <div className='flex justify-end pt-2'>
                      <Button type='submit' size='sm'>
                        保存基础资料
                      </Button>
                    </div>
                  </form>
                </TabsContent>

                <TabsContent value='renew' className='mt-0 space-y-4'>
                  <div className='grid grid-cols-1 gap-2.5 sm:grid-cols-2'>
                    {PLAN_CATALOG.map((plan) => {
                      const active = selectedPlan === plan.code
                      return (
                        <button
                          key={plan.code}
                          type='button'
                          onClick={() => setSelectedPlan(plan.code)}
                          className={cn(
                            'relative flex flex-col items-start rounded-lg border p-3.5 text-start transition-colors',
                            active
                              ? 'border-foreground bg-muted/40'
                              : 'border-border/80 hover:bg-muted/20'
                          )}
                        >
                          <div className='flex w-full items-center justify-between'>
                            <span className='text-xs font-semibold'>
                              {plan.name}
                            </span>
                            {active && <Check className='size-3.5' />}
                          </div>
                          <div className='mt-1 font-mono text-base font-semibold tabular-nums'>
                            ¥{plan.priceRmb.toLocaleString()}
                            <span className='ms-1 text-[11px] font-normal text-muted-foreground'>
                              / {plan.durationLabel}
                            </span>
                          </div>
                          <div className='mt-2 space-y-0.5 text-[11px] text-muted-foreground'>
                            <div>
                              站点绑定上限：{plan.websiteLimit} 个 · 日发文：
                              {plan.dailyPublishQuota ?? '不限'}
                            </div>
                            <div>
                              配套算力：{plan.includedCredits.toLocaleString()} 点
                            </div>
                          </div>
                        </button>
                      )
                    })}
                  </div>

                  <div className='space-y-1.5'>
                    <Label className='text-xs'>开通 / 续费审计事由</Label>
                    <Input
                      value={renewReason}
                      onChange={(e) => setRenewReason(e.target.value)}
                      className='h-8 text-xs'
                    />
                  </div>

                  <div className='flex justify-end pt-1'>
                    <Button size='sm' onClick={handleRenewSubmit}>
                      执行套餐变更并顺延有效期
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value='entitlements' className='mt-0 space-y-4'>
                  <div className='rounded-lg border border-border/70 bg-muted/20 p-3 text-xs text-muted-foreground'>
                    单客特批配额优先于套餐默认模板，保存后客户端写接口门禁即时按新阈值拦截或放行。
                  </div>

                  <div className='grid grid-cols-2 gap-4'>
                    <div className='space-y-1.5'>
                      <Label className='text-xs'>CMS 网站绑定上限（个）</Label>
                      <Input
                        type='number'
                        min={0}
                        value={websiteLimit}
                        onChange={(e) => setWebsiteLimit(e.target.value)}
                        className='h-8 font-mono text-xs tabular-nums'
                      />
                    </div>
                    <div className='space-y-1.5'>
                      <Label className='text-xs'>
                        单日发文配额（篇，留空代表不限）
                      </Label>
                      <Input
                        type='number'
                        min={0}
                        value={dailyQuota}
                        onChange={(e) => setDailyQuota(e.target.value)}
                        placeholder='不限篇数'
                        className='h-8 font-mono text-xs tabular-nums'
                      />
                    </div>
                  </div>

                  <div className='divide-y divide-border/70 rounded-lg border border-border/80'>
                    {[
                      {
                        label: '允许 Web 云端网站直发',
                        desc: '开启后可在网页工作台直接推送 CMS 站点文章',
                        checked: allowWebPublish,
                        onChange: setAllowWebPublish,
                      },
                      {
                        label: '允许桌面客户端自媒体矩阵发布',
                        desc: '授权登录星辰发 Electron 桌面执行器派发自媒体任务',
                        checked: allowDesktopPublish,
                        onChange: setAllowDesktopPublish,
                      },
                      {
                        label: '允许配置私有大模型 API Key',
                        desc: '支持客户接入自有 DeepSeek / 通义千问密钥免扣平台算力',
                        checked: allowCustomModel,
                        onChange: setAllowCustomModel,
                      },
                      {
                        label: '允许配置企业自有 OSS / COS 存储桶',
                        desc: '图片素材直传客户私有云存储域名，保障外链资产独立',
                        checked: allowCustomStorage,
                        onChange: setAllowCustomStorage,
                      },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className='flex items-center justify-between gap-4 px-3.5 py-3'
                      >
                        <div>
                          <div className='text-xs font-medium'>{item.label}</div>
                          <div className='text-[11px] text-muted-foreground'>
                            {item.desc}
                          </div>
                        </div>
                        <Switch
                          checked={item.checked}
                          onCheckedChange={item.onChange}
                        />
                      </div>
                    ))}
                  </div>

                  <div className='flex justify-end'>
                    <Button size='sm' onClick={handleSaveEntitlements}>
                      保存特批门禁配置
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value='platforms' className='mt-0 space-y-4'>
                  <div className='flex flex-wrap items-center justify-between gap-2'>
                    <span className='text-xs text-muted-foreground'>
                      设为 <code className='font-mono'>0</code> 即禁止绑定该平台账号
                    </span>
                    <div className='flex gap-1.5'>
                      <Button
                        type='button'
                        variant='outline'
                        size='sm'
                        className='h-7 text-xs'
                        onClick={() => {
                          const next: Record<string, number> = {}
                          for (const p of SELF_MEDIA_PLATFORMS) next[p.key] = 10
                          setPlatformLimits(next)
                        }}
                      >
                        全平台设为 10 个
                      </Button>
                      <Button
                        type='button'
                        variant='outline'
                        size='sm'
                        className='h-7 text-xs'
                        onClick={() => {
                          const next: Record<string, number> = {}
                          for (const p of SELF_MEDIA_PLATFORMS) {
                            next[p.key] = p.supported ? p.defaultLimit : 0
                          }
                          setPlatformLimits(next)
                        }}
                      >
                        仅开放主力直发平台
                      </Button>
                    </div>
                  </div>

                  <div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
                    {SELF_MEDIA_PLATFORMS.map((platform) => {
                      const val = platformLimits[platform.key] ?? 0
                      return (
                        <div
                          key={platform.key}
                          className={cn(
                            'flex items-center justify-between rounded-lg border px-3 py-2 transition-colors',
                            val > 0
                              ? 'border-border/90 bg-background'
                              : 'border-border/50 bg-muted/20 opacity-70'
                          )}
                        >
                          <div className='flex items-center gap-2.5 min-w-0'>
                            <img
                              src={platform.icon}
                              alt={platform.name}
                              className='size-6 shrink-0 rounded object-contain'
                            />
                            <div className='min-w-0'>
                              <div className='truncate text-xs font-medium'>
                                {platform.name}
                              </div>
                              <div className='text-[10px] text-muted-foreground'>
                                {platform.supported ? '主力图文直发' : '扩展生态矩阵'}
                              </div>
                            </div>
                          </div>
                          <div className='flex items-center gap-1.5'>
                            <Input
                              type='number'
                              min={0}
                              max={200}
                              value={val}
                              onChange={(e) =>
                                setPlatformLimits((prev) => ({
                                  ...prev,
                                  [platform.key]: Math.max(
                                    0,
                                    Number(e.target.value) || 0
                                  ),
                                }))
                              }
                              className='h-7 w-16 text-end font-mono text-xs tabular-nums'
                            />
                            <span className='text-[11px] text-muted-foreground'>
                              个
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  <div className='flex justify-end pt-1'>
                    <Button size='sm' onClick={handleSavePlatforms}>
                      同步 14 平台账号上限
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value='logs' className='mt-0 space-y-3'>
                  <div className='flex items-center gap-2 rounded-lg border border-border/70 bg-muted/20 px-3 py-2 text-[11px] text-muted-foreground'>
                    <ShieldAlert className='size-3.5 shrink-0 text-foreground' />
                    <span>
                      产生过付费或算力流水的企业客户受财务账本保护，仅支持停用，严禁物理级联删除。
                    </span>
                  </div>

                  <div className='space-y-2.5'>
                    {client.logs.map((log) => (
                      <div
                        key={log.id}
                        className='rounded-lg border border-border/80 p-3 text-xs'
                      >
                        <div className='flex items-center justify-between'>
                          <span className='font-medium'>{log.action}</span>
                          <span className='font-mono text-[11px] text-muted-foreground tabular-nums'>
                            {log.createdAt}
                          </span>
                        </div>
                        <div className='mt-1 text-[11px] text-muted-foreground'>
                          套餐变更：{log.beforePlan} →{' '}
                          <span className='font-medium text-foreground'>
                            {log.afterPlan}
                          </span>{' '}
                          · 操作人：{log.operator}
                        </div>
                        <div className='mt-1.5 rounded bg-muted/40 px-2.5 py-1.5 text-[11px] text-foreground/90'>
                          {log.reason}
                        </div>
                      </div>
                    ))}
                  </div>
                </TabsContent>
              </div>
            </Tabs>
          )
        )}
      </SheetContent>
    </Sheet>
  )
}
