import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, Lock, RefreshCw, Save } from 'lucide-react'
import {
  type AdjustMembershipDto,
  type AdminUserListItem,
  type InstructionCategoryItem,
  type MembershipLogItem,
  type PlatformLimitsDetailResponse,
  type ProductPlanItem,
} from '@/contracts/admin-dto'
import { appMessage } from '@/lib/feedback'
import { MEDIA_PLATFORM_VISUALS } from '@/lib/platform-icons'
import {
  notifyAdminError,
  productsAdminService,
  templatesAdminService,
  useHasAdminPerm,
  usersAdminService,
} from '@/services/admin'
import { NumberStepper } from '@/components/biz'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { StatusIcon } from '@/components/ui/status-icon'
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
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

type TriStateStr = 'inherit' | 'true' | 'false'

function toTriStr(v: boolean | null | undefined): TriStateStr {
  if (v === true) return 'true'
  if (v === false) return 'false'
  return 'inherit'
}

function fromTriStr(s: TriStateStr): boolean | null {
  if (s === 'true') return true
  if (s === 'false') return false
  return null
}

export function ClientGovernanceSheet({
  open,
  onOpenChange,
  user,
  onUpdated,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: AdminUserListItem | null
  onUpdated: (fresh?: AdminUserListItem) => void
}) {
  const canUpdateUser = useHasAdminPerm('system:user:create')
  const canUpdateMembership = useHasAdminPerm('system:membership:update')

  const [tab, setTab] = useState('profile')
  const [plans, setPlans] = useState<ProductPlanItem[]>([])
  const [categories, setCategories] = useState<InstructionCategoryItem[]>([])
  const [memLogs, setMemLogs] = useState<MembershipLogItem[]>([])
  const [platformDetail, setPlatformDetail] =
    useState<PlatformLimitsDetailResponse | null>(null)
  const [saving, setSaving] = useState(false)

  // Tab 1: Profile form
  const [phone, setPhone] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [companyShortName, setCompanyShortName] = useState('')
  const [contactName, setContactName] = useState('')
  const [industryId, setIndustryId] = useState('ind_machinery')
  const [website, setWebsite] = useState('')
  const [address, setAddress] = useState('')
  const [enabledFlag, setEnabledFlag] = useState(true)

  // Tab 2: Renew / Plan switch
  const [renewPlanId, setRenewPlanId] = useState<number>(1)
  const [renewReason, setRenewReason] = useState('')

  // Tab 3: Single-field optimistic lock overrides (chained PATCH)
  const [localUpdatedAt, setLocalUpdatedAt] = useState('')
  const [ovWebsiteLimit, setOvWebsiteLimit] = useState(1)
  const [ovDailyUnlimited, setOvDailyUnlimited] = useState(false)
  const [ovDailyQuota, setOvDailyQuota] = useState(20)
  const [ovStorageInherit, setOvStorageInherit] = useState(true)
  const [ovStorageMb, setOvStorageMb] = useState(5120)
  const [ovExpiresAt, setOvExpiresAt] = useState('')
  const [ovWebPub, setOvWebPub] = useState<TriStateStr>('inherit')
  const [ovDeskPub, setOvDeskPub] = useState<TriStateStr>('inherit')
  const [ovCustomModel, setOvCustomModel] = useState<TriStateStr>('inherit')
  const [ovCustomStorage, setOvCustomStorage] = useState<TriStateStr>('inherit')
  const [adjustReason, setAdjustReason] = useState('')

  // Tab 4: 14 platform limits
  const [limitDrafts, setLimitDrafts] = useState<Record<string, number>>({})

  const hydrateFromUser = useCallback((u: AdminUserListItem) => {
    setPhone(u.phone || '')
    setCompanyName(u.companyName || '')
    setCompanyShortName(u.companyShortName || '')
    setContactName(u.contactName || '')
    setIndustryId(u.industryCategoryId || 'ind_machinery')
    setWebsite(u.website || '')
    setAddress(u.address || '')
    setEnabledFlag(u.status === 'enabled')

    const m = u.membership
    if (m) {
      setRenewPlanId(m.planId || 1)
      setLocalUpdatedAt(m.updatedAt)
      setOvWebsiteLimit(m.websiteLimit)
      setOvDailyUnlimited(m.dailyPublishQuota === null)
      setOvDailyQuota(m.dailyPublishQuota ?? 40)
      setOvStorageInherit(m.storageQuotaMbOverride === null)
      setOvStorageMb(m.storageQuotaMbOverride ?? m.storageQuotaMb)
      setOvExpiresAt(m.expiresAt)
      setOvWebPub(toTriStr(m.allowWebPublishOverride))
      setOvDeskPub(toTriStr(m.allowDesktopPublishOverride))
      setOvCustomModel(toTriStr(m.allowCustomModelOverride))
      setOvCustomStorage(toTriStr(m.allowCustomStorageOverride))
    }
    setRenewReason('')
    setAdjustReason('')
  }, [])

  const loadAuxData = useCallback(async (uid: number) => {
    try {
      const [plList, catList, logsRes, pfRes] = await Promise.all([
        productsAdminService.listPlans(),
        templatesAdminService.listCategories(),
        usersAdminService.listMembershipLogs(uid, { page: 1, pageSize: 30 }),
        usersAdminService.getPlatformLimits(uid),
      ])
      setPlans(plList)
      setCategories(catList)
      setMemLogs(logsRes.list)
      setPlatformDetail(pfRes)
      setLimitDrafts(pfRes.limits)
    } catch (err) {
      notifyAdminError(err, '加载客户治理详情失败')
    }
  }, [])

  useEffect(() => {
    if (open && user) {
      hydrateFromUser(user)
      void loadAuxData(user.id)
    }
  }, [open, user, hydrateFromUser, loadAuxData])

  if (!user) return null
  const currentPlan = plans.find((p) => p.id === user.membership?.planId)

  const handleSaveProfile = async () => {
    setSaving(true)
    try {
      const updated = await usersAdminService.update(user.id, {
        phone,
        companyName,
        companyShortName,
        contactName,
        industryCategoryId: industryId,
        website,
        address,
        status: enabledFlag ? 1 : 0,
      })
      appMessage.success('客户企业资料与账号状态已更新')
      hydrateFromUser(updated)
      onUpdated(updated)
    } catch (err) {
      notifyAdminError(err, '保存客户基础资料失败')
    } finally {
      setSaving(false)
    }
  }

  const handleRenew = async () => {
    if (!user.membership) return
    setSaving(true)
    try {
      const updated = await usersAdminService.renewMembership(user.id, {
        updatedAt: localUpdatedAt,
        planId: renewPlanId,
        reason: renewReason,
      })
      appMessage.success('套餐续费成功，随套餐赠送算力已自动入账')
      hydrateFromUser(updated)
      await loadAuxData(user.id)
      onUpdated(updated)
    } catch (err) {
      notifyAdminError(err, '会员续费执行失败')
    } finally {
      setSaving(false)
    }
  }

  const handleSaveOverrides = async () => {
    const m = user.membership
    if (!m) return
    const patches: Array<Omit<AdjustMembershipDto, 'updatedAt' | 'reason'>> = []

    if (ovWebsiteLimit !== m.websiteLimit) {
      patches.push({ field: 'websiteLimit', websiteLimit: ovWebsiteLimit })
    }
    const targetDaily = ovDailyUnlimited ? null : ovDailyQuota
    if (targetDaily !== m.dailyPublishQuota) {
      patches.push({
        field: 'dailyPublishQuota',
        dailyPublishQuota: targetDaily,
      })
    }
    if (ovExpiresAt && ovExpiresAt !== m.expiresAt) {
      patches.push({ field: 'expiresAt', expiresAt: ovExpiresAt })
    }
    const nextWeb = fromTriStr(ovWebPub)
    if (nextWeb !== m.allowWebPublishOverride) {
      patches.push({ field: 'allowWebPublish', allowWebPublish: nextWeb })
    }
    const nextDesk = fromTriStr(ovDeskPub)
    if (nextDesk !== m.allowDesktopPublishOverride) {
      patches.push({
        field: 'allowDesktopPublish',
        allowDesktopPublish: nextDesk,
      })
    }
    const nextModel = fromTriStr(ovCustomModel)
    if (nextModel !== m.allowCustomModelOverride) {
      patches.push({ field: 'allowCustomModel', allowCustomModel: nextModel })
    }
    const nextStorage = fromTriStr(ovCustomStorage)
    if (nextStorage !== m.allowCustomStorageOverride) {
      patches.push({
        field: 'allowCustomStorage',
        allowCustomStorage: nextStorage,
      })
    }
    const nextStorageQuota = ovStorageInherit ? null : ovStorageMb
    if (nextStorageQuota !== m.storageQuotaMbOverride) {
      patches.push({
        field: 'storageQuotaMb',
        storageQuotaMb: nextStorageQuota,
      })
    }

    if (patches.length === 0) {
      appMessage.info('当前未检测到任何权益字段变更')
      return
    }
    if (!adjustReason.trim()) {
      appMessage.warning('请填写个体权益微调审计原因')
      return
    }

    setSaving(true)
    try {
      const updated = await usersAdminService.adjustMembershipBatch(
        user.id,
        localUpdatedAt,
        adjustReason.trim(),
        patches
      )
      appMessage.success(
        `已链式串行提交 ${patches.length} 项单字段乐观锁微调，最新权益即时生效`
      )
      hydrateFromUser(updated)
      await loadAuxData(user.id)
      onUpdated(updated)
    } catch (err) {
      notifyAdminError(err, '个体权益微调提交失败')
    } finally {
      setSaving(false)
    }
  }

  const handleSavePlatforms = async () => {
    setSaving(true)
    try {
      const res = await usersAdminService.updatePlatformLimits(
        user.id,
        limitDrafts
      )
      setPlatformDetail(res)
      appMessage.success('客户自媒体平台绑定上限已保存')
      onUpdated()
    } catch (err) {
      notifyAdminError(err, '保存平台配额失败')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent size='lg'>
        <SheetHeader>
          <SheetTitle className='flex items-center gap-2'>
            <span>客户全景治理 · @{user.username}</span>
            <StatusBadge
              tone={user.status === 'enabled' ? 'success' : 'danger'}
              label={user.status === 'enabled' ? '正常启用' : '停用冻结'}
            />
          </SheetTitle>
          <SheetDescription>
            {user.companyName || '未登记企业全称'} · ID #{user.id} · 可用算力{' '}
            {user.credits.balance.toLocaleString()} 点
          </SheetDescription>
        </SheetHeader>

        <Tabs
          value={tab}
          onValueChange={setTab}
          className='flex min-h-0 flex-1 flex-col gap-0'
        >
          <div className='border-b border-[var(--row-border)] px-5 pt-1'>
            <TabsList variant='underline' className='border-b-0'>
              <TabsTrigger value='profile'>基础企业资料</TabsTrigger>
              <TabsTrigger value='renew'>套餐续费与升级</TabsTrigger>
              <TabsTrigger value='overrides'>个体权益三态微调</TabsTrigger>
              <TabsTrigger value='platforms'>14 平台账号上限</TabsTrigger>
              <TabsTrigger value='logs'>会员审计流水</TabsTrigger>
            </TabsList>
          </div>

          {/* Tab 1: 基础企业资料 */}
          <TabsContent
            value='profile'
            className='flex-1 space-y-4 overflow-y-auto p-5'
          >
            <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2'>
              <div className='space-y-1.5'>
                <Label>企业工商全称</Label>
                <Input
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder='企业全称（关联实名认证主体一致性比对）'
                />
              </div>
              <div className='space-y-1.5'>
                <Label>品牌简称（用于 {`{客户简称}`} 插槽）</Label>
                <Input
                  value={companyShortName}
                  onChange={(e) => setCompanyShortName(e.target.value)}
                  placeholder='例如：恒泰数控'
                />
              </div>
              <div className='space-y-1.5'>
                <Label>联系人姓名</Label>
                <Input
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                />
              </div>
              <div className='space-y-1.5'>
                <Label>联系手机号</Label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className='font-mono'
                />
              </div>
              <div className='space-y-1.5'>
                <Label>所属文章指令行业分类</Label>
                <Select value={industryId} onValueChange={setIndustryId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className='space-y-1.5'>
                <Label>企业主站网址</Label>
                <Input
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder='https://'
                  className='font-mono'
                />
              </div>
              <div className='space-y-1.5 sm:col-span-2'>
                <Label>
                  企业经营地址（受保护占位符 <code className='font-mono'>{`{地址}`}</code> 数据源）
                </Label>
                <Input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder='省市区详细制造基地或办公地址'
                />
              </div>
            </div>

            <div className='flex items-center justify-between rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] px-3.5 py-2.5'>
              <div>
                <div className='text-[13px] font-medium text-foreground'>
                  允许该客户登录客户端并执行发稿队列
                </div>
                <div className='text-xs text-[var(--foreground-tertiary)]'>
                  停用后立即阻断客户端访问并禁止签发代登票据（保留历史算力账本）
                </div>
              </div>
              <Switch
                checked={enabledFlag}
                onCheckedChange={setEnabledFlag}
                disabled={!canUpdateUser}
              />
            </div>

            {canUpdateUser && (
              <div className='flex justify-end'>
                <Button
                  size='sm'
                  loading={saving}
                  onClick={() => void handleSaveProfile()}
                >
                  <Save className='size-3.5' />
                  保存企业资料与状态
                </Button>
              </div>
            )}
          </TabsContent>

          {/* Tab 2: 套餐续费 */}
          <TabsContent
            value='renew'
            className='flex-1 space-y-4 overflow-y-auto p-5'
          >
            <div className='grid grid-cols-2 gap-3 rounded-[10px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-3.5 text-xs sm:grid-cols-4'>
              <div>
                <div className='text-[var(--foreground-tertiary)]'>当前套餐</div>
                <div className='mt-0.5 font-medium text-foreground'>
                  {user.membership?.planName || '-'}
                </div>
              </div>
              <div>
                <div className='text-[var(--foreground-tertiary)]'>当前到期日</div>
                <div className='mt-0.5 font-mono text-foreground tabular-nums'>
                  {user.membership?.expiresAt.slice(0, 10) || '-'}
                </div>
              </div>
              <div>
                <div className='text-[var(--foreground-tertiary)]'>授权菜单数</div>
                <div className='mt-0.5 font-mono text-foreground tabular-nums'>
                  {user.membership?.clientMenuCount}/
                  {user.membership?.clientMenuTotal} 页
                </div>
              </div>
              <div>
                <div className='text-[var(--foreground-tertiary)]'>乐观锁时间戳</div>
                <div className='mt-0.5 truncate font-mono text-[var(--foreground-secondary)] tabular-nums'>
                  {localUpdatedAt.slice(0, 19)}
                </div>
              </div>
            </div>

            <div className='space-y-1.5'>
              <Label>选择续费或升级目标套餐</Label>
              <Select
                value={String(renewPlanId)}
                onValueChange={(v) => setRenewPlanId(Number(v))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {plans
                    .filter((p) => p.enabled)
                    .map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>
                        {p.name}（¥{(p.priceInCents / 100).toFixed(0)} /{' '}
                        {p.durationValue}
                        {p.durationUnit === 'month' ? '个月' : '天'} · 赠{' '}
                        {p.includedCredits.toLocaleString()} 算力）
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className='space-y-1.5'>
              <Label>续费合同号 / 对公收款审计说明（必填）</Label>
              <Textarea
                rows={2}
                value={renewReason}
                onChange={(e) => setRenewReason(e.target.value)}
                placeholder='例如：年度续签合同 GF-2027-0102 到账，顺延有效期并配赠套餐算力'
              />
            </div>

            {canUpdateMembership && (
              <div className='flex justify-end'>
                <Button
                  size='sm'
                  loading={saving}
                  onClick={() => void handleRenew()}
                >
                  执行套餐续费并入账算力
                </Button>
              </div>
            )}
          </TabsContent>

          {/* Tab 3: 个体独立权益三态覆盖（修正 6 & 8：ToggleGroup 三态 + 单字段链式 PATCH 乐观锁） */}
          <TabsContent
            value='overrides'
            className='flex-1 space-y-4 overflow-y-auto p-5'
          >
            <Alert variant='info' className='py-2.5'>
              <StatusIcon tone='primary' size={16} />
              <div className='min-w-0 flex-1'>
                <AlertTitle className='flex flex-wrap items-center justify-between gap-2'>
                  <span>
                    PATCH /api/system/users/{user.id}/membership 单字段乐观锁契约
                  </span>
                  <button
                    type='button'
                    onClick={() => {
                      setLocalUpdatedAt('2025-01-01T00:00:00.000Z')
                      appMessage.warning(
                        '已注入过期 updatedAt 版本戳，点击下方提交可实测 409 REVISION_CONFLICT 乐观锁拦截'
                      )
                    }}
                    className='inline-flex items-center gap-1 text-xs text-primary hover:underline'
                  >
                    <AlertTriangle className='size-3' />
                    模拟并发 409 冲突
                  </button>
                </AlertTitle>
                <AlertDescription className='text-xs'>
                  设为「跟随套餐 (null)」时将自动继承所属套餐基线配置；多字段修改将按序链式传递最新{' '}
                  <code className='font-mono'>updatedAt</code> 串行落库。
                </AlertDescription>
              </div>
            </Alert>

            {/* 4 项布尔三态胶囊切换器 */}
            <div className='space-y-2.5 rounded-[10px] border border-[var(--surface-border)] p-3.5'>
              {[
                {
                  label: '允许网页端云端直推 (allowWebPublish)',
                  base: currentPlan?.allowWebPublish ?? true,
                  val: ovWebPub,
                  setVal: setOvWebPub,
                },
                {
                  label: '允许桌面客户端发布 (allowDesktopPublish)',
                  base: currentPlan?.allowDesktopPublish ?? false,
                  val: ovDeskPub,
                  setVal: setOvDeskPub,
                },
                {
                  label: '允许接入自有大模型 Key (allowCustomModel)',
                  base: currentPlan?.allowCustomModel ?? false,
                  val: ovCustomModel,
                  setVal: setOvCustomModel,
                },
                {
                  label: '允许接入私有 OSS 存储 (allowCustomStorage)',
                  base: currentPlan?.allowCustomStorage ?? false,
                  val: ovCustomStorage,
                  setVal: setOvCustomStorage,
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className='flex flex-wrap items-center justify-between gap-2 border-b border-[var(--row-border)] pb-2.5 last:border-b-0 last:pb-0'
                >
                  <div>
                    <div className='text-[13px] font-medium text-foreground'>
                      {row.label}
                    </div>
                    <div className='text-xs text-[var(--foreground-tertiary)]'>
                      当前套餐默认：{row.base ? '开启' : '关闭'}
                    </div>
                  </div>
                  <ToggleGroup
                    type='single'
                    size='xs'
                    value={row.val}
                    onValueChange={(v) => {
                      if (v) row.setVal(v as TriStateStr)
                    }}
                  >
                    <ToggleGroupItem value='inherit'>
                      跟随套餐 (null)
                    </ToggleGroupItem>
                    <ToggleGroupItem value='true'>强制开启</ToggleGroupItem>
                    <ToggleGroupItem value='false'>强制关闭</ToggleGroupItem>
                  </ToggleGroup>
                </div>
              ))}
            </div>

            {/* 配额数值覆盖 */}
            <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2'>
              <div className='space-y-1.5'>
                <Label>可绑定企业网站上限 (websiteLimit)</Label>
                <div>
                  <NumberStepper
                    value={ovWebsiteLimit}
                    onChange={setOvWebsiteLimit}
                    min={0}
                    max={500}
                  />
                </div>
              </div>

              <div className='space-y-1.5'>
                <div className='flex items-center justify-between'>
                  <Label>每日发布文章配额</Label>
                  <label className='flex items-center gap-1.5 text-xs text-[var(--foreground-secondary)]'>
                    <Switch
                      checked={ovDailyUnlimited}
                      onCheckedChange={setOvDailyUnlimited}
                    />
                    <span>不限额度 (null)</span>
                  </label>
                </div>
                <div>
                  <NumberStepper
                    value={ovDailyQuota}
                    onChange={setOvDailyQuota}
                    min={0}
                    max={5000}
                    step={10}
                    disabled={ovDailyUnlimited}
                  />
                </div>
              </div>

              <div className='space-y-1.5'>
                <div className='flex items-center justify-between'>
                  <Label>平台存储空间上限 (MB)</Label>
                  <label className='flex items-center gap-1.5 text-xs text-[var(--foreground-secondary)]'>
                    <Switch
                      checked={ovStorageInherit}
                      onCheckedChange={setOvStorageInherit}
                    />
                    <span>跟随套餐 (null)</span>
                  </label>
                </div>
                <div>
                  <NumberStepper
                    value={ovStorageMb}
                    onChange={setOvStorageMb}
                    min={128}
                    max={512000}
                    step={1024}
                    disabled={ovStorageInherit}
                    inputWidthClassName='w-24'
                  />
                </div>
              </div>

              <div className='space-y-1.5'>
                <Label>会员到期时间微调 (expiresAt)</Label>
                <Input
                  value={ovExpiresAt}
                  onChange={(e) => setOvExpiresAt(e.target.value)}
                  className='font-mono'
                />
              </div>
            </div>

            <div className='space-y-1.5'>
              <Label>独立权益微调原因（必填审计字段）</Label>
              <Input
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                placeholder='例如：大客户售前 POC 联调特批开放自有模型 Key 30 天'
              />
            </div>

            {canUpdateMembership && (
              <div className='flex items-center justify-between gap-2'>
                <Button
                  type='button'
                  variant='ghost'
                  size='xs'
                  onClick={() => hydrateFromUser(user)}
                >
                  <RefreshCw className='size-3.5' />
                  同步最新乐观锁快照
                </Button>
                <Button
                  size='sm'
                  loading={saving}
                  onClick={() => void handleSaveOverrides()}
                >
                  <Save className='size-3.5' />
                  链式提交权益微调
                </Button>
              </div>
            )}
          </TabsContent>

          {/* Tab 4: 14 平台账号配额 */}
          <TabsContent
            value='platforms'
            className='flex-1 space-y-3 overflow-y-auto p-5'
          >
            <div className='text-xs text-[var(--foreground-tertiary)]'>
              已正式适配 6 大自媒体平台可单独调整该客户允许绑定的最大账号数；其余 8 个规划中平台受{' '}
              <code className='font-mono'>supported=false</code> 契约锁定。
            </div>
            <div className='grid grid-cols-1 gap-2.5 sm:grid-cols-2'>
              {MEDIA_PLATFORM_VISUALS.map((pf) => {
                const bound = platformDetail?.boundCounts[pf.key] ?? 0
                const val = limitDrafts[pf.key] ?? pf.defaultBindLimit
                return (
                  <div
                    key={pf.key}
                    className='flex items-center justify-between gap-2 rounded-[8px] border border-[var(--surface-border)] bg-[var(--surface)] px-3 py-2.5'
                  >
                    <div className='flex min-w-0 items-center gap-2.5'>
                      <img
                        src={pf.icon}
                        alt={pf.name}
                        className='size-6 shrink-0 rounded-[4px] object-contain'
                      />
                      <div className='min-w-0'>
                        <div className='truncate text-[13px] font-medium text-foreground'>
                          {pf.name}
                        </div>
                        <div className='font-mono text-[11px] text-[var(--foreground-muted)] tabular-nums'>
                          已绑 {bound} 个
                        </div>
                      </div>
                    </div>

                    {pf.supported ? (
                      <NumberStepper
                        size='xs'
                        value={val}
                        onChange={(next) =>
                          setLimitDrafts((prev) => ({ ...prev, [pf.key]: next }))
                        }
                        min={0}
                        max={200}
                        disabled={!canUpdateMembership}
                        inputWidthClassName='w-11'
                      />
                    ) : (
                      <Badge variant='neutral'>
                        <Lock className='size-3' />
                        即将支持
                      </Badge>
                    )}
                  </div>
                )
              })}
            </div>

            {canUpdateMembership && (
              <div className='flex justify-end pt-2'>
                <Button
                  size='sm'
                  loading={saving}
                  onClick={() => void handleSavePlatforms()}
                >
                  <Save className='size-3.5' />
                  保存平台绑定配额
                </Button>
              </div>
            )}
          </TabsContent>

          {/* Tab 5: 会员审计流水 */}
          <TabsContent
            value='logs'
            className='flex-1 overflow-y-auto p-5'
          >
            <div className='overflow-hidden rounded-[8px] border border-[var(--surface-border)]'>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>时间 / 操作人</TableHead>
                    <TableHead>类型</TableHead>
                    <TableHead>变更前后 5 维快照摘要</TableHead>
                    <TableHead>审计原因</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {memLogs.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={4}
                        className='py-8 text-center text-xs text-[var(--foreground-tertiary)]'
                      >
                        暂无会员变更流水
                      </TableCell>
                    </TableRow>
                  ) : (
                    memLogs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell>
                          <div className='font-mono text-xs tabular-nums'>
                            {log.createdAt}
                          </div>
                          <div className='font-mono text-[11px] text-[var(--foreground-muted)]'>
                            @{log.operatorName}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant='primary'>{log.changeType}</Badge>
                        </TableCell>
                        <TableCell className='font-mono text-xs tabular-nums'>
                          <div>
                            套餐：{log.beforeSnapshot?.planName || '无'} →{' '}
                            {log.afterSnapshot.planName}
                          </div>
                          <div className='text-[var(--foreground-tertiary)]'>
                            到期：{log.afterSnapshot.expiresAt.slice(0, 10)} · 站限{' '}
                            {log.afterSnapshot.websiteLimit} · 日额{' '}
                            {log.afterSnapshot.dailyPublishQuota ?? '不限'}
                          </div>
                        </TableCell>
                        <TableCell className='max-w-[200px] text-xs text-[var(--foreground-secondary)]'>
                          {log.reason}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </Tabs>

        <SheetFooter>
          <Button
            type='button'
            variant='outline'
            size='sm'
            onClick={() => onOpenChange(false)}
          >
            关闭抽屉
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
