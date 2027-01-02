import { useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  type ModelStatsScope,
  STATS_RANGE_OPTIONS,
  type StatsRangeKey,
} from '@/contracts/admin-dto'
import { cn } from '@/lib/utils'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { ArticleStatsPanel } from './article-stats'
import { ModelStatsPanel } from './model-stats'

const QUICK_RANGES: Array<{ value: StatsRangeKey; label: string }> = [
  { value: 'today', label: '今日' },
  { value: '7d', label: '近 7 日' },
  { value: '30d', label: '近 30 日' },
  { value: 'this_month', label: '本月' },
]

export function OperationsHub() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/operations/' })
  const [refreshTick, setRefreshTick] = useState(0)

  const activeTab = search.tab || 'article-stats'
  const activeRange: StatsRangeKey =
    (STATS_RANGE_OPTIONS.find((o) => o.value === search.range)
      ?.value as StatsRangeKey) || '7d'
  const activeScope: ModelStatsScope = search.scope || 'platform'

  const patchSearch = (next: {
    tab?: 'article-stats' | 'model-stats'
    range?: StatsRangeKey
    scope?: ModelStatsScope
  }) => {
    void navigate({
      to: '/operations',
      search: {
        tab: next.tab ?? activeTab,
        range: next.range ?? activeRange,
        scope: next.scope ?? activeScope,
      },
      replace: true,
    })
  }

  return (
    <>
      <TopBar
        section='总览与运营'
        title='运营统计中心'
        onRefresh={() => setRefreshTick((n) => n + 1)}
      />

      <Main>
        <Tabs
          value={activeTab}
          onValueChange={(val) =>
            patchSearch({ tab: val as 'article-stats' | 'model-stats' })
          }
          className='gap-3.5'
        >
          {/* 顶部丝滑下划线双 Tab + 轻量时间窗与口径胶囊 */}
          <div className='flex flex-wrap items-center justify-between gap-3 border-b border-[var(--row-border)] pb-0.5'>
            <TabsList variant='underline' className='w-auto border-b-0'>
              <TabsTrigger value='article-stats'>
                内容生产与分发统计
              </TabsTrigger>
              <TabsTrigger value='model-stats'>
                大模型调用成本分析
              </TabsTrigger>
            </TabsList>

            <div className='flex flex-wrap items-center gap-2 pb-1.5'>
              {activeTab === 'model-stats' && (
                <ToggleGroup
                  type='single'
                  size='xs'
                  value={activeScope}
                  onValueChange={(v) => {
                    if (v) patchSearch({ scope: v as ModelStatsScope })
                  }}
                  aria-label='模型统计核算口径'
                >
                  <ToggleGroupItem value='platform'>平台资源池</ToggleGroupItem>
                  <ToggleGroupItem value='all'>全口径汇总</ToggleGroupItem>
                  <ToggleGroupItem value='custom'>客户自有密钥</ToggleGroupItem>
                </ToggleGroup>
              )}

              <div
                role='group'
                aria-label='统计时间跨度'
                className='inline-flex items-center rounded-[8px] border border-[var(--row-border)] bg-[var(--surface)] p-0.5'
              >
                {QUICK_RANGES.map((opt) => {
                  const active = activeRange === opt.value
                  return (
                    <button
                      key={opt.value}
                      type='button'
                      onClick={() => patchSearch({ range: opt.value })}
                      className={cn(
                        'inline-flex h-6 items-center rounded-[6px] px-2.5 text-xs transition-colors',
                        active
                          ? 'bg-[var(--primary-subtle)] font-medium text-primary'
                          : 'text-[var(--foreground-tertiary)] hover:text-foreground'
                      )}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <TabsContent value='article-stats' className='space-y-3.5'>
            <ArticleStatsPanel
              range={activeRange}
              refreshTick={refreshTick}
            />
          </TabsContent>

          <TabsContent value='model-stats' className='space-y-3.5'>
            <ModelStatsPanel
              range={activeRange}
              scope={activeScope}
              refreshTick={refreshTick}
            />
          </TabsContent>
        </Tabs>
      </Main>
    </>
  )
}
