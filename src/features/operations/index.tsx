import { useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  type ModelStatsScope,
  STATS_RANGE_OPTIONS,
  type StatsRangeKey,
} from '@/contracts/admin-dto'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { ArticleStatsPanel } from './article-stats'
import { ModelStatsPanel } from './model-stats'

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
          {/* 修正 4 硬约束（看板型多 Tab 页）：TabsList 与周期/口径控件同行融合于单张紧凑控制顶卡，杜绝三层白条叠罗汉 */}
          <div className='flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] px-4 pt-1 pb-0 shadow-[var(--shadow-card)]'>
            <TabsList variant='underline' className='w-auto border-b-0'>
              <TabsTrigger value='article-stats'>
                发文履约与异常重放
              </TabsTrigger>
              <TabsTrigger value='model-stats'>
                大模型消耗与成本统计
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
                  <ToggleGroupItem value='custom'>客户自有 Key</ToggleGroupItem>
                </ToggleGroup>
              )}

              <Select
                value={activeRange}
                onValueChange={(v) => patchSearch({ range: v as StatsRangeKey })}
              >
                <SelectTrigger size='sm' className='w-[128px]'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align='end'>
                  {STATS_RANGE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      周期：{opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
