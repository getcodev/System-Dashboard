import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  Activity,
  ArrowLeft,
  Flame,
  Play,
  RefreshCw,
} from 'lucide-react'
import { appMessage } from '@/lib/feedback'
import { type HotspotSourceItem, useMockStore } from '@/mocks/mock-db'
import { NumberStepper, SemiTag, TagInput } from '@/components/biz'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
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

export function HotspotRadarConfig() {
  const hotspotSources = useMockStore((s) => s.hotspotSources)
  const hotspotConfig = useMockStore((s) => s.hotspotConfig)
  const hotspotLogs = useMockStore((s) => s.hotspotLogs)
  const routingPools = useMockStore((s) => s.routingPools)
  const toggleHotspotSource = useMockStore((s) => s.toggleHotspotSource)
  const updateHotspotConfig = useMockStore((s) => s.updateHotspotConfig)
  const triggerHotspotCrawlBatch = useMockStore(
    (s) => s.triggerHotspotCrawlBatch
  )

  const [probingSource, setProbingSource] =
    useState<HotspotSourceItem | null>(null)
  const [crawlingAll, setCrawlingAll] = useState(false)

  const enabledCount = hotspotSources.filter((s) => s.enabled).length
  const coolingCount = hotspotSources.filter((s) => s.cooling).length

  const handleManualCrawlAll = () => {
    setCrawlingAll(true)
    const msg = appMessage.loading('正在并发抓取全网 5 路热榜源并执行黑名单清洗...')
    window.setTimeout(() => {
      triggerHotspotCrawlBatch()
      setCrawlingAll(false)
      msg.success('全量热榜抓取完成：入库 196 条热点，黑名单过滤 16 条')
    }, 1050)
  }

  return (
    <>
      <TopBar section='业务与商业化' title='热点雷达 · 运行配置' />
      <Main>
        {/* 顶部采集源健康概览与全量手动抓取控制条 */}
        <Card className='flex flex-row flex-wrap items-center justify-between gap-3 px-5 py-3.5'>
          <div className='flex flex-wrap items-center gap-3'>
            <Button variant='outline' size='xs' asChild>
              <Link to={'/business/plugins' as never}>
                <ArrowLeft className='size-3.5' />
                返回插件中心
              </Link>
            </Button>
            <div className='flex items-center gap-2 text-[13px]'>
              <Flame className='size-4 text-primary' />
              <span className='font-medium text-[var(--foreground-strong)]'>
                采集源在线 {enabledCount} / {hotspotSources.length} 路
              </span>
              {coolingCount > 0 && (
                <SemiTag variant='light-warning'>
                  {coolingCount} 路连续超时冷却中
                </SemiTag>
              )}
            </div>
          </div>

          <Button
            type='button'
            size='sm'
            loading={crawlingAll}
            onClick={handleManualCrawlAll}
          >
            <RefreshCw className='size-3.5' />
            手动触发全量抓取
          </Button>
        </Card>

        {/* 采集源治理表 */}
        <Card className='overflow-hidden p-0'>
          <div className='border-b border-[var(--row-border)] px-5 py-3.5'>
            <h2 className='text-card-title text-[var(--foreground-strong)]'>
              全网热榜采集源治理与自定义 JSON 解析映射
            </h2>
          </div>

          <Table>
            <TableHeader>
              <TableRow className='hover:bg-transparent'>
                <TableHead>热榜数据源</TableHead>
                <TableHead>抓取模式</TableHead>
                <TableHead>JSON 字段映射 (listPath / titleKey)</TableHead>
                <TableHead className='text-end'>周期 / 延迟</TableHead>
                <TableHead className='ps-6'>冷却健康态</TableHead>
                <TableHead>启用</TableHead>
                <TableHead className='text-end'>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {hotspotSources.map((src) => (
                <TableRow key={src.id}>
                  <TableCell>
                    <div className='font-medium text-[var(--foreground-strong)]'>
                      {src.name}
                    </div>
                    <div className='max-w-[240px] truncate font-mono text-xs text-[var(--foreground-muted)]'>
                      {src.endpoint}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        src.mode === 'native_direct' ? 'primary' : 'info'
                      }
                    >
                      {src.mode}
                    </Badge>
                  </TableCell>
                  <TableCell className='font-mono text-xs text-[var(--foreground-secondary)]'>
                    {src.listPath} → {src.titleKey}
                  </TableCell>
                  <TableCell className='text-end font-mono text-xs tabular-nums'>
                    {src.intervalMin}m · {src.lastLatencyMs}ms
                  </TableCell>
                  <TableCell className='ps-6'>
                    {src.cooling ? (
                      <StatusBadge
                        tone='warning'
                        label={`冷却中 (失败 ${src.consecutiveFailures} 次)`}
                      />
                    ) : (
                      <StatusBadge
                        tone='success'
                        label={`正常 (${src.lastCrawlAt})`}
                      />
                    )}
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={src.enabled}
                      onCheckedChange={() => {
                        toggleHotspotSource(src.id)
                        appMessage.info(`已切换「${src.name}」调度开关`)
                      }}
                    />
                  </TableCell>
                  <TableCell className='text-end'>
                    <Button
                      type='button'
                      variant='outline'
                      size='xs'
                      onClick={() => setProbingSource(src)}
                    >
                      <Play className='size-3' />
                      连通性实测
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>

        {/* 全局过滤黑名单与最近抓取批次日志双栏 */}
        <div className='grid grid-cols-1 gap-3.5 lg:grid-cols-12'>
          <Card className='space-y-4 p-5 lg:col-span-5'>
            <h2 className='text-card-title text-[var(--foreground-strong)]'>
              全局敏感黑名单过滤与摘要路由调度
            </h2>

            <div className='space-y-1.5'>
              <div className='text-xs text-[var(--foreground-tertiary)]'>
                热榜标题黑名单词库（命中即自动丢弃，按 Enter 新增）
              </div>
              <TagInput
                value={hotspotConfig.blacklistWords}
                onChange={(words) =>
                  updateHotspotConfig({ blacklistWords: words })
                }
                maxTags={25}
              />
            </div>

            <div className='flex items-center justify-between border-t border-[var(--row-border)] pt-3.5'>
              <div>
                <div className='text-[13px] font-medium'>
                  同话题防重冷却窗口 (秒)
                </div>
                <div className='text-xs text-[var(--foreground-tertiary)]'>
                  避免同一热搜词短时间重复触发追榜任务
                </div>
              </div>
              <NumberStepper
                size='sm'
                value={hotspotConfig.cooldownSec}
                min={300}
                max={86400}
                step={300}
                inputWidthClassName='w-18'
                onChange={(v) => updateHotspotConfig({ cooldownSec: v })}
              />
            </div>

            <div className='space-y-1.5 border-t border-[var(--row-border)] pt-3.5'>
              <div className='text-[13px] font-medium'>
                热点摘要提炼绑定模型路由池
              </div>
              <Select
                value={hotspotConfig.summaryPoolId}
                onValueChange={(v) =>
                  updateHotspotConfig({ summaryPoolId: v })
                }
              >
                <SelectTrigger className='w-full'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {routingPools.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name} ({p.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </Card>

          <Card className='overflow-hidden p-0 lg:col-span-7'>
            <div className='border-b border-[var(--row-border)] px-5 py-3.5'>
              <h2 className='text-card-title text-[var(--foreground-strong)]'>
                最近热榜抓取批次日志
              </h2>
            </div>
            <Table>
              <TableHeader>
                <TableRow className='hover:bg-transparent'>
                  <TableHead>抓取批次号</TableHead>
                  <TableHead>覆盖源</TableHead>
                  <TableHead className='text-end'>抓回 / 过滤</TableHead>
                  <TableHead className='ps-6 text-end'>耗时</TableHead>
                  <TableHead className='ps-6'>状态 / 时间</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {hotspotLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className='font-mono text-xs tabular-nums'>
                      {log.batchNo}
                    </TableCell>
                    <TableCell>{log.sourceName}</TableCell>
                    <TableCell className='text-end font-mono text-xs tabular-nums'>
                      {log.fetchedCount} / -{log.filteredCount}
                    </TableCell>
                    <TableCell className='ps-6 text-end font-mono text-xs tabular-nums'>
                      {log.durationMs} ms
                    </TableCell>
                    <TableCell className='ps-6'>
                      <div className='flex items-center gap-2'>
                        <StatusBadge
                          tone={log.status === 'success' ? 'success' : 'warning'}
                          label={log.status === 'success' ? '成功' : '部分降级'}
                        />
                        <span className='font-mono text-xs text-[var(--foreground-muted)] tabular-nums'>
                          {log.time}
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </div>
      </Main>

      {/* 单源连通性实测抽屉 */}
      <Sheet
        open={Boolean(probingSource)}
        onOpenChange={(o) => !o && setProbingSource(null)}
      >
        <SheetContent size='lg' className='flex flex-col'>
          {probingSource && (
            <>
              <SheetHeader>
                <SheetTitle>
                  采集源连通性实测 · {probingSource.name}
                </SheetTitle>
              </SheetHeader>

              <div className='flex-1 space-y-4 overflow-y-auto p-5'>
                <div className='grid grid-cols-3 gap-3'>
                  <Card className='p-3.5'>
                    <div className='text-xs text-[var(--foreground-tertiary)]'>
                      HTTP 响应状态
                    </div>
                    <div className='mt-1 font-mono text-sm font-medium text-[var(--success-fg)]'>
                      200 OK
                    </div>
                  </Card>
                  <Card className='p-3.5'>
                    <div className='text-xs text-[var(--foreground-tertiary)]'>
                      端到端抓取耗时
                    </div>
                    <div className='mt-1 font-mono text-sm font-medium text-foreground tabular-nums'>
                      {probingSource.lastLatencyMs} ms
                    </div>
                  </Card>
                  <Card className='p-3.5'>
                    <div className='text-xs text-[var(--foreground-tertiary)]'>
                      解析字段命中率
                    </div>
                    <div className='mt-1 font-mono text-sm font-medium text-primary tabular-nums'>
                      100% ({probingSource.titleKey})
                    </div>
                  </Card>
                </div>

                <div className='space-y-2'>
                  <div className='text-sm font-medium'>
                    实时抽样热词与黑名单命中校验
                  </div>
                  <div className='divide-y divide-[var(--row-border)] rounded-[8px] border border-[var(--surface-border)]'>
                    {[
                      ...probingSource.sampleTopics,
                      `某违规${hotspotConfig.blacklistWords[0] || '博彩'}引流测试词条`,
                    ].map((topic, idx) => {
                      const hitWord = hotspotConfig.blacklistWords.find((w) =>
                        topic.includes(w)
                      )
                      return (
                        <div
                          key={topic}
                          className='flex items-center justify-between gap-3 px-3.5 py-2.5 text-[13px]'
                        >
                          <div className='flex min-w-0 items-center gap-2'>
                            <span className='font-mono text-xs text-[var(--foreground-muted)] tabular-nums'>
                              #{idx + 1}
                            </span>
                            <span className='truncate'>{topic}</span>
                          </div>
                          {hitWord ? (
                            <SemiTag variant='light-danger'>
                              命中黑名单「{hitWord}」已拦截
                            </SemiTag>
                          ) : (
                            <SemiTag variant='light-success'>准入放行</SemiTag>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>

              <SheetFooter>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => setProbingSource(null)}
                >
                  关闭
                </Button>
                <Button
                  type='button'
                  size='sm'
                  onClick={() => {
                    triggerHotspotCrawlBatch(probingSource.name)
                    appMessage.success(
                      `已重新拉取「${probingSource.name}」并清除冷却状态`
                    )
                    setProbingSource(null)
                  }}
                >
                  <Activity className='size-3.5' />
                  立即抓取并清除冷却
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}
