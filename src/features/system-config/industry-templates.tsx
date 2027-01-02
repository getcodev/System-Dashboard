import { useMemo, useState } from 'react'
import { Plus, Sparkles } from 'lucide-react'
import { appMessage } from '@/lib/feedback'
import { cn } from '@/lib/utils'
import {
  type IndustryLexiconTemplate,
  useMockStore,
} from '@/mocks/mock-db'
import { NumberStepper, TagInput } from '@/components/biz'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'

export function IndustryTemplatesConfig() {
  const templates = useMockStore((s) => s.industryTemplates)
  const upsertIndustryTemplate = useMockStore((s) => s.upsertIndustryTemplate)

  const [selectedId, setSelectedId] = useState(templates[0]?.id || 'ind_1')
  const current =
    templates.find((t) => t.id === selectedId) || templates[0]!

  const updateCurrent = (patch: Partial<IndustryLexiconTemplate>) => {
    if (!current) return
    upsertIndustryTemplate({ ...current, ...patch })
  }

  // 即时组合标题样本预览（对齐 @getfa/combo-engine 四维笛卡尔抽样）
  const comboSamples = useMemo(() => {
    if (!current) return []
    const r0 = current.regionWords[0] || '全国'
    const r1 = current.regionWords[1] || r0
    const c0 = current.coreWords[0] || '核心业务'
    const c1 = current.coreWords[1] || c0
    const p0 = current.painModifiers[0] || '选型指南'
    const p1 = current.painModifiers[1] || p0
    const s0 = current.conversionSuffixes[0] || '实战解析'
    const s1 = current.conversionSuffixes[1] || s0
    return [
      `2027 ${r0}${c0}${p0}（${s0}）`,
      `${r1}企业如何做好${c1}？${p1}与${s1}`,
      `${r0}${c1}${p0}：从参数对比到${s0}`,
    ]
  }, [current])

  const handleCreateIndustry = () => {
    const newItem: IndustryLexiconTemplate = {
      id: `ind_${Date.now()}`,
      name: `新增行业词库 #${templates.length + 1}`,
      code: `industry_${templates.length + 1}`,
      sort: (templates.length + 1) * 10,
      enabled: true,
      coreWords: ['行业核心产品词'],
      regionWords: ['长三角', '珠三角'],
      painModifiers: ['降本增效方案'],
      conversionSuffixes: ['源头厂家报价'],
    }
    upsertIndustryTemplate(newItem)
    setSelectedId(newItem.id)
    appMessage.success('已新建行业预设模板，可在右侧编辑四维词槽')
  }

  return (
    <>
      <TopBar section='系统内容与资源' title='行业词库模板' />
      <Main>
        <div className='grid grid-cols-1 gap-3.5 lg:grid-cols-12'>
          {/* 左栏：行业预设目录 */}
          <Card className='flex flex-col p-4 lg:col-span-4'>
            <div className='mb-3 flex items-center justify-between'>
              <span className='text-card-title text-[var(--foreground-strong)]'>
                行业预设目录 ({templates.length})
              </span>
              <Button
                type='button'
                size='xs'
                onClick={handleCreateIndustry}
              >
                <Plus className='size-3' />
                新增行业
              </Button>
            </div>

            <div className='space-y-1.5'>
              {templates.map((tpl) => {
                const active = tpl.id === current?.id
                const wordCount =
                  tpl.coreWords.length +
                  tpl.regionWords.length +
                  tpl.painModifiers.length +
                  tpl.conversionSuffixes.length
                return (
                  <div
                    key={tpl.id}
                    onClick={() => setSelectedId(tpl.id)}
                    role='button'
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') setSelectedId(tpl.id)
                    }}
                    className={cn(
                      'flex cursor-pointer items-center justify-between gap-2 rounded-[8px] border px-3 py-2.5 transition-colors',
                      active
                        ? 'border-primary bg-[var(--primary-row)]'
                        : 'border-transparent bg-[var(--surface-muted)]/60 hover:bg-[var(--surface-hover)]'
                    )}
                  >
                    <div className='min-w-0'>
                      <div
                        className={cn(
                          'truncate text-[13px] font-medium',
                          active ? 'text-primary' : 'text-[var(--foreground-strong)]'
                        )}
                      >
                        {tpl.name}
                      </div>
                      <div className='font-mono text-xs text-[var(--foreground-muted)] tabular-nums'>
                        {tpl.code} · 共 {wordCount} 词
                      </div>
                    </div>

                    <Switch
                      checked={tpl.enabled}
                      onClick={(e) => e.stopPropagation()}
                      onCheckedChange={(v) => {
                        upsertIndustryTemplate({ ...tpl, enabled: v })
                        appMessage.info(
                          `已${v ? '显示' : '隐藏'}行业模板「${tpl.name}」`
                        )
                      }}
                    />
                  </div>
                )
              })}
            </div>
          </Card>

          {/* 右栏：四维词槽 TagInput 编排与组合标题即时预览 */}
          {current && (
            <Card className='space-y-4 p-5 lg:col-span-8'>
              <div className='flex flex-wrap items-center justify-between gap-3 border-b border-[var(--row-border)] pb-3.5'>
                <div className='flex items-center gap-2.5'>
                  <Input
                    size='sm'
                    value={current.name}
                    onChange={(e) => updateCurrent({ name: e.target.value })}
                    className='w-44 font-medium'
                  />
                  <Badge variant='neutral' className='font-mono'>
                    {current.code}
                  </Badge>
                </div>

                <div className='flex items-center gap-2'>
                  <span className='text-xs text-[var(--foreground-tertiary)]'>
                    排序
                  </span>
                  <NumberStepper
                    size='xs'
                    value={current.sort}
                    min={1}
                    max={999}
                    step={10}
                    onChange={(v) => updateCurrent({ sort: v })}
                  />
                  <Button
                    type='button'
                    size='sm'
                    onClick={() =>
                      appMessage.success(
                        `行业「${current.name}」四维默认词库已保存下发`
                      )
                    }
                  >
                    保存词库模板
                  </Button>
                </div>
              </div>

              <div className='grid grid-cols-1 gap-4'>
                <div className='space-y-1.5'>
                  <Label className='text-xs font-medium text-foreground'>
                    1. 核心业务词槽（客户开户默认预填的主营产品/服务词）
                  </Label>
                  <TagInput
                    value={current.coreWords}
                    onChange={(v) => updateCurrent({ coreWords: v })}
                    maxTags={20}
                  />
                </div>

                <div className='space-y-1.5'>
                  <Label className='text-xs font-medium text-foreground'>
                    2. 重点地区词槽（产业带与目标获客城市前缀）
                  </Label>
                  <TagInput
                    value={current.regionWords}
                    onChange={(v) => updateCurrent({ regionWords: v })}
                    maxTags={20}
                  />
                </div>

                <div className='space-y-1.5'>
                  <Label className='text-xs font-medium text-foreground'>
                    3. 痛点与需求修饰词槽（长尾疑问与决策关注点）
                  </Label>
                  <TagInput
                    value={current.painModifiers}
                    onChange={(v) => updateCurrent({ painModifiers: v })}
                    maxTags={20}
                  />
                </div>

                <div className='space-y-1.5'>
                  <Label className='text-xs font-medium text-foreground'>
                    4. 转化后缀词槽（强化信任背书的尾缀词）
                  </Label>
                  <TagInput
                    value={current.conversionSuffixes}
                    onChange={(v) => updateCurrent({ conversionSuffixes: v })}
                    maxTags={20}
                  />
                </div>
              </div>

              <div className='rounded-[8px] border border-[var(--primary-light-8)] bg-[var(--primary-subtle)] p-3.5'>
                <div className='mb-2 flex items-center gap-1.5 text-xs font-medium text-primary'>
                  <Sparkles className='size-3.5' />
                  <span>@getfa/combo-engine 实时组合标题样本预览</span>
                </div>
                <ul className='space-y-1 text-xs text-foreground'>
                  {comboSamples.map((s) => (
                    <li key={s} className='truncate'>
                      · {s}
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          )}
        </div>
      </Main>
    </>
  )
}
