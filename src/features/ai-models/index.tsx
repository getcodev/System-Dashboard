import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  Activity,
  Calculator,
  Edit3,
  Plus,
  RotateCcw,
  Trash2,
  Zap,
} from 'lucide-react'
import {
  PLATFORM_MODEL_PRESETS,
  type PlatformBillingSettingItem,
  type PlatformCredentialItem,
  type PlatformModelCallLogItem,
  type PlatformModelChannelItem,
  type PlatformModelPoolItem,
  type PlatformProviderItem,
  type PlatformWorkDetailResp,
} from '@/contracts/admin-dto'
import { appMessage } from '@/lib/feedback'
import {
  aiModelsAdminService,
  notifyAdminError,
  useHasAdminPerm,
} from '@/services/admin'
import { NumberStepper } from '@/components/biz'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { PasswordInput } from '@/components/password-input'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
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
import { Popconfirm } from '@/components/ui/popconfirm'
import { Progress } from '@/components/ui/progress'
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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

export function AiModelsGovernanceHub() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/ai-models/' })
  const canManage = useHasAdminPerm('system:platform-model:manage')

  const activeTab = search.tab || 'channels'

  const [billing, setBilling] = useState<PlatformBillingSettingItem | null>(
    null
  )
  const [channels, setChannels] = useState<PlatformModelChannelItem[]>([])
  const [pools, setPools] = useState<PlatformModelPoolItem[]>([])
  const [credentials, setCredentials] = useState<PlatformCredentialItem[]>([])
  const [providers, setProviders] = useState<PlatformProviderItem[]>([])
  const [logs, setLogs] = useState<PlatformModelCallLogItem[]>([])

  // 15 项纵向体检抽屉
  const [workDetail, setWorkDetail] = useState<PlatformWorkDetailResp | null>(
    null
  )

  // 计费系数编辑弹窗
  const [billingOpen, setBillingOpen] = useState(false)
  const [blCreditsPerRmb, setBlCreditsPerRmb] = useState(100)
  const [blMultiplier, setBlMultiplier] = useState(2.5)
  const [blPreFreeze, setBlPreFreeze] = useState(20)
  const [blMinCredits, setBlMinCredits] = useState(5)
  const [blMaxSwitches, setBlMaxSwitches] = useState(3)

  // 通道编辑抽屉
  const [chOpen, setChOpen] = useState(false)
  const [editingCh, setEditingCh] = useState<PlatformModelChannelItem | null>(
    null
  )
  const [chName, setChName] = useState('')
  const [chProvider, setChProvider] = useState('deepseek')
  const [chModelCode, setChModelCode] = useState('deepseek-chat')
  const [chCredId, setChCredId] = useState<string>('inline')
  const [chApiKey, setChApiKey] = useState('')
  const [chInputPrice, setChInputPrice] = useState<string>('2.0')
  const [chOutputPrice, setChOutputPrice] = useState<string>('8.0')
  const [chWeight, setChWeight] = useState(100)
  const [chPriority, setChPriority] = useState(1)
  const [chConcurrency, setChConcurrency] = useState(40)
  const [chArticleEnabled, setChArticleEnabled] = useState(true)
  const [chAgentEnabled, setChAgentEnabled] = useState(false)
  const [chEnabled, setChEnabled] = useState(true)

  // 调度池编辑弹窗
  const [poolOpen, setPoolOpen] = useState(false)
  const [editingPool, setEditingPool] = useState<PlatformModelPoolItem | null>(
    null
  )
  const [plCode, setPlCode] = useState('')
  const [plName, setPlName] = useState('')
  const [plSwitches, setPlSwitches] = useState(3)
  const [plChannelIds, setPlChannelIds] = useState<string[]>([])

  // 共享凭据编辑弹窗
  const [credOpen, setCredOpen] = useState(false)
  const [editingCred, setEditingCred] =
    useState<PlatformCredentialItem | null>(null)
  const [crName, setCrName] = useState('')
  const [crProvider, setCrProvider] = useState('deepseek')
  const [crApiKey, setCrApiKey] = useState('')
  const [crDailyQuota, setCrDailyQuota] = useState(50000)

  // 供应商编辑弹窗
  const [prvOpen, setPrvOpen] = useState(false)
  const [editingPrv, setEditingPrv] = useState<PlatformProviderItem | null>(
    null
  )
  const [pvCode, setPvCode] = useState('')
  const [pvName, setPvName] = useState('')
  const [pvEndpoint, setPvEndpoint] = useState('')

  const loadAll = useCallback(async () => {
    try {
      const [bl, chs, pls, crs, pvs, lgs] = await Promise.all([
        aiModelsAdminService.getBilling(),
        aiModelsAdminService.listChannels(),
        aiModelsAdminService.listPools(),
        aiModelsAdminService.listCredentials(),
        aiModelsAdminService.listProviders(),
        aiModelsAdminService.listCallLogs({ page: 1, pageSize: 50 }),
      ])
      setBilling(bl)
      setChannels(chs)
      setPools(pls)
      setCredentials(crs)
      setProviders(pvs)
      setLogs(lgs.list)
    } catch (err) {
      notifyAdminError(err, '加载大模型六层治理数据失败')
    }
  }, [])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  const openChannelDrawer = (ch?: PlatformModelChannelItem) => {
    if (ch) {
      setEditingCh(ch)
      setChName(ch.name)
      setChProvider(ch.provider)
      setChModelCode(ch.modelCode)
      setChCredId(ch.credentialId || 'inline')
      setChApiKey('')
      setChInputPrice(String(ch.inputPrice))
      setChOutputPrice(String(ch.outputPrice))
      setChWeight(ch.weight)
      setChPriority(ch.priority)
      setChConcurrency(ch.concurrencyLimit)
      setChArticleEnabled(ch.articleEnabled)
      setChAgentEnabled(ch.agentEnabled)
      setChEnabled(ch.enabled)
    } else {
      setEditingCh(null)
      setChName('')
      setChProvider('deepseek')
      setChModelCode('deepseek-chat')
      setChCredId(credentials[0]?.id || 'inline')
      setChApiKey('')
      setChInputPrice('2.0')
      setChOutputPrice('8.0')
      setChWeight(80)
      setChPriority(1)
      setChConcurrency(40)
      setChArticleEnabled(true)
      setChAgentEnabled(false)
      setChEnabled(true)
    }
    setChOpen(true)
  }

  const handleSaveChannel = async () => {
    try {
      await aiModelsAdminService.saveChannel(
        {
          name: chName,
          provider: chProvider,
          modelCode: chModelCode,
          credentialId: chCredId === 'inline' ? null : chCredId,
          apiKey: chApiKey || undefined,
          inputPrice: Number(chInputPrice) || 0,
          outputPrice: Number(chOutputPrice) || 0,
          weight: chWeight,
          priority: chPriority,
          concurrencyLimit: chConcurrency,
          articleEnabled: chArticleEnabled,
          agentEnabled: chAgentEnabled,
          enabled: chEnabled,
        },
        editingCh?.id
      )
      appMessage.success('模型通道已保存并双向同步至核心业务调度池')
      setChOpen(false)
      await loadAll()
    } catch (err) {
      notifyAdminError(err, '保存模型通道被计费防白嫖规则拦截')
    }
  }

  const coolingCount =
    channels.filter((c) => Boolean(c.cooldownUntil)).length +
    credentials.filter((c) => Boolean(c.cooldownUntil)).length

  return (
    <>
      <TopBar
        section='商业化与 AI 底座'
        title='大模型调度池'
        onRefresh={() => void loadAll()}
      />

      <Main>
        {/* 第 1 层：全局算力计费汇率与 24h 熔断冷却状态顶条 */}
        {billing && (
          <div className='flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--surface-border)] bg-[var(--surface)] px-4 py-2.5 text-xs shadow-[var(--shadow-card)]'>
            <div className='flex flex-wrap items-center gap-3 font-mono tabular-nums'>
              <span className='inline-flex items-center gap-1.5 font-sans font-medium text-[var(--foreground-strong)]'>
                <Calculator className='size-4 text-primary' />
                第六层全局计费汇率：
              </span>
              <span>1 元 = {billing.creditsPerRmb} 算力</span>
              <span>·</span>
              <span>倍率 {billing.multiplier}x</span>
              <span>·</span>
              <span>预冻结 {billing.preFreezeCredits} 点</span>
              <span>·</span>
              <span>单篇保底 {billing.minCreditsPerArticle} 点</span>
              <span>·</span>
              <span>最大切路重试 {billing.maxChannelSwitches} 次</span>
            </div>

            <div className='flex items-center gap-2'>
              {coolingCount > 0 && (
                <Badge variant='danger'>冷却隔离中 {coolingCount} 项</Badge>
              )}
              {canManage && (
                <Button
                  variant='outline'
                  size='xs'
                  onClick={() => {
                    setBlCreditsPerRmb(billing.creditsPerRmb)
                    setBlMultiplier(billing.multiplier)
                    setBlPreFreeze(billing.preFreezeCredits)
                    setBlMinCredits(billing.minCreditsPerArticle)
                    setBlMaxSwitches(billing.maxChannelSwitches)
                    setBillingOpen(true)
                  }}
                >
                  调整汇率系数 (rev.{billing.revision})
                </Button>
              )}
            </div>
          </div>
        )}

        {/* 修正 4 硬约束：列表型多 Tab 页将 5-Tab TabsList 内聚融合于首张控制白卡顶栏 */}
        <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] shadow-[var(--shadow-card)]'>
          <div className='border-b border-[var(--row-border)] px-4 pt-1'>
            <Tabs
              value={activeTab}
              onValueChange={(v) =>
                void navigate({
                  to: '/ai-models',
                  search: {
                    tab: v as
                      | 'channels'
                      | 'pools'
                      | 'credentials'
                      | 'providers'
                      | 'logs',
                  },
                  replace: true,
                })
              }
            >
              <TabsList variant='underline' className='border-b-0'>
                <TabsTrigger value='channels'>
                  1. 模型通道 ({channels.length})
                </TabsTrigger>
                <TabsTrigger value='pools'>
                  2. 业务调度池 ({pools.length})
                </TabsTrigger>
                <TabsTrigger value='credentials'>
                  3. 共享上游凭据 ({credentials.length})
                </TabsTrigger>
                <TabsTrigger value='providers'>
                  4. 供应商字典 ({providers.length})
                </TabsTrigger>
                <TabsTrigger value='logs'>
                  5. 实时调用审计 ({logs.length})
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <div className='flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs text-[var(--foreground-tertiary)]'>
            <span>
              {activeTab === 'channels' &&
                '通道启用且挂载文章池/智能体池时强制校验单价 > 0；开关双入池自动双向同步 article_generation 与 ai_agent 核心池。'}
              {activeTab === 'pools' &&
                '核心池 article_generation 与 ai_agent 受契约保护不可删除；自定义扩展池支持按客户或插件定向绑定。'}
              {activeTab === 'credentials' &&
                '多条通道可复用同一企业共享账号统一管控并发、RPM/TPM 窗口与每日总额度。'}
              {activeTab === 'providers' &&
                '系统内置 4 大主流厂商 + 自定义 OpenAI 兼容协议供应商字典。'}
              {activeTab === 'logs' &&
                '实时记录平台托管池与客户自有 API Key 直连的每次推理耗时、Token 与异常错误码。'}
            </span>

            {canManage && activeTab === 'channels' && (
              <Button size='sm' onClick={() => openChannelDrawer()}>
                <Plus className='size-3.5' />
                新建模型通道
              </Button>
            )}
            {canManage && activeTab === 'pools' && (
              <Button
                size='sm'
                onClick={() => {
                  setEditingPool(null)
                  setPlCode('')
                  setPlName('')
                  setPlSwitches(2)
                  setPlChannelIds([])
                  setPoolOpen(true)
                }}
              >
                <Plus className='size-3.5' />
                新建自定义调度池
              </Button>
            )}
            {canManage && activeTab === 'credentials' && (
              <Button
                size='sm'
                onClick={() => {
                  setEditingCred(null)
                  setCrName('')
                  setCrProvider('deepseek')
                  setCrApiKey('')
                  setCrDailyQuota(50000)
                  setCredOpen(true)
                }}
              >
                <Plus className='size-3.5' />
                录入共享账号凭据
              </Button>
            )}
            {canManage && activeTab === 'providers' && (
              <Button
                size='sm'
                onClick={() => {
                  setEditingPrv(null)
                  setPvCode('')
                  setPvName('')
                  setPvEndpoint('')
                  setPrvOpen(true)
                }}
              >
                <Plus className='size-3.5' />
                新增兼容供应商
              </Button>
            )}
          </div>
        </div>

        {/* 下卡：5-Tab 对应数据工作台 */}
        <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] shadow-[var(--shadow-card)]'>
          {activeTab === 'channels' && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>通道名称与模型编码</TableHead>
                  <TableHead>凭据模式</TableHead>
                  <TableHead className='text-end'>单价 (¥/百万Tok)</TableHead>
                  <TableHead className='text-end'>并发 / 权重</TableHead>
                  <TableHead className='ps-6'>双核心池同步</TableHead>
                  <TableHead>健康与启用</TableHead>
                  <TableHead className='text-end'>诊断与操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {channels.map((ch) => (
                  <TableRow key={ch.id}>
                    <TableCell>
                      <div className='text-[13px] font-medium text-foreground'>
                        {ch.name}
                      </div>
                      <div className='font-mono text-xs text-[var(--foreground-muted)]'>
                        {ch.providerLabel} · {ch.modelCode}
                      </div>
                    </TableCell>
                    <TableCell className='text-xs'>
                      <Badge
                        variant={
                          ch.credentialMode === 'shared' ? 'primary' : 'neutral'
                        }
                      >
                        {ch.credentialMode === 'shared'
                          ? '共享账号'
                          : '独立密钥'}
                      </Badge>
                      <div className='mt-0.5 truncate font-mono text-[11px] text-[var(--foreground-tertiary)]'>
                        {ch.credentialName}
                      </div>
                    </TableCell>
                    <TableCell className='text-end font-mono text-xs tabular-nums'>
                      <div
                        className={
                          ch.inputPrice <= 0 && ch.outputPrice <= 0
                            ? 'font-medium text-[var(--danger-fg)]'
                            : 'text-foreground'
                        }
                      >
                        入 ¥{ch.inputPrice} / 出 ¥{ch.outputPrice}
                      </div>
                    </TableCell>
                    <TableCell className='text-end font-mono text-xs tabular-nums'>
                      <div>
                        活跃 {ch.activeConcurrency}/{ch.concurrencyLimit}
                      </div>
                      <div className='text-[var(--foreground-muted)]'>
                        P{ch.priority} · 权重 {ch.weight}
                      </div>
                    </TableCell>
                    <TableCell className='ps-6'>
                      <div className='flex flex-wrap gap-1'>
                        {ch.articleEnabled && (
                          <Badge variant='primary'>文章池</Badge>
                        )}
                        {ch.agentEnabled && (
                          <Badge variant='info'>智能体池</Badge>
                        )}
                        {!ch.articleEnabled && !ch.agentEnabled && (
                          <span className='text-xs text-[var(--foreground-muted)]'>
                            未入核心池
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className='flex items-center gap-2'>
                        <Switch
                          checked={ch.enabled}
                          disabled={!canManage}
                          onCheckedChange={async (checked) => {
                            try {
                              await aiModelsAdminService.saveChannel(
                                {
                                  name: ch.name,
                                  provider: ch.provider,
                                  modelCode: ch.modelCode,
                                  enabled: checked,
                                },
                                ch.id
                              )
                              appMessage.success(
                                `通道「${ch.name}」已${checked ? '启用' : '停用'}`
                              )
                              await loadAll()
                            } catch (err) {
                              notifyAdminError(err, '启用通道被计费保护拦截')
                            }
                          }}
                        />
                        {ch.cooldownUntil ? (
                          <StatusBadge tone='danger' label='冷却隔离中' />
                        ) : (
                          <StatusBadge
                            tone={ch.enabled ? 'success' : 'neutral'}
                            label={ch.enabled ? '在线' : '停用'}
                          />
                        )}
                      </div>
                    </TableCell>
                    <TableCell className='text-end'>
                      <div className='flex items-center justify-end gap-1'>
                        <Button
                          variant='outline'
                          size='xs'
                          onClick={async () => {
                            const wd = await aiModelsAdminService.getWorkDetail(
                              ch.id
                            )
                            setWorkDetail(wd)
                          }}
                        >
                          <Activity className='size-3.5' />
                          15项体检
                        </Button>
                        <Button
                          variant='ghost'
                          size='xs'
                          onClick={async () => {
                            const r = await aiModelsAdminService.testChannel(
                              ch.id
                            )
                            appMessage.success(r.sampleReply)
                          }}
                        >
                          <Zap className='size-3.5' />
                          测活
                        </Button>
                        {ch.cooldownUntil && canManage && (
                          <Button
                            variant='ghost'
                            size='xs'
                            className='text-[var(--warning-fg)]'
                            onClick={async () => {
                              await aiModelsAdminService.clearChannelCooldown(
                                ch.id
                              )
                              appMessage.success('已手工解除通道冷却')
                              await loadAll()
                            }}
                          >
                            <RotateCcw className='size-3.5' />
                            解冷
                          </Button>
                        )}
                        <Button
                          variant='ghost'
                          size='icon-xs'
                          aria-label='编辑通道'
                          onClick={() => openChannelDrawer(ch)}
                        >
                          <Edit3 className='size-3.5' />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {activeTab === 'pools' && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>调度池名称与编码</TableHead>
                  <TableHead>性质</TableHead>
                  <TableHead>池内挂载通道成员</TableHead>
                  <TableHead className='text-end'>最大切路次数</TableHead>
                  <TableHead className='text-end'>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pools.map((pool) => (
                  <TableRow key={pool.id}>
                    <TableCell>
                      <div className='text-[13px] font-medium text-foreground'>
                        {pool.name}
                      </div>
                      <div className='font-mono text-xs text-[var(--foreground-muted)]'>
                        {pool.code}
                      </div>
                    </TableCell>
                    <TableCell>
                      {pool.isCore ? (
                        <Badge variant='warning'>系统核心池</Badge>
                      ) : (
                        <Badge variant='neutral'>自定义池</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className='flex flex-wrap gap-1'>
                        {pool.channels.map((m) => (
                          <Badge
                            key={m.channelId}
                            variant={m.enabled ? 'primary' : 'neutral'}
                          >
                            P{m.priority} · {m.channelName || m.channelId}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className='text-end font-mono tabular-nums'>
                      {pool.maxChannelSwitches} 次
                    </TableCell>
                    <TableCell className='text-end'>
                      <div className='flex items-center justify-end gap-1'>
                        <Button
                          variant='outline'
                          size='xs'
                          onClick={() => {
                            setEditingPool(pool)
                            setPlCode(pool.code)
                            setPlName(pool.name)
                            setPlSwitches(pool.maxChannelSwitches)
                            setPlChannelIds(
                              pool.channels.map((m) => m.channelId)
                            )
                            setPoolOpen(true)
                          }}
                        >
                          编排成员
                        </Button>
                        {canManage &&
                          (pool.isCore ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span tabIndex={0} className='inline-flex'>
                                  <Button
                                    variant='ghost'
                                    size='icon-xs'
                                    disabled
                                    aria-label='核心池禁删'
                                  >
                                    <Trash2 className='size-3.5' />
                                  </Button>
                                </span>
                              </TooltipTrigger>
                              <TooltipContent>
                                核心调度池受契约保护禁止删除
                              </TooltipContent>
                            </Tooltip>
                          ) : (
                            <Popconfirm
                              variant='destructive'
                              title={`删除调度池「${pool.name}」？`}
                              onConfirm={async () => {
                                await aiModelsAdminService.deletePool(pool.id)
                                appMessage.success('自定义调度池已删除')
                                await loadAll()
                              }}
                            >
                              <Button
                                variant='ghost'
                                size='icon-xs'
                                aria-label='删除调度池'
                                className='text-[var(--danger-fg)]'
                              >
                                <Trash2 className='size-3.5' />
                              </Button>
                            </Popconfirm>
                          ))}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {activeTab === 'credentials' && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>共享账号名称与脱敏密钥</TableHead>
                  <TableHead>供应商</TableHead>
                  <TableHead>今日预算消耗水位</TableHead>
                  <TableHead className='text-end'>并发 / RPM 上限</TableHead>
                  <TableHead className='text-end'>绑定通道数</TableHead>
                  <TableHead className='text-end'>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {credentials.map((cred) => {
                  const pct =
                    cred.dailyQuota > 0
                      ? Math.round((cred.usedToday / cred.dailyQuota) * 100)
                      : 0
                  return (
                    <TableRow key={cred.id}>
                      <TableCell>
                        <div className='text-[13px] font-medium text-foreground'>
                          {cred.name}
                        </div>
                        <div className='font-mono text-xs text-[var(--foreground-muted)]'>
                          {cred.apiKeyMasked}
                        </div>
                      </TableCell>
                      <TableCell className='text-xs'>
                        {cred.providerLabel}
                      </TableCell>
                      <TableCell className='min-w-[180px]'>
                        <div className='mb-1 flex justify-between font-mono text-xs tabular-nums'>
                          <span>
                            {cred.usedToday.toLocaleString()} /{' '}
                            {cred.dailyQuota.toLocaleString()}
                          </span>
                          <span>{pct}%</span>
                        </div>
                        <Progress
                          value={pct}
                          tone={pct >= 80 ? 'warning' : 'primary'}
                          className='h-1.5'
                        />
                      </TableCell>
                      <TableCell className='text-end font-mono text-xs tabular-nums'>
                        {cred.activeConcurrency}/{cred.concurrencyLimit} ·{' '}
                        {cred.rpmLimit} RPM
                      </TableCell>
                      <TableCell className='text-end font-mono tabular-nums'>
                        {cred.boundChannelCount} 条
                      </TableCell>
                      <TableCell className='text-end'>
                        <div className='flex items-center justify-end gap-1'>
                          <Button
                            variant='outline'
                            size='xs'
                            onClick={() => {
                              setEditingCred(cred)
                              setCrName(cred.name)
                              setCrProvider(cred.providerCode)
                              setCrApiKey('')
                              setCrDailyQuota(cred.dailyQuota)
                              setCredOpen(true)
                            }}
                          >
                            编辑
                          </Button>
                          {canManage &&
                            (cred.boundChannelCount > 0 ? (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span tabIndex={0} className='inline-flex'>
                                    <Button
                                      variant='ghost'
                                      size='icon-xs'
                                      disabled
                                      aria-label='绑定中凭据禁删'
                                    >
                                      <Trash2 className='size-3.5' />
                                    </Button>
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent>
                                  仍被 {cred.boundChannelCount} 条通道引用，禁止删除
                                </TooltipContent>
                              </Tooltip>
                            ) : (
                              <Popconfirm
                                variant='destructive'
                                title={`删除零绑定凭据「${cred.name}」？`}
                                onConfirm={async () => {
                                  await aiModelsAdminService.deleteCredential(
                                    cred.id
                                  )
                                  appMessage.success('共享凭据已删除')
                                  await loadAll()
                                }}
                              >
                                <Button
                                  variant='ghost'
                                  size='icon-xs'
                                  aria-label='删除凭据'
                                  className='text-[var(--danger-fg)]'
                                >
                                  <Trash2 className='size-3.5' />
                                </Button>
                              </Popconfirm>
                            ))}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}

          {activeTab === 'providers' && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>供应商名称与编码</TableHead>
                  <TableHead>默认 Base Endpoint</TableHead>
                  <TableHead>类型</TableHead>
                  <TableHead className='text-end'>通道数</TableHead>
                  <TableHead className='text-end'>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {providers.map((pv) => (
                  <TableRow key={pv.id}>
                    <TableCell>
                      <div className='text-[13px] font-medium text-foreground'>
                        {pv.name}
                      </div>
                      <div className='font-mono text-xs text-[var(--foreground-muted)]'>
                        {pv.code}
                      </div>
                    </TableCell>
                    <TableCell className='font-mono text-xs text-[var(--foreground-secondary)]'>
                      {pv.defaultEndpoint || '-'}
                    </TableCell>
                    <TableCell>
                      <Badge variant={pv.isBuiltin ? 'primary' : 'neutral'}>
                        {pv.isBuiltin ? '系统内置' : '自定义兼容'}
                      </Badge>
                    </TableCell>
                    <TableCell className='text-end font-mono tabular-nums'>
                      {pv.channelCount}
                    </TableCell>
                    <TableCell className='text-end'>
                      {!pv.isBuiltin && pv.channelCount === 0 && canManage ? (
                        <Popconfirm
                          variant='destructive'
                          title={`删除自定义供应商「${pv.name}」？`}
                          onConfirm={async () => {
                            await aiModelsAdminService.deleteProvider(pv.id)
                            appMessage.success('自定义供应商已删除')
                            await loadAll()
                          }}
                        >
                          <Button
                            variant='ghost'
                            size='xs'
                            className='text-[var(--danger-fg)]'
                          >
                            删除
                          </Button>
                        </Popconfirm>
                      ) : (
                        <span className='text-xs text-[var(--foreground-muted)]'>
                          受保护
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {activeTab === 'logs' && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>调用单号与时间</TableHead>
                  <TableHead>客户企业与业务场景</TableHead>
                  <TableHead>路由通道与模型</TableHead>
                  <TableHead className='text-end'>Tokens / 折算成本</TableHead>
                  <TableHead className='text-end'>耗时</TableHead>
                  <TableHead className='ps-5'>状态与错误</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((lg) => (
                  <TableRow key={lg.id}>
                    <TableCell className='font-mono text-xs tabular-nums'>
                      <div>{lg.callUid}</div>
                      <div className='text-[var(--foreground-muted)]'>
                        {lg.startedAt}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className='text-xs font-medium text-foreground'>
                        {lg.companyName}
                      </div>
                      <div className='text-xs text-[var(--foreground-tertiary)]'>
                        {lg.purpose} ({lg.providerScope})
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className='text-xs font-medium'>{lg.channelName}</div>
                      <div className='font-mono text-xs text-[var(--foreground-muted)]'>
                        {lg.modelCode}
                      </div>
                    </TableCell>
                    <TableCell className='text-end font-mono text-xs tabular-nums'>
                      <div>{lg.totalTokens.toLocaleString()} Tok</div>
                      <div className='text-primary'>
                        ¥{lg.estimatedCostRmb.toFixed(4)}
                      </div>
                    </TableCell>
                    <TableCell className='text-end font-mono text-xs tabular-nums'>
                      {(lg.durationMs / 1000).toFixed(2)}s
                    </TableCell>
                    <TableCell className='max-w-[220px] ps-5'>
                      <StatusBadge
                        tone={lg.status === 'succeeded' ? 'success' : 'danger'}
                        label={lg.status}
                      />
                      {lg.errorMessage && (
                        <div className='truncate font-mono text-[11px] text-[var(--danger-fg)]'>
                          {lg.errorMessage}
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </Main>

      {/* 720px 通道 15 项纵向实时体检抽屉 (GET /work-detail) */}
      <Sheet
        open={Boolean(workDetail)}
        onOpenChange={(op) => !op && setWorkDetail(null)}
      >
        <SheetContent size='lg'>
          <SheetHeader>
            <SheetTitle>
              通道 15 项纵向实时诊断 · {workDetail?.channel.name}
            </SheetTitle>
            <SheetDescription className='font-mono'>
              采样时刻：{workDetail?.sampledAt} · {workDetail?.channel.modelCode}
            </SheetDescription>
          </SheetHeader>
          {workDetail && (
            <div className='flex-1 space-y-4 overflow-y-auto p-5 text-xs'>
              <dl className='grid grid-cols-1 gap-2.5 rounded-[10px] border border-[var(--surface-border)] p-4 sm:grid-cols-2'>
                {[
                  [
                    '1. 通道并发水位',
                    `${workDetail.diagnostics.channelActive} / ${workDetail.diagnostics.channelConcurrencyLimit}`,
                  ],
                  [
                    '2. 活跃业务槽位分布',
                    `官网 ${workDetail.diagnostics.bizDistribution.website} · 自媒体 ${workDetail.diagnostics.bizDistribution.selfMedia} · 其他 ${workDetail.diagnostics.bizDistribution.other}`,
                  ],
                  ['3. 综合健康状态', workDetail.diagnostics.healthStatus],
                  ['4. 上游账号模式', workDetail.diagnostics.accountStatus],
                  ['5. 频控限流判定', workDetail.diagnostics.limitStatusText],
                  [
                    '6. 关联共享凭据',
                    workDetail.diagnostics.sharedCredential?.name || '独立密钥',
                  ],
                  [
                    '7. 同凭据绑定通道数',
                    `${workDetail.diagnostics.boundChannelCount} 条`,
                  ],
                  [
                    '8. 近 60s 请求窗口',
                    `${workDetail.diagnostics.last60sChannel.requests} / ${workDetail.diagnostics.last60sChannel.rpmLimit} RPM`,
                  ],
                  [
                    '9. 近 60s Token 窗口',
                    `${workDetail.diagnostics.last60sChannel.tokens.toLocaleString()} / ${workDetail.diagnostics.last60sChannel.tpmLimit.toLocaleString()} TPM`,
                  ],
                  [
                    '10. 近 24h 成功/失败',
                    `总 ${workDetail.diagnostics.last24h.total}（成 ${workDetail.diagnostics.last24h.succeeded} / 败 ${workDetail.diagnostics.last24h.failed}）`,
                  ],
                  [
                    '11. 最近成功响应',
                    workDetail.diagnostics.lastSuccessAt || '-',
                  ],
                  [
                    '12. 最近异常时刻',
                    workDetail.diagnostics.lastErrorAt || '无',
                  ],
                  [
                    '13. 通道冷却截止',
                    workDetail.diagnostics.channelCooldownUntil || '未冷却',
                  ],
                  [
                    '14. 挂载路由池',
                    workDetail.diagnostics.routePoolStatus,
                  ],
                  [
                    '15. 最近异常消息',
                    workDetail.diagnostics.lastErrorMessage,
                  ],
                ].map(([k, v]) => (
                  <div
                    key={k}
                    className='rounded-[6px] bg-[var(--surface-muted)] px-3 py-2'
                  >
                    <dt className='text-[var(--foreground-tertiary)]'>{k}</dt>
                    <dd className='mt-0.5 font-mono font-medium text-foreground tabular-nums'>
                      {v}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className='text-[11px] text-[var(--foreground-muted)]'>
                {workDetail.diagnostics.countingNote}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* 720px 新建 / 编辑通道抽屉 */}
      <Sheet open={chOpen} onOpenChange={setChOpen}>
        <SheetContent size='lg'>
          <SheetHeader>
            <SheetTitle>
              {editingCh ? `编辑模型通道 · ${editingCh.name}` : '新建模型推理通道'}
            </SheetTitle>
            <SheetDescription>
              支持一键套用官方模型预设，开启双入池开关将自动同步更新核心调度池成员。
            </SheetDescription>
          </SheetHeader>
          <div className='flex-1 space-y-4 overflow-y-auto p-5'>
            <div className='space-y-1.5'>
              <Label>一键填充推荐模型预设</Label>
              <Select
                onValueChange={(val) => {
                  const preset = PLATFORM_MODEL_PRESETS.find(
                    (p) => p.value === val
                  )
                  if (preset) {
                    setChProvider(preset.provider)
                    setChModelCode(preset.modelCode)
                    if (!chName) setChName(preset.modelName)
                    setChInputPrice(String(preset.inputPrice ?? 1))
                    setChOutputPrice(String(preset.outputPrice ?? 2))
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder='选择预设快速填入模型编码与官方参考单价...' />
                </SelectTrigger>
                <SelectContent>
                  {PLATFORM_MODEL_PRESETS.map((p) => (
                    <SelectItem key={p.value} value={p.value}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2'>
              <div className='space-y-1.5'>
                <Label>通道显示名称</Label>
                <Input
                  value={chName}
                  onChange={(e) => setChName(e.target.value)}
                />
              </div>
              <div className='space-y-1.5'>
                <Label>所属供应商</Label>
                <Select value={chProvider} onValueChange={setChProvider}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {providers.map((p) => (
                      <SelectItem key={p.code} value={p.code}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className='space-y-1.5'>
                <Label>上游模型编码 (modelCode)</Label>
                <Input
                  value={chModelCode}
                  onChange={(e) => setChModelCode(e.target.value)}
                  className='font-mono'
                />
              </div>
              <div className='space-y-1.5'>
                <Label>鉴权凭据来源</Label>
                <Select value={chCredId} onValueChange={setChCredId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='inline'>
                      通道独立 API Key（写后不回传）
                    </SelectItem>
                    {credentials.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        共享：{c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {chCredId === 'inline' && (
                <div className='space-y-1.5 sm:col-span-2'>
                  <Label>
                    独立 API Key（编辑态留空保持原密钥不变）
                  </Label>
                  <PasswordInput
                    value={chApiKey}
                    onChange={(e) => setChApiKey(e.target.value)}
                    placeholder={
                      editingCh
                        ? `当前已存：${editingCh.apiKeyMasked}（留空不修改）`
                        : 'sk-...'
                    }
                  />
                </div>
              )}

              <div className='space-y-1.5'>
                <Label>输入单价（元 / 百万 Tokens）</Label>
                <Input
                  value={chInputPrice}
                  onChange={(e) => setChInputPrice(e.target.value)}
                  className='font-mono'
                />
              </div>
              <div className='space-y-1.5'>
                <Label>输出单价（元 / 百万 Tokens）</Label>
                <Input
                  value={chOutputPrice}
                  onChange={(e) => setChOutputPrice(e.target.value)}
                  className='font-mono'
                />
              </div>
              <div className='space-y-1.5'>
                <Label>路由优先级（1 最高）</Label>
                <NumberStepper
                  size='sm'
                  value={chPriority}
                  onChange={setChPriority}
                  min={1}
                  max={10}
                />
              </div>
              <div className='space-y-1.5'>
                <Label>同优先级负载权重 & 并发上限</Label>
                <div className='flex gap-2'>
                  <NumberStepper
                    size='sm'
                    value={chWeight}
                    onChange={setChWeight}
                    min={1}
                    max={1000}
                    step={10}
                  />
                  <NumberStepper
                    size='sm'
                    value={chConcurrency}
                    onChange={setChConcurrency}
                    min={1}
                    max={500}
                  />
                </div>
              </div>
            </div>

            <div className='space-y-2 rounded-[10px] border border-[var(--surface-border)] bg-[var(--surface-muted)] p-3.5 text-xs'>
              <div className='flex items-center justify-between'>
                <span>同步加入「平台文章生成主力池 (article_generation)」</span>
                <Switch
                  checked={chArticleEnabled}
                  onCheckedChange={setChArticleEnabled}
                />
              </div>
              <div className='flex items-center justify-between'>
                <span>同步加入「AI 智能体与热点池 (ai_agent)」</span>
                <Switch
                  checked={chAgentEnabled}
                  onCheckedChange={setChAgentEnabled}
                />
              </div>
              <div className='flex items-center justify-between border-t border-[var(--row-border)] pt-2'>
                <span className='font-medium text-foreground'>
                  立即启用该通道参与线上路由
                </span>
                <Switch checked={chEnabled} onCheckedChange={setChEnabled} />
              </div>
            </div>
          </div>
          <SheetFooter>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setChOpen(false)}
            >
              取消
            </Button>
            <Button size='sm' onClick={() => void handleSaveChannel()}>
              保存通道配置
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* 计费汇率弹窗 */}
      <Dialog open={billingOpen} onOpenChange={setBillingOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>调整全局算力计费汇率与保底阈值</DialogTitle>
            <DialogDescription>
              PUT /api/system/platform-models/billing（乐观锁 revision=
              {billing?.revision}）
            </DialogDescription>
          </DialogHeader>
          <div className='grid grid-cols-2 gap-3.5'>
            <div className='space-y-1.5'>
              <Label>1 元人民币折算算力点</Label>
              <NumberStepper
                size='sm'
                value={blCreditsPerRmb}
                onChange={setBlCreditsPerRmb}
                min={1}
                max={10000}
                step={10}
              />
            </div>
            <div className='space-y-1.5'>
              <Label>平台商业计费倍率</Label>
              <NumberStepper
                size='sm'
                value={blMultiplier}
                onChange={setBlMultiplier}
                min={1}
                max={20}
                step={0.5}
              />
            </div>
            <div className='space-y-1.5'>
              <Label>单篇生成前预冻结算力</Label>
              <NumberStepper
                size='sm'
                value={blPreFreeze}
                onChange={setBlPreFreeze}
                min={1}
                max={500}
              />
            </div>
            <div className='space-y-1.5'>
              <Label>单篇结算最低保底算力</Label>
              <NumberStepper
                size='sm'
                value={blMinCredits}
                onChange={setBlMinCredits}
                min={1}
                max={200}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setBillingOpen(false)}
            >
              取消
            </Button>
            <Button
              size='sm'
              onClick={async () => {
                if (!billing) return
                try {
                  await aiModelsAdminService.updateBilling({
                    creditsPerRmb: blCreditsPerRmb,
                    multiplier: blMultiplier,
                    preFreezeCredits: blPreFreeze,
                    minCreditsPerArticle: blMinCredits,
                    maxChannelSwitches: blMaxSwitches,
                    revision: billing.revision,
                  })
                  appMessage.success('全局算力计费系数已更新')
                  setBillingOpen(false)
                  await loadAll()
                } catch (err) {
                  notifyAdminError(err, '更新计费汇率失败')
                }
              }}
            >
              保存汇率
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 调度池编排弹窗 */}
      <Dialog open={poolOpen} onOpenChange={setPoolOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>
              {editingPool ? `编排调度池 · ${editingPool.name}` : '新建自定义调度池'}
            </DialogTitle>
          </DialogHeader>
          <div className='space-y-3'>
            <div className='grid grid-cols-2 gap-3'>
              <div className='space-y-1.5'>
                <Label>调度池编码</Label>
                <Input
                  value={plCode}
                  disabled={Boolean(editingPool?.isCore)}
                  onChange={(e) => setPlCode(e.target.value)}
                  className='font-mono'
                />
              </div>
              <div className='space-y-1.5'>
                <Label>调度池名称</Label>
                <Input
                  value={plName}
                  onChange={(e) => setPlName(e.target.value)}
                />
              </div>
            </div>
            <div className='space-y-1.5'>
              <Label>勾选入池通道成员（自动双向同步通道入池标记）</Label>
              <div className='space-y-1.5 rounded-[8px] border border-[var(--surface-border)] p-2.5'>
                {channels.map((ch) => {
                  const hit = plChannelIds.includes(ch.id)
                  return (
                    <label
                      key={ch.id}
                      className='flex cursor-pointer items-center gap-2 text-xs'
                    >
                      <Checkbox
                        checked={hit}
                        onCheckedChange={(v) =>
                          setPlChannelIds((prev) =>
                            v
                              ? [...prev, ch.id]
                              : prev.filter((x) => x !== ch.id)
                          )
                        }
                      />
                      <span className='font-medium'>{ch.name}</span>
                      <span className='ms-auto font-mono text-[var(--foreground-muted)]'>
                        P{ch.priority}
                      </span>
                    </label>
                  )
                })}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setPoolOpen(false)}
            >
              取消
            </Button>
            <Button
              size='sm'
              onClick={async () => {
                await aiModelsAdminService.savePool(
                  {
                    code: plCode,
                    name: plName,
                    maxChannelSwitches: plSwitches,
                    channels: plChannelIds.map((cid) => {
                      const ch = channels.find((c) => c.id === cid)
                      return {
                        channelId: cid,
                        channelName: ch?.name,
                        enabled: ch?.enabled ?? true,
                        priority: ch?.priority ?? 1,
                      }
                    }),
                  },
                  editingPool?.id
                )
                appMessage.success('调度池成员已保存')
                setPoolOpen(false)
                await loadAll()
              }}
            >
              保存调度池
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 共享凭据弹窗 */}
      <Dialog open={credOpen} onOpenChange={setCredOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>
              {editingCred ? '编辑共享账号凭据' : '录入共享上游账号凭据'}
            </DialogTitle>
          </DialogHeader>
          <div className='space-y-3'>
            <div className='space-y-1.5'>
              <Label>凭据备注名</Label>
              <Input
                value={crName}
                onChange={(e) => setCrName(e.target.value)}
              />
            </div>
            <div className='space-y-1.5'>
              <Label>所属供应商</Label>
              <Select value={crProvider} onValueChange={setCrProvider}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {providers.map((p) => (
                    <SelectItem key={p.code} value={p.code}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className='space-y-1.5'>
              <Label>API Key（编辑态留空不修改）</Label>
              <PasswordInput
                value={crApiKey}
                onChange={(e) => setCrApiKey(e.target.value)}
                placeholder={
                  editingCred ? editingCred.apiKeyMasked : '输入上游密钥...'
                }
              />
            </div>
            <div className='space-y-1.5'>
              <Label>每日预算配额上限</Label>
              <NumberStepper
                size='sm'
                value={crDailyQuota}
                onChange={setCrDailyQuota}
                min={1000}
                max={10000000}
                step={5000}
                inputWidthClassName='w-24'
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setCredOpen(false)}
            >
              取消
            </Button>
            <Button
              size='sm'
              onClick={async () => {
                try {
                  await aiModelsAdminService.saveCredential(
                    {
                      name: crName,
                      providerCode: crProvider,
                      apiKey: crApiKey || undefined,
                      dailyQuota: crDailyQuota,
                    },
                    editingCred?.id
                  )
                  appMessage.success('共享账号凭据已保存')
                  setCredOpen(false)
                  await loadAll()
                } catch (err) {
                  notifyAdminError(err, '保存凭据失败')
                }
              }}
            >
              保存凭据
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 供应商弹窗 */}
      <Dialog open={prvOpen} onOpenChange={setPrvOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>新增自定义 OpenAI 兼容供应商</DialogTitle>
          </DialogHeader>
          <div className='space-y-3'>
            <div className='space-y-1.5'>
              <Label>供应商编码</Label>
              <Input
                value={pvCode}
                onChange={(e) => setPvCode(e.target.value)}
                placeholder='azure_openai_cn'
                className='font-mono'
              />
            </div>
            <div className='space-y-1.5'>
              <Label>供应商显示名称</Label>
              <Input
                value={pvName}
                onChange={(e) => setPvName(e.target.value)}
              />
            </div>
            <div className='space-y-1.5'>
              <Label>默认 Base URL</Label>
              <Input
                value={pvEndpoint}
                onChange={(e) => setPvEndpoint(e.target.value)}
                placeholder='https://api.example.com/v1'
                className='font-mono'
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setPrvOpen(false)}
            >
              取消
            </Button>
            <Button
              size='sm'
              onClick={async () => {
                await aiModelsAdminService.saveProvider(
                  {
                    code: pvCode,
                    name: pvName,
                    defaultEndpoint: pvEndpoint,
                  },
                  editingPrv?.id
                )
                appMessage.success('兼容供应商已保存')
                setPrvOpen(false)
                await loadAll()
              }}
            >
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
