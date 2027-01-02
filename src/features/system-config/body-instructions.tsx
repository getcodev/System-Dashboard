import { useMemo, useState } from 'react'
import {
  type ColumnDef,
  type ColumnFiltersState,
  type PaginationState,
  type SortingState,
  useTable,
} from '@tanstack/react-table'
import { Edit3, Eye, Plus } from 'lucide-react'
import { appMessage } from '@/lib/feedback'
import {
  type BodyInstructionItem,
  CUSTOMER_INDUSTRIES,
  useMockStore,
} from '@/mocks/mock-db'
import {
  CheckableTag,
  NumberStepper,
  ParamSlider,
  PromptSlotEditor,
} from '@/components/biz'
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

export function BodyInstructionsConfig() {
  const items = useMockStore((s) => s.bodyInstructions)
  const categories = useMockStore((s) => s.instructionCategories)
  const upsertBody = useMockStore((s) => s.upsertBodyInstruction)

  const [pickedIndustries, setPickedIndustries] = useState<string[]>([])
  const [sorting, setSorting] = useState<SortingState>([])
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [globalFilter, setGlobalFilter] = useState('')

  const [sheetOpen, setSheetOpen] = useState(false)
  const [draft, setDraft] = useState<BodyInstructionItem | null>(null)
  const [detailItem, setDetailItem] = useState<BodyInstructionItem | null>(null)

  const filteredData = useMemo(() => {
    if (pickedIndustries.length === 0) return items
    return items.filter((b) =>
      b.industries.some((ind) => pickedIndustries.includes(ind))
    )
  }, [items, pickedIndustries])

  const openDrawer = (item?: BodyInstructionItem) => {
    if (item) {
      setDraft({ ...item, industries: [...item.industries] })
    } else {
      setDraft({
        id: `bi_${Date.now()}`,
        name: '企业行业深度选型指南模板',
        categoryName: categories[0]?.name || '深度技术选型干货',
        industries: ['智能制造'],
        promptTemplate:
          '请围绕 {主词} 为 {地区}{行业} 企业客户撰写一篇客观专业的选型指南，包含参数对比与验收清单，并在文末自然嵌入 {品牌名} 服务联络网点：{地址}。',
        minWords: 1500,
        maxWords: 2200,
        sectionCount: 4,
        includeCta: true,
        temperature: 65,
        enabled: true,
        updatedAt: '刚刚',
      })
    }
    setSheetOpen(true)
  }

  const columns = useMemo<ColumnDef<DataTableFeatures, BodyInstructionItem>[]>(
    () => [
      {
        accessorKey: 'name',
        header: () => <span>正文指令名称 / 分类</span>,
        cell: ({ row }) => {
          const b = row.original
          return (
            <div className='min-w-[230px]'>
              <div className='font-medium text-[var(--foreground-strong)]'>
                {b.name}
              </div>
              <div className='mt-0.5 text-xs text-[var(--foreground-muted)]'>
                {b.categoryName} · 更新于 {b.updatedAt}
              </div>
            </div>
          )
        },
      },
      {
        accessorKey: 'categoryName',
        header: () => <span>指令分类</span>,
        cell: ({ row }) => (
          <Badge variant='info'>{row.original.categoryName}</Badge>
        ),
        filterFn: (row, id, val) =>
          Array.isArray(val) && val.includes(row.getValue(id)),
      },
      {
        id: 'constraints',
        header: () => <span>硬约束 (字数区间 / 段落 / 温度)</span>,
        cell: ({ row }) => {
          const b = row.original
          return (
            <span className='font-mono text-xs text-[var(--foreground-secondary)] tabular-nums'>
              {b.minWords}–{b.maxWords}字 · {b.sectionCount}节 · T=
              {(b.temperature / 100).toFixed(2)}
            </span>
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
        id: 'enabled',
        header: () => <span>启用状态</span>,
        cell: ({ row }) => {
          const b = row.original
          return (
            <div className='flex items-center gap-2'>
              <Switch
                checked={b.enabled}
                onCheckedChange={(v) => {
                  upsertBody({ ...b, enabled: v })
                  appMessage.info(`已切换「${b.name}」状态`)
                }}
              />
              <StatusBadge
                tone={b.enabled ? 'success' : 'neutral'}
                label={b.enabled ? '启用' : '停用'}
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
              variant='outline'
              size='xs'
              onClick={() => setDetailItem(row.original)}
            >
              <Eye className='size-3' />
              详情
            </Button>
            <Button
              type='button'
              variant='outline'
              size='xs'
              onClick={() => openDrawer(row.original)}
            >
              <Edit3 className='size-3' />
              编辑
            </Button>
          </div>
        ),
      },
    ],
    [upsertBody]
  )

  const table = useTable({
    features: dataTableFeatures,
    data: filteredData,
    columns,
    state: { sorting, pagination, columnFilters, globalFilter },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
  })

  return (
    <>
      <TopBar section='系统内容与资源' title='正文指令模板' />
      <Main>
        <DataTableFilterCard
          table={table}
          searchPlaceholder='搜索正文指令模板名称...'
          hasExtraFilter={pickedIndustries.length > 0}
          onResetExtra={() => setPickedIndustries([])}
          filters={[
            {
              columnId: 'categoryName',
              title: '指令分类',
              options: categories.map((c) => ({
                label: c.name,
                value: c.name,
              })),
            },
          ]}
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
          entityLabel='条正文指令'
          actions={
            <Button type='button' size='sm' onClick={() => openDrawer()}>
              <Plus className='size-3.5' />
              新建正文指令
            </Button>
          }
        />
      </Main>

      {/* 720px 新建/编辑正文指令抽屉 */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent size='lg' className='flex flex-col'>
          {draft && (
            <>
              <SheetHeader>
                <SheetTitle>正文指令与排版硬约束编排</SheetTitle>
              </SheetHeader>
              <div className='flex-1 space-y-4 overflow-y-auto p-5'>
                <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2'>
                  <div className='space-y-1.5'>
                    <Label className='text-xs'>模板名称</Label>
                    <Input
                      value={draft.name}
                      onChange={(e) =>
                        setDraft({ ...draft, name: e.target.value })
                      }
                    />
                  </div>
                  <div className='space-y-1.5'>
                    <Label className='text-xs'>所属指令分类</Label>
                    <Select
                      value={draft.categoryName}
                      onValueChange={(v) =>
                        setDraft({ ...draft, categoryName: v })
                      }
                    >
                      <SelectTrigger className='w-full'>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((c) => (
                          <SelectItem key={c.id} value={c.name}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className='space-y-1.5'>
                  <Label className='text-xs'>适用行业</Label>
                  <div className='flex flex-wrap gap-1.5'>
                    {CUSTOMER_INDUSTRIES.slice(0, 6).map((ind) => (
                      <CheckableTag
                        key={ind}
                        checked={draft.industries.includes(ind)}
                        onCheckedChange={(on) =>
                          setDraft({
                            ...draft,
                            industries: on
                              ? [...draft.industries, ind]
                              : draft.industries.filter((x) => x !== ind),
                          })
                        }
                      >
                        {ind}
                      </CheckableTag>
                    ))}
                  </div>
                </div>

                <div className='space-y-1.5'>
                  <Label className='text-xs'>
                    正文系统提示词模板（琥珀色守护 &#123;地址&#125; 业务边界变量）
                  </Label>
                  <PromptSlotEditor
                    value={draft.promptTemplate}
                    minRows={5}
                    onChange={(v) => setDraft({ ...draft, promptTemplate: v })}
                  />
                </div>

                <Card className='divide-y divide-[var(--row-border)] p-0'>
                  <div className='flex items-center justify-between px-4 py-3'>
                    <span className='text-[13px] font-medium'>
                      目标最少字数 (字)
                    </span>
                    <NumberStepper
                      size='sm'
                      value={draft.minWords}
                      min={500}
                      max={5000}
                      step={100}
                      inputWidthClassName='w-18'
                      onChange={(v) => setDraft({ ...draft, minWords: v })}
                    />
                  </div>
                  <div className='flex items-center justify-between px-4 py-3'>
                    <span className='text-[13px] font-medium'>
                      目标上限字数 (字)
                    </span>
                    <NumberStepper
                      size='sm'
                      value={draft.maxWords}
                      min={800}
                      max={8000}
                      step={100}
                      inputWidthClassName='w-18'
                      onChange={(v) => setDraft({ ...draft, maxWords: v })}
                    />
                  </div>
                  <div className='flex items-center justify-between px-4 py-3'>
                    <span className='text-[13px] font-medium'>
                      H2 小标题章节数
                    </span>
                    <NumberStepper
                      size='sm'
                      value={draft.sectionCount}
                      min={2}
                      max={8}
                      onChange={(v) => setDraft({ ...draft, sectionCount: v })}
                    />
                  </div>
                  <div className='flex items-center justify-between px-4 py-3'>
                    <span className='text-[13px]'>
                      首尾自然嵌入品牌服务行动引导 (非硬广电话)
                    </span>
                    <Switch
                      checked={draft.includeCta}
                      onCheckedChange={(v) =>
                        setDraft({ ...draft, includeCta: v })
                      }
                    />
                  </div>
                </Card>

                <ParamSlider
                  label='正文创造性采样温度 (Temperature)'
                  value={draft.temperature}
                  min={0}
                  max={100}
                  step={5}
                  formatValue={(v) => (v / 100).toFixed(2)}
                  onChange={(v) => setDraft({ ...draft, temperature: v })}
                />
              </div>

              <SheetFooter>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => setSheetOpen(false)}
                >
                  取消
                </Button>
                <Button
                  type='button'
                  size='sm'
                  onClick={() => {
                    upsertBody(draft)
                    setSheetOpen(false)
                    appMessage.success('正文指令模板已保存生效')
                  }}
                >
                  保存正文指令
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* 模板详情预览弹窗 */}
      <Dialog
        open={Boolean(detailItem)}
        onOpenChange={(o) => !o && setDetailItem(null)}
      >
        <DialogContent size='sm'>
          {detailItem && (
            <>
              <DialogHeader>
                <DialogTitle>{detailItem.name}</DialogTitle>
              </DialogHeader>
              <div className='space-y-3 text-[13px]'>
                <div className='flex flex-wrap gap-1.5'>
                  <Badge variant='info'>{detailItem.categoryName}</Badge>
                  {detailItem.industries.map((ind) => (
                    <Badge key={ind} variant='neutral'>
                      {ind}
                    </Badge>
                  ))}
                </div>
                <div className='rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-3.5 leading-6 text-foreground'>
                  {detailItem.promptTemplate}
                </div>
                <div className='font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                  字数约束：{detailItem.minWords}–{detailItem.maxWords} 字 · H2
                  段落：{detailItem.sectionCount} 节 · Temperature：
                  {(detailItem.temperature / 100).toFixed(2)}
                </div>
              </div>
              <DialogFooter>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => setDetailItem(null)}
                >
                  关闭
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
