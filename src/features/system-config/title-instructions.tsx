import { useMemo, useState } from 'react'
import {
  type ColumnDef,
  type PaginationState,
  type SortingState,
  useTable,
} from '@tanstack/react-table'
import { Edit3, Plus, Sparkles } from 'lucide-react'
import { appMessage } from '@/lib/feedback'
import {
  CUSTOMER_INDUSTRIES,
  type TitleInstructionItem,
  useMockStore,
} from '@/mocks/mock-db'
import { CheckableTag, PromptSlotEditor } from '@/components/biz'
import {
  type DataTableFeatures,
  dataTableFeatures,
  DataTableFilterCard,
  DataTablePanel,
} from '@/components/data-table'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'

export function TitleInstructionsConfig() {
  const items = useMockStore((s) => s.titleInstructions)
  const upsertTitle = useMockStore((s) => s.upsertTitleInstruction)

  const [pickedIndustries, setPickedIndustries] = useState<string[]>([])
  const [sorting, setSorting] = useState<SortingState>([])
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const [globalFilter, setGlobalFilter] = useState('')

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<TitleInstructionItem | null>(null)
  const [formName, setFormName] = useState('')
  const [formIndustries, setFormIndustries] = useState<string[]>(['智能制造'])
  const [formPrompt, setFormPrompt] = useState('')

  // 仿真生成预览抽屉
  const [previewTpl, setPreviewTpl] = useState<TitleInstructionItem | null>(
    null
  )
  const [slotMain, setSlotMain] = useState('工业视觉质检系统')
  const [slotRegion, setSlotRegion] = useState('长三角')
  const [slotBrand, setSlotBrand] = useState('云帆智能')

  const filteredData = useMemo(() => {
    if (pickedIndustries.length === 0) return items
    return items.filter((it) =>
      it.industries.some((ind) => pickedIndustries.includes(ind))
    )
  }, [items, pickedIndustries])

  const openEditor = (item?: TitleInstructionItem) => {
    if (item) {
      setEditing(item)
      setFormName(item.name)
      setFormIndustries(item.industries)
      setFormPrompt(item.promptTemplate)
    } else {
      setEditing(null)
      setFormName('')
      setFormIndustries(['智能制造'])
      setFormPrompt(
        '请围绕 {地区}{行业} 核心词 {主词} 生成 5 条高点击技术选型标题，自然结合 {品牌名} 本地服务地址 {地址} 优势。'
      )
    }
    setDialogOpen(true)
  }

  const columns = useMemo<
    ColumnDef<DataTableFeatures, TitleInstructionItem>[]
  >(
    () => [
      {
        accessorKey: 'name',
        header: () => <span>标题指令名称 / 模板摘要</span>,
        cell: ({ row }) => {
          const t = row.original
          return (
            <div className='max-w-[360px]'>
              <div className='font-medium text-[var(--foreground-strong)]'>
                {t.name}
              </div>
              <div className='mt-0.5 truncate font-mono text-xs text-[var(--foreground-tertiary)]'>
                {t.promptTemplate}
              </div>
            </div>
          )
        },
      },
      {
        id: 'industries',
        header: () => <span>适用行业</span>,
        cell: ({ row }) => (
          <div className='flex flex-wrap gap-1'>
            {row.original.industries.map((ind) => (
              <Badge key={ind} variant='neutral'>
                {ind}
              </Badge>
            ))}
          </div>
        ),
      },
      {
        accessorKey: 'usageCount',
        header: () => <span className='block text-end'>累计调用</span>,
        meta: { className: 'text-end font-mono tabular-nums' },
        cell: ({ row }) => (
          <span className='font-mono tabular-nums'>
            {row.original.usageCount.toLocaleString('zh-CN')} 次
          </span>
        ),
      },
      {
        id: 'enabled',
        header: () => <span>状态</span>,
        meta: { className: 'ps-6' },
        cell: ({ row }) => {
          const t = row.original
          return (
            <div className='flex items-center gap-2'>
              <Switch
                checked={t.enabled}
                onCheckedChange={(v) => {
                  upsertTitle({
                    id: t.id,
                    name: t.name,
                    promptTemplate: t.promptTemplate,
                    enabled: v,
                  })
                  appMessage.info(`已更新「${t.name}」状态`)
                }}
              />
              <StatusBadge
                tone={t.enabled ? 'success' : 'neutral'}
                label={t.enabled ? '启用' : '停用'}
              />
            </div>
          )
        },
      },
      {
        id: 'actions',
        header: () => <span className='block text-end'>操作</span>,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <div className='inline-flex items-center gap-1.5'>
            <Button
              type='button'
              variant='soft'
              size='xs'
              onClick={() => setPreviewTpl(row.original)}
            >
              <Sparkles className='size-3' />
              仿真预览
            </Button>
            <Button
              type='button'
              variant='outline'
              size='xs'
              onClick={() => openEditor(row.original)}
            >
              <Edit3 className='size-3' />
              编辑
            </Button>
          </div>
        ),
      },
    ],
    [upsertTitle]
  )

  const table = useTable({
    features: dataTableFeatures,
    data: filteredData,
    columns,
    state: { sorting, pagination, globalFilter },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    onGlobalFilterChange: setGlobalFilter,
  })

  return (
    <>
      <TopBar section='系统内容与资源' title='标题指令模板' />
      <Main>
        <DataTableFilterCard
          table={table}
          searchPlaceholder='搜索标题指令名称或变量词...'
          hasExtraFilter={pickedIndustries.length > 0}
          onResetExtra={() => setPickedIndustries([])}
          extraRight={
            <div className='flex flex-wrap items-center gap-1.5'>
              {CUSTOMER_INDUSTRIES.slice(0, 5).map((ind) => (
                <CheckableTag
                  key={ind}
                  checked={pickedIndustries.includes(ind)}
                  onCheckedChange={(on) =>
                    setPickedIndustries((prev) =>
                      on ? [...prev, ind] : prev.filter((x) => x !== ind)
                    )
                  }
                >
                  {ind}
                </CheckableTag>
              ))}
            </div>
          }
        />

        <DataTablePanel
          table={table}
          entityLabel='条标题指令'
          actions={
            <Button type='button' size='sm' onClick={() => openEditor()}>
              <Plus className='size-3.5' />
              新建标题指令
            </Button>
          }
        />
      </Main>

      {/* 新建/编辑标题指令弹窗（集成 PromptSlotEditor） */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent size='md'>
          <DialogHeader>
            <DialogTitle>
              {editing ? '编辑标题指令模板' : '新建标题指令模板'}
            </DialogTitle>
          </DialogHeader>
          <div className='space-y-4 pt-1'>
            <div className='space-y-1.5'>
              <Label className='text-xs'>模板名称</Label>
              <Input
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder='例如：B2B 决策者痛点直击型标题'
              />
            </div>

            <div className='space-y-1.5'>
              <Label className='text-xs'>适用行业标签（可多选）</Label>
              <div className='flex flex-wrap gap-1.5'>
                {CUSTOMER_INDUSTRIES.slice(0, 6).map((ind) => (
                  <CheckableTag
                    key={ind}
                    checked={formIndustries.includes(ind)}
                    onCheckedChange={(on) =>
                      setFormIndustries((prev) =>
                        on ? [...prev, ind] : prev.filter((x) => x !== ind)
                      )
                    }
                  >
                    {ind}
                  </CheckableTag>
                ))}
              </div>
            </div>

            <div className='space-y-1.5'>
              <Label className='text-xs'>
                提示词插槽模板（内置业务红线保护 &#123;地址&#125; 占位符）
              </Label>
              <PromptSlotEditor value={formPrompt} onChange={setFormPrompt} />
            </div>
          </div>

          <DialogFooter className='border-t border-[var(--row-border)] pt-3.5'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => setDialogOpen(false)}
            >
              取消
            </Button>
            <Button
              type='button'
              size='sm'
              onClick={() => {
                if (!formName.trim() || !formPrompt.trim()) {
                  appMessage.warning('请完整填写标题模板名称与提示词内容')
                  return
                }
                upsertTitle({
                  id: editing?.id,
                  name: formName.trim(),
                  industries:
                    formIndustries.length > 0 ? formIndustries : ['智能制造'],
                  promptTemplate: formPrompt.trim(),
                })
                setDialogOpen(false)
                appMessage.success('标题指令模板已保存')
              }}
            >
              保存标题指令
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 标题仿真生成预览抽屉 */}
      <Sheet
        open={Boolean(previewTpl)}
        onOpenChange={(o) => !o && setPreviewTpl(null)}
      >
        <SheetContent size='lg' className='flex flex-col'>
          {previewTpl && (
            <>
              <SheetHeader>
                <SheetTitle>
                  标题仿真生成演练 · {previewTpl.name}
                </SheetTitle>
              </SheetHeader>
              <div className='flex-1 space-y-4 overflow-y-auto p-5'>
                <div className='grid grid-cols-1 gap-3 sm:grid-cols-3'>
                  <div className='space-y-1'>
                    <Label className='text-xs'>测试 &#123;主词&#125;</Label>
                    <Input
                      size='sm'
                      value={slotMain}
                      onChange={(e) => setSlotMain(e.target.value)}
                    />
                  </div>
                  <div className='space-y-1'>
                    <Label className='text-xs'>测试 &#123;地区&#125;</Label>
                    <Input
                      size='sm'
                      value={slotRegion}
                      onChange={(e) => setSlotRegion(e.target.value)}
                    />
                  </div>
                  <div className='space-y-1'>
                    <Label className='text-xs'>测试 &#123;品牌名&#125;</Label>
                    <Input
                      size='sm'
                      value={slotBrand}
                      onChange={(e) => setSlotBrand(e.target.value)}
                    />
                  </div>
                </div>

                <Card className='space-y-2.5 p-4'>
                  <div className='text-xs font-medium text-primary'>
                    实时仿真生成 5 条候选标题效果：
                  </div>
                  {[
                    `1. ${slotRegion}企业采购必读：${slotMain}关键技术指标与漏检率实测（${slotBrand}实验室）`,
                    `2. 为什么 2027 年${slotRegion}工厂纷纷升级${slotMain}？3 组良率数据揭晓答案`,
                    `3. ${slotMain}哪家稳？拆解${slotBrand}在${slotRegion}产线改造中的回本周期模型`,
                    `4. 从人工复检到毫秒级 AI 识别：${slotRegion}${slotMain}落地验收清单`,
                    `5. 避开非标选型三大坑！${slotBrand}详解${slotMain}光学打光与算法适配要点`,
                  ].map((line) => (
                    <div
                      key={line}
                      className='rounded-[6px] border border-[var(--row-border)] bg-[var(--surface-muted)] px-3 py-2 text-[13px] text-foreground'
                    >
                      {line}
                    </div>
                  ))}
                </Card>
              </div>
              <SheetFooter>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => setPreviewTpl(null)}
                >
                  关闭预览
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}
