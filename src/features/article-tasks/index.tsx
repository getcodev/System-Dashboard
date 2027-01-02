import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  AlertTriangle,
  Eye,
  Info,
  Laptop,
  PauseCircle,
  Search as SearchIcon,
  Server,
  SlidersHorizontal,
  StopCircle,
  X,
} from 'lucide-react'
import {
  type AdminPlatformAccountItem,
  type AdminSelfMediaTaskDetail,
  type AdminSelfMediaTaskItem,
  type AdminWebsiteTaskDetail,
  type AdminWebsiteTaskItem,
  type ArticleTaskSummary,
} from '@/contracts/admin-dto'
import { appMessage } from '@/lib/feedback'
import { getPlatformIcon, getPlatformName } from '@/lib/platform-icons'
import {
  notifyAdminError,
  tasksAdminService,
  useHasAdminPerm,
} from '@/services/admin'
import { NumberStepper } from '@/components/biz'
import { DataTableStatusTabs } from '@/components/data-table'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card'
import { Input } from '@/components/ui/input'
import { Popconfirm } from '@/components/ui/popconfirm'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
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

const QUEUE_STATE_LABELS: Record<string, string> = {
  pending_generate: '待 AI 生成',
  generating: '生成推理中',
  pending_review: '待客户审稿',
  pending_publish: '待推送分发',
  publishing: '平台推送中',
  succeeded: '已发布成功',
  generate_failed: '生成失败',
  publish_failed: '推送失败',
  cancelled: '已终止取消',
  unknown: '响应未决(防重锁定)',
}

