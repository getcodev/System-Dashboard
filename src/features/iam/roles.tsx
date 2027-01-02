import { useMemo, useState } from 'react'
import {
  type ColumnDef,
  type PaginationState,
  type SortingState,
  useTable,
} from '@tanstack/react-table'
import { Edit3, KeyRound, Lock, Plus } from 'lucide-react'
import { appMessage } from '@/lib/feedback'
import { type RoleItem, useMockStore } from '@/mocks/mock-db'
import { PermissionTree } from '@/components/biz'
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
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Textarea } from '@/components/ui/textarea'

export function RolesGovernance() {
  const roles = useMockStore((s) => s.roles)
  const upsertRole = useMockStore((s) => s.upsertRole)

  const [sorting, setSorting] = useState<SortingState>([])
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const [globalFilter, setGlobalFilter] = useState('')

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<RoleItem | null>(null)
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [remark, setRemark] = useState('')

  // 角色权限树抽屉
  const [permRole, setPermRole] = useState<RoleItem | null>(null)
  const [permIds, setPermIds] = useState<string[]>([])

  const openRoleDialog = (role?: RoleItem) => {
    if (role) {
      setEditing(role)
      setName(role.name)
      setCode(role.code)
      setRemark(role.remark)
    } else {
      setEditing(null)
      setName('')
      setCode('')
      setRemark('')
    }
    setDialogOpen(true)
  }

  const columns = useMemo<ColumnDef<DataTableFeatures, RoleItem>[]>(
    () => [
      {
        accessorKey: 'name',
        header: () => <span>角色名称 / 编码</span>,
        cell: ({ row }) => {
          const r = row.original
          return (
            <div>
              <div className='flex items-center gap-1.5'>
                <span className='font-medium text-[var(--foreground-strong)]'>
                  {r.name}
                </span>
                {r.isSuperAdmin && (
                  <Badge variant='primary'>
                    <Lock className='me-0.5 size-2.5' />
                    全选只读保护
                  </Badge>
                )}
              </div>
              <div className='font-mono text-xs text-[var(--foreground-muted)]'>
                {r.code}
              </div>
            </div>
          )
        },
      },
      {
        accessorKey: 'adminCount',
        header: () => <span className='block text-end'>关联管理员</span>,
        meta: { className: 'text-end font-mono tabular-nums' },
        cell: ({ row }) => (
          <span className='font-mono tabular-nums'>
            {row.original.adminCount} 人
          </span>
        ),
      },
      {
        id: 'permCount',
        header: () => <span className='block text-end'>已授权限节点</span>,
        meta: { className: 'ps-6 text-end font-mono tabular-nums' },
        cell: ({ row }) => (
          <span className='font-mono text-primary tabular-nums'>
            {row.original.permIds.length} 项
          </span>
        ),
      },
      {
        accessorKey: 'remark',
        header: () => <span>职责说明</span>,
        meta: { className: 'ps-6' },
        cell: ({ row }) => (
          <span className='max-w-[280px] truncate text-xs text-[var(--foreground-tertiary)]'>
            {row.original.remark}
          </span>
        ),
      },
      {
        id: 'status',
        header: () => <span>状态</span>,
        cell: () => <StatusBadge tone='success' label='生效中' />,
      },
      {
        id: 'actions',
        header: () => <span className='block text-end'>操作</span>,
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const r = row.original
          return (
            <div className='inline-flex items-center gap-1.5'>
              <Button
                type='button'
                variant='soft'
                size='xs'
                onClick={() => {
                  setPermRole(r)
                  setPermIds([...r.permIds])
                }}
              >
                <KeyRound className='size-3' />
                {r.isSuperAdmin ? '查看全量矩阵' : '分配权限矩阵'}
              </Button>
              {!r.isSuperAdmin && (
                <Button
                  type='button'
                  variant='outline'
                  size='xs'
                  onClick={() => openRoleDialog(r)}
                >
                  <Edit3 className='size-3' />
                  编辑
                </Button>
              )}
            </div>
          )
        },
      },
    ],
    []
  )

  const table = useTable({
    features: dataTableFeatures,
    data: roles,
    columns,
    state: { sorting, pagination, globalFilter },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    onGlobalFilterChange: setGlobalFilter,
  })

  return (
    <>
      <TopBar section='权限与超管治理' title='角色管理' />
      <Main>
        <DataTableFilterCard
          table={table}
          searchPlaceholder='搜索角色名称、编码或职责说明...'
        />
        <DataTablePanel
          table={table}
          entityLabel='个治理角色'
          actions={
            <Button type='button' size='sm' onClick={() => openRoleDialog()}>
              <Plus className='size-3.5' />
              新建角色
            </Button>
          }
        />
      </Main>

      {/* 新建/编辑角色弹窗 */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>{editing ? '编辑角色' : '新建 RBAC 角色'}</DialogTitle>
          </DialogHeader>
          <div className='space-y-3.5 pt-1'>
            <div className='space-y-1.5'>
              <Label className='text-xs'>角色名称</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder='例如：内容审核专员'
              />
            </div>
            <div className='space-y-1.5'>
              <Label className='text-xs'>角色唯一编码</Label>
              <Input
                value={code}
                disabled={Boolean(editing)}
                onChange={(e) => setCode(e.target.value)}
                placeholder='例如：content_reviewer'
                className='font-mono'
              />
            </div>
            <div className='space-y-1.5'>
              <Label className='text-xs'>职责备注</Label>
              <Textarea
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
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
                if (!name.trim() || !code.trim()) return
                upsertRole({
                  id: editing?.id,
                  name: name.trim(),
                  code: code.trim(),
                  remark: remark.trim(),
                })
                setDialogOpen(false)
                appMessage.success('角色信息已保存')
              }}
            >
              保存角色
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 720px 角色三级级联权限树抽屉 */}
      <Sheet
        open={Boolean(permRole)}
        onOpenChange={(o) => !o && setPermRole(null)}
      >
        <SheetContent size='lg' className='flex flex-col'>
          {permRole && (
            <>
              <SheetHeader>
                <SheetTitle>
                  角色权限矩阵分配 · {permRole.name} ({permRole.code})
                </SheetTitle>
              </SheetHeader>
              <div className='flex-1 space-y-3 overflow-y-auto p-5'>
                {permRole.isSuperAdmin && (
                  <div className='rounded-[8px] border border-[var(--primary-light-8)] bg-[var(--primary-subtle)] px-3.5 py-2.5 text-xs text-primary'>
                    super_admin 为系统最高根角色，全量菜单与 system:*:* 按钮节点处于只读保护状态。
                  </div>
                )}
                <PermissionTree
                  value={permIds}
                  onChange={setPermIds}
                  readOnly={Boolean(permRole.isSuperAdmin)}
                />
              </div>
              <SheetFooter>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => setPermRole(null)}
                >
                  关闭
                </Button>
                {!permRole.isSuperAdmin && (
                  <Button
                    type='button'
                    size='sm'
                    onClick={() => {
                      upsertRole({
                        id: permRole.id,
                        name: permRole.name,
                        code: permRole.code,
                        permIds,
                      })
                      setPermRole(null)
                      appMessage.success(
                        `角色「${permRole.name}」权限树已更新`
                      )
                    }}
                  >
                    保存角色权限
                  </Button>
                )}
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}
