import { useMemo, useState } from 'react'
import {
  type ColumnDef,
  type PaginationState,
  type SortingState,
  useTable,
} from '@tanstack/react-table'
import { Edit3, Plus, Trash2 } from 'lucide-react'
import { appMessage } from '@/lib/feedback'
import {
  type InstructionCategoryItem,
  useMockStore,
} from '@/mocks/mock-db'
import { NumberStepper } from '@/components/biz'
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
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popconfirm } from '@/components/ui/popconfirm'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'

export function InstructionCategoriesConfig() {
  const categories = useMockStore((s) => s.instructionCategories)
  const upsertCategory = useMockStore((s) => s.upsertInstructionCategory)
  const deleteCategory = useMockStore((s) => s.deleteInstructionCategory)

  const [sorting, setSorting] = useState<SortingState>([])
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const [globalFilter, setGlobalFilter] = useState('')

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<InstructionCategoryItem | null>(null)
  const [name, setName] = useState('')
  const [scene, setScene] =
    useState<InstructionCategoryItem['scene']>('标题与正文通用')
  const [sort, setSort] = useState(10)

  const openModal = (item?: InstructionCategoryItem) => {
    if (item) {
      setEditing(item)
      setName(item.name)
      setScene(item.scene)
      setSort(item.sort)
    } else {
      setEditing(null)
      setName('')
      setScene('标题与正文通用')
      setSort((categories.length + 1) * 10)
    }
    setDialogOpen(true)
  }

  const columns = useMemo<
    ColumnDef<DataTableFeatures, InstructionCategoryItem>[]
  >(
    () => [
      {
        accessorKey: 'name',
        header: () => <span>分类名称</span>,
        cell: ({ row }) => (
          <span className='font-medium text-[var(--foreground-strong)]'>
            {row.original.name}
          </span>
        ),
      },
      {
        accessorKey: 'scene',
        header: () => <span>适用指令场景</span>,
        cell: ({ row }) => <Badge variant='info'>{row.original.scene}</Badge>,
      },
      {
        accessorKey: 'templateCount',
        header: () => <span className='block text-end'>关联模板数</span>,
        meta: { className: 'text-end font-mono tabular-nums' },
        cell: ({ row }) => (
          <span className='font-mono tabular-nums'>
            {row.original.templateCount} 个
          </span>
        ),
      },
      {
        accessorKey: 'sort',
        header: () => <span>排序权重</span>,
        meta: { className: 'ps-6' },
        cell: ({ row }) => (
          <NumberStepper
            size='xs'
            value={row.original.sort}
            min={1}
            max={999}
            step={10}
            onChange={(v) =>
              upsertCategory({
                id: row.original.id,
                name: row.original.name,
                sort: v,
              })
            }
          />
        ),
      },
      {
        id: 'enabled',
        header: () => <span>启用状态</span>,
        cell: ({ row }) => {
          const c = row.original
          return (
            <div className='flex items-center gap-2'>
              <Switch
                checked={c.enabled}
                onCheckedChange={(v) => {
                  upsertCategory({ id: c.id, name: c.name, enabled: v })
                  appMessage.info(`已更新分类「${c.name}」启用状态`)
                }}
              />
              <StatusBadge
                tone={c.enabled ? 'success' : 'neutral'}
                label={c.enabled ? '启用' : '停用'}
              />
            </div>
          )
        },
      },
      {
        id: 'actions',
        header: () => <span className='block text-end'>操作</span>,
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const c = row.original
          return (
            <div className='inline-flex items-center gap-1.5'>
              <Button
                type='button'
                variant='outline'
                size='xs'
                onClick={() => openModal(c)}
              >
                <Edit3 className='size-3' />
                编辑
              </Button>
              <Popconfirm
                title={`确认删除分类「${c.name}」？`}
                variant='destructive'
                onConfirm={() => {
                  deleteCategory(c.id)
                  appMessage.success('已删除该指令分类')
                }}
              >
                <Button type='button' variant='danger-soft' size='xs'>
                  <Trash2 className='size-3' />
                </Button>
              </Popconfirm>
            </div>
          )
        },
      },
    ],
    [deleteCategory, upsertCategory]
  )

  const table = useTable({
    features: dataTableFeatures,
    data: categories,
    columns,
    state: { sorting, pagination, globalFilter },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    onGlobalFilterChange: setGlobalFilter,
  })

  return (
    <>
      <TopBar section='系统内容与资源' title='文章指令分类' />
      <Main>
        <DataTableFilterCard
          table={table}
          searchPlaceholder='搜索指令分类名称或适用场景...'
        />
        <DataTablePanel
          table={table}
          entityLabel='个指令分类'
          actions={
            <Button type='button' size='sm' onClick={() => openModal()}>
              <Plus className='size-3.5' />
              新建指令分类
            </Button>
          }
        />
      </Main>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>
              {editing ? '编辑文章指令分类' : '新建文章指令分类'}
            </DialogTitle>
          </DialogHeader>
          <div className='space-y-3.5 pt-1'>
            <div className='space-y-1.5'>
              <Label className='text-xs'>分类名称</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder='例如：深度技术选型干货'
              />
            </div>
            <div className='space-y-1.5'>
              <Label className='text-xs'>适用范围</Label>
              <Select
                value={scene}
                onValueChange={(v) =>
                  setScene(v as InstructionCategoryItem['scene'])
                }
              >
                <SelectTrigger className='w-full'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='标题与正文通用'>
                    标题与正文通用
                  </SelectItem>
                  <SelectItem value='仅标题生成'>仅标题生成</SelectItem>
                  <SelectItem value='仅正文生成'>仅正文生成</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className='flex items-center justify-between'>
              <Label className='text-xs'>展示排序</Label>
              <NumberStepper
                size='sm'
                value={sort}
                min={1}
                max={999}
                step={10}
                onChange={setSort}
              />
            </div>
          </div>
          <DialogFooter>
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
                if (!name.trim()) return
                upsertCategory({
                  id: editing?.id,
                  name: name.trim(),
                  scene,
                  sort,
                })
                setDialogOpen(false)
                appMessage.success('文章指令分类已保存')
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
