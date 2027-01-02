import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  type ColumnDef,
  type ColumnFiltersState,
  type ColumnVisibilityState,
  type PaginationState,
  type SortingState,
  useTable,
} from '@tanstack/react-table'
import { Database, Edit3, Plus, Trash2 } from 'lucide-react'
import { appMessage } from '@/lib/feedback'
import { type ProductItem, useMockStore } from '@/mocks/mock-db'
import { NumberStepper } from '@/components/biz'
import {
  DataTableColumnHeader,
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popconfirm } from '@/components/ui/popconfirm'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

export function ProductsManagement() {
  const products = useMockStore((s) => s.products)
  const upsertProduct = useMockStore((s) => s.upsertProduct)
  const toggleProduct = useMockStore((s) => s.toggleProduct)
  const deleteProduct = useMockStore((s) => s.deleteProduct)

  const [sorting, setSorting] = useState<SortingState>([])
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] =
    useState<ColumnVisibilityState>({})
  const [globalFilter, setGlobalFilter] = useState('')

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<ProductItem | null>(null)
  const [formCode, setFormCode] = useState('')
  const [formName, setFormName] = useState('')
  const [formGroup, setFormGroup] = useState('核心 SaaS 主线')
  const [formSort, setFormSort] = useState(10)
  const [formDesc, setFormDesc] = useState('')

  const openEditor = (item?: ProductItem) => {
    if (item) {
      setEditing(item)
      setFormCode(item.code)
      setFormName(item.name)
      setFormGroup(item.groupName)
      setFormSort(item.sort)
      setFormDesc(item.description)
    } else {
      setEditing(null)
      setFormCode('')
      setFormName('')
      setFormGroup('增值产品线')
      setFormSort((products.length + 1) * 10)
      setFormDesc('')
    }
    setDialogOpen(true)
  }

  const handleSave = () => {
    if (!formName.trim() || !formCode.trim()) {
      appMessage.warning('请填写产品名称与唯一产品编码')
      return
    }
    upsertProduct({
      id: editing?.id,
      code: formCode.trim(),
      name: formName.trim(),
      groupName: formGroup.trim() || '增值产品线',
      sort: formSort,
      description: formDesc.trim(),
    })
    setDialogOpen(false)
    appMessage.success(editing ? '产品线信息已更新' : '新产品线已创建')
  }

  const columns = useMemo<ColumnDef<DataTableFeatures, ProductItem>[]>(
    () => [
      {
        accessorKey: 'name',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='产品名称 / 编码' />
        ),
        cell: ({ row }) => {
          const p = row.original
          return (
            <div className='min-w-[220px]'>
              <div className='font-medium text-[var(--foreground-strong)]'>
                {p.name}
              </div>
              <div className='mt-0.5 flex items-center gap-2 text-xs text-[var(--foreground-muted)]'>
                <span className='font-mono'>{p.code}</span>
                <span>· {p.groupName}</span>
              </div>
            </div>
          )
        },
      },
      {
        accessorKey: 'totalPlans',
        header: () => <span>关联套餐 (启用/总数)</span>,
        cell: ({ row }) => {
          const p = row.original
          return (
            <div className='flex items-center gap-2'>
              <Badge variant={p.enabledPlans > 0 ? 'primary' : 'neutral'}>
                <span className='font-mono tabular-nums'>
                  {p.enabledPlans} / {p.totalPlans}
                </span>{' '}
                套
              </Badge>
            </div>
          )
        },
      },
      {
        accessorKey: 'activeCustomers',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title='在用客户数'
            align='right'
          />
        ),
        meta: { className: 'text-end font-mono tabular-nums w-[124px]' },
        cell: ({ row }) => (
          <span className='font-mono font-medium text-foreground tabular-nums'>
            {row.original.activeCustomers.toLocaleString('zh-CN')} 户
          </span>
        ),
      },
      {
        accessorKey: 'sort',
        header: () => <span>排序</span>,
        meta: { className: 'ps-6 font-mono tabular-nums' },
        cell: ({ row }) => (
          <span className='font-mono text-xs text-[var(--foreground-secondary)] tabular-nums'>
            {row.original.sort}
          </span>
        ),
      },
      {
        id: 'status',
        accessorFn: (r) => (r.enabled ? 'enabled' : 'disabled'),
        header: () => <span>售卖状态</span>,
        cell: ({ row }) => {
          const p = row.original
          return (
            <div className='flex items-center gap-2'>
              <Switch
                checked={p.enabled}
                onCheckedChange={() => {
                  toggleProduct(p.id)
                  appMessage.success(
                    `已${p.enabled ? '下架' : '上架'}产品「${p.name}」`
                  )
                }}
              />
              <StatusBadge
                tone={p.enabled ? 'success' : 'neutral'}
                label={p.enabled ? '在售中' : '已下架'}
              />
            </div>
          )
        },
      },
      {
        accessorKey: 'updatedAt',
        header: () => <span>最近更新</span>,
        cell: ({ row }) => (
          <span className='font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
            {row.original.updatedAt}
          </span>
        ),
      },
      {
        id: 'actions',
        header: () => <span className='block text-end'>操作</span>,
        meta: {
          className:
            'sticky end-0 z-[1] bg-[var(--surface)] text-end shadow-[-1px_0_0_var(--row-border)]',
          thClassName:
            'sticky end-0 z-[2] bg-[var(--surface-muted)] text-end shadow-[-1px_0_0_var(--surface-border)]',
        },
        cell: ({ row }) => {
          const p = row.original
          const blockedDelete = p.activeCustomers > 0 || p.totalPlans > 0
          return (
            <div className='inline-flex items-center justify-end gap-1.5'>
              <Button variant='soft' size='xs' asChild>
                <Link
                  to={'/business/plans' as never}
                  search={{ productId: p.id } as never}
                >
                  <Database className='size-3' />
                  套餐配置
                </Link>
              </Button>
              <Button
                type='button'
                variant='outline'
                size='xs'
                onClick={() => openEditor(p)}
              >
                <Edit3 className='size-3' />
                编辑
              </Button>

              {blockedDelete ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span tabIndex={0} className='inline-flex'>
                      <Button
                        type='button'
                        variant='outline'
                        size='xs'
                        disabled
                      >
                        <Trash2 className='size-3' />
                      </Button>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side='left'>
                    存在 {p.activeCustomers} 家在用客户或 {p.totalPlans}{' '}
                    个下挂套餐，禁止物理删除，仅可下架停售
                  </TooltipContent>
                </Tooltip>
              ) : (
                <Popconfirm
                  title={`确认删除空白产品「${p.name}」？`}
                  description='该产品尚无下挂套餐与在用客户，删除后不可恢复。'
                  variant='destructive'
                  onConfirm={() => {
                    if (deleteProduct(p.id)) {
                      appMessage.success(`已删除产品「${p.name}」`)
                    }
                  }}
                >
                  <Button type='button' variant='danger-soft' size='xs'>
                    <Trash2 className='size-3' />
                  </Button>
                </Popconfirm>
              )}
            </div>
          )
        },
      },
    ],
    [deleteProduct, toggleProduct]
  )

  const table = useTable({
    features: dataTableFeatures,
    data: products,
    columns,
    state: {
      sorting,
      pagination,
      columnFilters,
      columnVisibility,
      globalFilter,
    },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onGlobalFilterChange: setGlobalFilter,
  })

  const statusTabs = useMemo(
    () => [
      { value: 'all', label: '全部产品', count: products.length },
      {
        value: 'enabled',
        label: '在售中',
        count: products.filter((p) => p.enabled).length,
        dotColor: 'var(--success)',
      },
      {
        value: 'disabled',
        label: '已下架',
        count: products.filter((p) => !p.enabled).length,
        dotColor: 'var(--g-400)',
      },
    ],
    [products]
  )

  return (
    <>
      <TopBar section='业务与商业化' title='产品管理' />
      <Main>
        <DataTableFilterCard
          table={table}
          searchPlaceholder='搜索产品名称、编码或产品组...'
          statusTabs={{ columnId: 'status', options: statusTabs }}
        />

        <DataTablePanel
          table={table}
          entityLabel='条产品线'
          actions={
            <Button type='button' size='sm' onClick={() => openEditor()}>
              <Plus className='size-3.5' />
              新建产品线
            </Button>
          }
        />
      </Main>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>
              {editing ? '编辑商业化产品线' : '新建商业化产品线'}
            </DialogTitle>
            <DialogDescription>
              产品编码创建后将用于套餐订阅契约与客户端 Realm 鉴权标识。
            </DialogDescription>
          </DialogHeader>

          <div className='space-y-3.5 pt-1'>
            <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-center'>
              <Label className='text-[13px] font-normal text-[var(--foreground-secondary)]'>
                产品名称 <span className='text-[var(--danger-fg)]'>*</span>
              </Label>
              <Input
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder='例如：星辰发全矩阵智能营销系统'
              />
            </div>

            <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-center'>
              <Label className='text-[13px] font-normal text-[var(--foreground-secondary)]'>
                产品编码 <span className='text-[var(--danger-fg)]'>*</span>
              </Label>
              <Input
                value={formCode}
                disabled={Boolean(editing)}
                onChange={(e) => setFormCode(e.target.value)}
                placeholder='例如：getfa_enterprise_v3'
                className='font-mono'
              />
            </div>

            <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-center'>
              <Label className='text-[13px] font-normal text-[var(--foreground-secondary)]'>
                所属产品组
              </Label>
              <Input
                value={formGroup}
                onChange={(e) => setFormGroup(e.target.value)}
              />
            </div>

            <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-center'>
              <Label className='text-[13px] font-normal text-[var(--foreground-secondary)]'>
                展示排序
              </Label>
              <div>
                <NumberStepper
                  value={formSort}
                  min={1}
                  max={999}
                  step={10}
                  onChange={setFormSort}
                />
              </div>
            </div>

            <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-start'>
              <Label className='pt-2 text-[13px] font-normal text-[var(--foreground-secondary)]'>
                产品说明
              </Label>
              <Textarea
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                placeholder='简述该产品线面向的商业化定位...'
              />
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
            <Button type='button' size='sm' onClick={handleSave}>
              保存产品
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