export function ArticleTasksMonitor() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/article-tasks/' })
  const canControl = useHasAdminPerm('system:article-tasks:control')

  const activeTab = search.tab || 'self-media'
  const [keyword, setKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState(search.status || 'all')
  const [channelFilter, setChannelFilter] = useState<string>(
    search.channel || 'all'
  )
  const [platformFilter, setPlatformFilter] = useState<string>('all')

  const [smList, setSmList] = useState<AdminSelfMediaTaskItem[]>([])
  const [smSummary, setSmSummary] = useState<ArticleTaskSummary>({
    total: 0,
    running: 0,
    paused: 0,
    finished: 0,
    stopped: 0,
  })
  const [webList, setWebList] = useState<AdminWebsiteTaskItem[]>([])
  const [webSummary, setWebSummary] = useState<ArticleTaskSummary>({
    total: 0,
    running: 0,
    paused: 0,
    finished: 0,
    stopped: 0,
  })
  const [accList, setAccList] = useState<AdminPlatformAccountItem[]>([])

  const [smDetail, setSmDetail] = useState<AdminSelfMediaTaskDetail | null>(
    null
  )
  const [webDetail, setWebDetail] = useState<AdminWebsiteTaskDetail | null>(
    null
  )

  const loadData = useCallback(async () => {
    try {
      if (activeTab === 'self-media') {
        const res = await tasksAdminService.listSelfMedia({
          keyword,
          status: statusFilter === 'all' ? undefined : statusFilter,
          platform: platformFilter === 'all' ? undefined : platformFilter,
          page: 1,
          pageSize: 100,
        })
        setSmList(res.list)
        setSmSummary(res.summary)
      } else if (activeTab === 'website') {
        const res = await tasksAdminService.listWebsite({
          keyword,
          status: statusFilter === 'all' ? undefined : statusFilter,
          channel: channelFilter === 'all' ? undefined : channelFilter,
          page: 1,
          pageSize: 100,
        })
        setWebList(res.list)
        setWebSummary(res.summary)
      } else {
        const res = await tasksAdminService.listAccounts({
          keyword,
          platform: platformFilter === 'all' ? undefined : platformFilter,
          authStatus: statusFilter === 'all' ? undefined : statusFilter,
          page: 1,
          pageSize: 100,
        })
        setAccList(res.list)
      }
    } catch (err) {
      notifyAdminError(err, '加载文章任务监控数据失败')
    }
  }, [activeTab, channelFilter, keyword, platformFilter, statusFilter])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const switchTab = (next: 'self-media' | 'website' | 'accounts') => {
    setStatusFilter('all')
    setKeyword('')
    void navigate({
      to: '/article-tasks',
      search: { tab: next },
      replace: true,
    })
  }

  return (
    <>
      <TopBar
        section='客户与履约治理'
        title='文章任务监控'
        onRefresh={() => void loadData()}
      />

      <Main>
        {/* 修正 4 硬约束（列表型多 Tab 页）：TabsList 直接内聚融合在首张检索白卡顶栏，下方紧接检索区，保持上下双卡节奏 */}
        <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] shadow-[var(--shadow-card)]'>
          <div className='border-b border-[var(--row-border)] px-4 pt-1'>
            <Tabs
              value={activeTab}
              onValueChange={(v) =>
                switchTab(v as 'self-media' | 'website' | 'accounts')
              }
            >
              <TabsList variant='underline' className='border-b-0'>
                <TabsTrigger value='self-media'>
                  自媒体发布任务（9 态队列）
                </TabsTrigger>
                <TabsTrigger value='website'>
                  企业官网发布批次（云端 / 桌面）
                </TabsTrigger>
                <TabsTrigger value='accounts'>
                  自媒体授权账号巡检与熔断
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* 当前激活 Tab 的检索与快筛栏 */}
          <div className='flex flex-wrap items-center justify-between gap-2.5 px-4 py-3'>
            <div className='flex flex-wrap items-center gap-2'>
              <div className='relative flex w-[250px] items-center'>
                <SearchIcon className='pointer-events-none absolute start-2.5 size-3.5 text-[var(--foreground-muted)]' />
                <Input
                  size='sm'
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder='搜索任务名称、单号、@客户账号...'
                  className='ps-8 pe-7'
                />
                {keyword && (
                  <button
                    type='button'
                    onClick={() => setKeyword('')}
                    aria-label='清空'
                    className='absolute end-1.5 grid size-5 place-items-center rounded-[4px] text-[var(--foreground-muted)] hover:text-foreground'
                  >
                    <X className='size-3' />
                  </button>
                )}
              </div>

              {activeTab === 'website' ? (
                <Select value={channelFilter} onValueChange={setChannelFilter}>
                  <SelectTrigger size='sm' className='w-[156px]'>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='all'>全部执行通道</SelectItem>
                    <SelectItem value='server'>云端直推 (server)</SelectItem>
                    <SelectItem value='desktop'>桌面执行器 (desktop)</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <Select
                  value={platformFilter}
                  onValueChange={setPlatformFilter}
                >
                  <SelectTrigger size='sm' className='w-[144px]'>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='all'>全部自媒体平台</SelectItem>
                    <SelectItem value='baijiahao'>百家号</SelectItem>
                    <SelectItem value='toutiao'>头条号</SelectItem>
                    <SelectItem value='wechat_mp'>公众号</SelectItem>
                    <SelectItem value='sohu'>搜狐号</SelectItem>
                    <SelectItem value='netease'>网易号</SelectItem>
                    <SelectItem value='meipian'>美篇</SelectItem>
                  </SelectContent>
                </Select>
              )}
            </div>

            {activeTab !== 'accounts' ? (
              <DataTableStatusTabs
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  {
                    value: 'all',
                    label: '全部',
                    count:
                      activeTab === 'self-media'
                        ? smSummary.total
                        : webSummary.total,
                  },
                  {
                    value: 'running',
                    label: '执行中',
                    count:
                      activeTab === 'self-media'
                        ? smSummary.running
                        : webSummary.running,
                    dotColor: 'var(--primary)',
                  },
                  {
                    value: 'paused',
                    label: '已暂停',
                    count:
                      activeTab === 'self-media'
                        ? smSummary.paused
                        : webSummary.paused,
                    dotColor: 'var(--warning)',
                  },
                  {
                    value: 'finished',
                    label: '已完成',
                    count:
                      activeTab === 'self-media'
                        ? smSummary.finished
                        : webSummary.finished,
                    dotColor: 'var(--success)',
                  },
                ]}
              />
            ) : (
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger size='sm' className='w-[148px]'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>全部授权状态</SelectItem>
                  <SelectItem value='authorized'>授权正常</SelectItem>
                  <SelectItem value='expired'>Cookie 已过期</SelectItem>
                  <SelectItem value='unauthorized'>未授权 / 异常</SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>
        </div>

        {/* 下卡：数据工作台（零虚构“恢复”按钮，严格对齐 pause / stop 后端契约） */}
        <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] shadow-[var(--shadow-card)]'>
          {activeTab === 'self-media' && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>计划名称与单号</TableHead>
                  <TableHead>归属客户</TableHead>
                  <TableHead>覆盖平台与账号数</TableHead>
                  <TableHead>模型资源池</TableHead>
                  <TableHead className='text-end'>履约进度（悬停9态）</TableHead>
                  <TableHead className='ps-6'>运行状态</TableHead>
                  <TableHead className='text-end'>管控操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {smList.map((task) => (
                  <TableRow key={task.id}>
                    <TableCell>
                      <div className='text-[13px] font-medium text-foreground'>
                        {task.name}
                      </div>
                      <div className='font-mono text-xs text-[var(--foreground-muted)] tabular-nums'>
                        {task.taskUid} · {task.scheduleText}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className='font-mono text-xs font-medium'>
                        @{task.username}
                      </div>
                      <div className='truncate text-xs text-[var(--foreground-tertiary)]'>
                        {task.companyName || '-'}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className='flex items-center gap-1.5'>
                        {task.platforms.map((pf) => {
                          const icon = getPlatformIcon(pf)
                          return icon ? (
                            <img
                              key={pf}
                              src={icon}
                              alt={getPlatformName(pf)}
                              title={getPlatformName(pf)}
                              className='size-5 rounded-[4px] object-contain'
                            />
                          ) : null
                        })}
                        <span className='ms-1 font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                          {task.accountCount} 号
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          task.modelPool.scope === 'platform'
                            ? 'primary'
                            : 'neutral'
                        }
                      >
                        {task.modelPool.label}
                      </Badge>
                    </TableCell>
                    <TableCell className='text-end font-mono tabular-nums'>
                      <HoverCard openDelay={100}>
                        <HoverCardTrigger asChild>
                          <button
                            type='button'
                            className='inline-flex items-center gap-1 text-xs font-medium text-foreground hover:text-primary'
                          >
                            <span>
                              成功 {task.publishedCount}/{task.totalArticles}
                            </span>
                            {task.failedCount > 0 && (
                              <span className='text-[var(--danger-fg)]'>
                                (败 {task.failedCount})
                              </span>
                            )}
                            <Info className='size-3 text-[var(--foreground-muted)]' />
                          </button>
                        </HoverCardTrigger>
                        <HoverCardContent align='end' className='w-60 p-3'>
                          <div className='mb-1.5 border-b border-[var(--row-border)] pb-1 text-xs font-medium text-[var(--foreground-strong)]'>
                            自媒体 9 态分发队列分布
                          </div>
                          <dl className='space-y-1 text-xs'>
                            {Object.entries(task.queueCounts).map(([k, cnt]) => (
                              <div
                                key={k}
                                className='flex items-center justify-between'
                              >
                                <dt className='text-[var(--foreground-tertiary)]'>
                                  {QUEUE_STATE_LABELS[k] || k}
                                </dt>
                                <dd className='font-mono font-medium tabular-nums'>
                                  {cnt}
                                </dd>
                              </div>
                            ))}
                          </dl>
                        </HoverCardContent>
                      </HoverCard>
                    </TableCell>
                    <TableCell className='ps-6'>
                      <StatusBadge
                        tone={
                          task.status === 'running'
                            ? 'info'
                            : task.status === 'finished'
                              ? 'success'
                              : task.status === 'paused'
                                ? 'warning'
                                : 'neutral'
                        }
                        label={task.status}
                      />
                    </TableCell>
                    <TableCell className='text-end'>
                      <div className='flex items-center justify-end gap-1'>
                        <Button
                          variant='outline'
                          size='xs'
                          onClick={async () => {
                            try {
                              const d =
                                await tasksAdminService.getSelfMediaDetail(
                                  task.id
                                )
                              setSmDetail(d)
                            } catch (err) {
                              notifyAdminError(err, '获取任务详情失败')
                            }
                          }}
                        >
                          <Eye className='size-3.5' />
                          详情
                        </Button>
                        {canControl && task.status === 'running' && (
                          <Popconfirm
                            title='暂停该自媒体分发任务？'
                            description='暂停后不再拉取新生成队列（仅客户端可恢复启动）。'
                            onConfirm={async () => {
                              await tasksAdminService.controlSelfMedia(
                                task.id,
                                'pause'
                              )
                              appMessage.success('已暂停自媒体任务')
                              await loadData()
                            }}
                          >
                            <Button variant='ghost' size='xs'>
                              <PauseCircle className='size-3.5' />
                              暂停
                            </Button>
                          </Popconfirm>
                        )}
                        {canControl &&
                          (task.status === 'running' ||
                            task.status === 'paused') && (
                            <Popconfirm
                              variant='destructive'
                              title='强制终止该自媒体任务？'
                              description='未执行的排队记录将被置为已取消，操作不可逆。'
                              onConfirm={async () => {
                                await tasksAdminService.controlSelfMedia(
                                  task.id,
                                  'stop'
                                )
                                appMessage.success('已强制终止该任务')
                                await loadData()
                              }}
                            >
                              <Button
                                variant='ghost'
                                size='xs'
                                className='text-[var(--danger-fg)]'
                              >
                                <StopCircle className='size-3.5' />
                                终止
                              </Button>
                            </Popconfirm>
                          )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {activeTab === 'website' && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>批次名称与单号</TableHead>
                  <TableHead>执行通道</TableHead>
                  <TableHead>归属客户与目标站</TableHead>
                  <TableHead className='text-end'>发布进度 / 未决防重</TableHead>
                  <TableHead className='ps-6'>批次状态</TableHead>
                  <TableHead className='text-end'>管控操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {webList.map((batch) => {
                  const unknownCnt = batch.queueCounts.unknown || 0
                  return (
                    <TableRow key={batch.id}>
                      <TableCell>
                        <div className='text-[13px] font-medium text-foreground'>
                          {batch.name}
                        </div>
                        <div className='font-mono text-xs text-[var(--foreground-muted)] tabular-nums'>
                          {batch.batchUid} · {batch.scheduleText}
                        </div>
                      </TableCell>
                      <TableCell>
                        {batch.channel === 'server' ? (
                          <Badge variant='primary'>
                            <Server className='size-3' />
                            云端直推
                          </Badge>
                        ) : (
                          <Badge variant='info'>
                            <Laptop className='size-3' />
                            桌面执行器
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className='font-mono text-xs font-medium'>
                          @{batch.username}
                        </div>
                        <div className='max-w-[220px] truncate text-xs text-[var(--foreground-tertiary)]'>
                          {batch.targetCount} 站：{batch.targetNames.join('、')}
                        </div>
                      </TableCell>
                      <TableCell className='text-end font-mono text-xs tabular-nums'>
                        <div>
                          已发 {batch.publishedCount}/{batch.plannedArticleCount} 篇
                        </div>
                        {unknownCnt > 0 && (
                          <span className='inline-flex items-center gap-1 text-[var(--warning-fg)]'>
                            <AlertTriangle className='size-3' />
                            {unknownCnt} 条 unknown 未决防重
                          </span>
                        )}
                      </TableCell>
                      <TableCell className='ps-6'>
                        <StatusBadge
                          tone={
                            batch.status === 'running'
                              ? 'info'
                              : batch.status === 'finished'
                                ? 'success'
                                : 'warning'
                          }
                          label={batch.status}
                        />
                      </TableCell>
                      <TableCell className='text-end'>
                        <div className='flex items-center justify-end gap-1'>
                          <Button
                            variant='outline'
                            size='xs'
                            onClick={async () => {
                              try {
                                const d =
                                  await tasksAdminService.getWebsiteDetail(
                                    batch.id
                                  )
                                setWebDetail(d)
                              } catch (err) {
                                notifyAdminError(err, '获取网站批次详情失败')
                              }
                            }}
                          >
                            <Eye className='size-3.5' />
                            详情
                          </Button>
                          {canControl && batch.status === 'running' && (
                            <Popconfirm
                              title='暂停该官网发布批次？'
                              onConfirm={async () => {
                                await tasksAdminService.controlWebsite(
                                  batch.id,
                                  'pause'
                                )
                                appMessage.success('已暂停官网批次')
                                await loadData()
                              }}
                            >
                              <Button variant='ghost' size='xs'>
                                暂停
                              </Button>
                            </Popconfirm>
                          )}
                          {canControl &&
                            (batch.status === 'running' ||
                              batch.status === 'paused') && (
                              <Popconfirm
                                variant='destructive'
                                title='终止取消该官网发布批次？'
                                onConfirm={async () => {
                                  await tasksAdminService.controlWebsite(
                                    batch.id,
                                    'stop'
                                  )
                                  appMessage.success('已终止官网发布批次')
                                  await loadData()
                                }}
                              >
                                <Button
                                  variant='ghost'
                                  size='xs'
                                  className='text-[var(--danger-fg)]'
                                >
                                  终止
                                </Button>
                              </Popconfirm>
                            )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}

          {activeTab === 'accounts' && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>自媒体平台与账号昵称</TableHead>
                  <TableHead>归属终端客户</TableHead>
                  <TableHead>登录态巡检状态</TableHead>
                  <TableHead className='text-end'>单日发文上限 (1~200)</TableHead>
                  <TableHead className='ps-6'>后台风控熔断开关</TableHead>
                  <TableHead>最近巡检与异常摘要</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {accList.map((acc) => {
                  const icon = getPlatformIcon(acc.platform)
                  return (
                    <TableRow key={acc.id}>
                      <TableCell>
                        <div className='flex items-center gap-2.5'>
                          {icon && (
                            <img
                              src={icon}
                              alt={acc.platformName}
                              className='size-6 rounded-[4px] object-contain'
                            />
                          )}
                          <div>
                            <div className='text-[13px] font-medium text-foreground'>
                              {acc.nickname}
                            </div>
                            <div className='font-mono text-xs text-[var(--foreground-muted)]'>
                              {acc.platformName} · {acc.platformAccountId}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className='font-mono text-xs font-medium'>
                          @{acc.username}
                        </div>
                        <div className='text-xs text-[var(--foreground-tertiary)]'>
                          {acc.companyName || '-'}
                        </div>
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          tone={
                            acc.authStatus === 'authorized'
                              ? 'success'
                              : acc.authStatus === 'expired'
                                ? 'warning'
                                : 'danger'
                          }
                          label={
                            acc.authStatus === 'authorized'
                              ? '授权有效'
                              : acc.authStatus === 'expired'
                                ? 'Cookie 过期'
                                : '未授权 / 异常'
                          }
                        />
                      </TableCell>
                      <TableCell className='text-end font-mono tabular-nums'>
                        <Popover>
                          <PopoverTrigger asChild>
                            <button
                              type='button'
                              disabled={!canControl}
                              className='inline-flex items-center gap-1 rounded-[6px] border border-[var(--surface-border)] bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-medium hover:border-primary disabled:opacity-50'
                            >
                              <span>{acc.dailyLimit} 篇/日</span>
                              <SlidersHorizontal className='size-3 text-[var(--foreground-muted)]' />
                            </button>
                          </PopoverTrigger>
                          <PopoverContent align='end' className='w-56 p-3'>
                            <div className='mb-2 text-xs font-medium text-foreground'>
                              调整单账号每日发文上限 (1~200)
                            </div>
                            <NumberStepper
                              size='sm'
                              value={acc.dailyLimit}
                              min={1}
                              max={200}
                              onChange={async (next) => {
                                try {
                                  await tasksAdminService.updateAccount(
                                    acc.id,
                                    { dailyLimit: next }
                                  )
                                  appMessage.success(
                                    `账号「${acc.nickname}」日上限已调为 ${next} 篇`
                                  )
                                  await loadData()
                                } catch (err) {
                                  notifyAdminError(err, '调整日上限失败')
                                }
                              }}
                            />
                          </PopoverContent>
                        </Popover>
                      </TableCell>
                      <TableCell className='ps-6'>
                        <div className='flex items-center gap-2'>
                          <Switch
                            checked={acc.adminEnabled}
                            disabled={!canControl}
                            onCheckedChange={async (checked) => {
                              try {
                                await tasksAdminService.updateAccount(acc.id, {
                                  adminEnabled: checked,
                                })
                                appMessage.success(
                                  checked
                                    ? `已解除账号「${acc.nickname}」后台熔断`
                                    : `已对账号「${acc.nickname}」执行后台风控熔断`
                                )
                                await loadData()
                              } catch (err) {
                                notifyAdminError(err, '更新风控熔断状态失败')
                              }
                            }}
                          />
                          <span className='text-xs text-[var(--foreground-secondary)]'>
                            {acc.adminEnabled ? '允许调度' : '已熔断隔离'}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className='max-w-[240px] text-xs'>
                        <div className='font-mono text-[var(--foreground-tertiary)] tabular-nums'>
                          {acc.lastCheckedAt || '-'}
                        </div>
                        {acc.lastCheckError && (
                          <div className='truncate text-[var(--danger-fg)]'>
                            {acc.lastCheckError}
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </div>
      </Main>

      {/* 自媒体任务详情抽屉 */}
      <Sheet
        open={Boolean(smDetail)}
        onOpenChange={(op) => !op && setSmDetail(null)}
      >
        <SheetContent size='lg'>
          <SheetHeader>
            <SheetTitle>{smDetail?.task.name}</SheetTitle>
            <SheetDescription>
              单号 {smDetail?.task.taskUid} · 客户 @{smDetail?.task.username} ·{' '}
              {smDetail?.task.modelPool.label}
            </SheetDescription>
          </SheetHeader>
          {smDetail && (
            <div className='flex-1 space-y-4 overflow-y-auto p-5'>
              <div className='space-y-2.5'>
                <div className='text-xs font-medium text-[var(--foreground-strong)]'>
                  生成文章与多平台推送子记录
                </div>
                {smDetail.articles.map((art) => (
                  <div
                    key={art.id}
                    className='rounded-[8px] border border-[var(--surface-border)] p-3 text-xs'
                  >
                    <div className='flex items-center justify-between gap-2'>
                      <span className='font-medium text-foreground'>
                        #{art.sequence} {art.title || '待生成标题'}
                      </span>
                      <Badge variant='primary'>{art.status}</Badge>
                    </div>
                    <div className='mt-2 divide-y divide-[var(--row-border)]'>
                      {art.records.map((rec) => (
                        <div
                          key={rec.id}
                          className='flex items-center justify-between py-1.5'
                        >
                          <span>
                            {getPlatformName(rec.platform)} ·{' '}
                            {rec.accountNickname}
                          </span>
                          <span className='font-mono'>
                            {rec.status === 'succeeded' ? (
                              <span className='text-[var(--success-fg)]'>
                                发布成功
                              </span>
                            ) : (
                              <span className='text-[var(--danger-fg)]'>
                                {rec.errorCode}: {rec.errorMessage}
                              </span>
                            )}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* 网站发布批次详情抽屉 */}
      <Sheet
        open={Boolean(webDetail)}
        onOpenChange={(op) => !op && setWebDetail(null)}
      >
        <SheetContent size='lg'>
          <SheetHeader>
            <SheetTitle>{webDetail?.batch.name}</SheetTitle>
            <SheetDescription>
              批次号 {webDetail?.batch.batchUid} · 执行通道{' '}
              {webDetail?.batch.channel} · 客户 @{webDetail?.batch.username}
            </SheetDescription>
          </SheetHeader>
          {webDetail && (
            <div className='flex-1 space-y-4 overflow-y-auto p-5'>
              {webDetail.articles.map((art) => (
                <div
                  key={art.id}
                  className='rounded-[8px] border border-[var(--surface-border)] p-3 text-xs'
                >
                  <div className='flex items-center justify-between gap-2'>
                    <span className='font-medium text-foreground'>
                      #{art.sequence} {art.title}
                    </span>
                    <Badge
                      variant={art.status === 'unknown' ? 'warning' : 'primary'}
                    >
                      {art.status}
                    </Badge>
                  </div>
                  {art.errorMessage && (
                    <div className='mt-1.5 rounded-[6px] bg-[var(--warning-bg)] px-2.5 py-1.5 text-[var(--warning-fg)]'>
                      {art.errorMessage}
                    </div>
                  )}
                  <div className='mt-2 divide-y divide-[var(--row-border)]'>
                    {art.records.map((rec) => (
                      <div
                        key={rec.id}
                        className='flex items-center justify-between py-1.5'
                      >
                        <span>
                          {rec.targetName} / {rec.columnName}
                        </span>
                        <span className='font-mono'>{rec.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}
