import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { type ColumnDef, useTable } from '@tanstack/react-table'
import {
  Ban,
  ChevronDown,
  ChevronRight,
  Copy,
  Edit3,
  FileSearch,
  KeyRound,
  Lock,
  MoreHorizontal,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import {
  type AdminPermissionMenuNode,
  type AdminPermissionsDetail,
  type OperationLogDetailItem,
  type OperationLogListItem,
  type SystemAdminItem,
  type SystemRoleItem,
} from '@/contracts/admin-dto'
import { appMessage, copyToClipboard } from '@/lib/feedback'
import {
  extractAvatarChar,
  formatDateTime,
  formatRelativeTime,
  formatShortDate,
} from '@/lib/formatters'
import {
  iamAdminService,
  notifyAdminError,
  useAdminSession,
  useHasAdminPerm,
} from '@/services/admin'
import {
  CodeViewer,
  PermissionTree,
  type PermissionNode,
} from '@/components/biz'
import {
  DataTableColumnHeader,
  DataTableFacetedFilter,
  type DataTableFeatures,
  dataTableFeatures,
  DataTableFilterCard,
  DataTablePanel,
} from '@/components/data-table'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { PasswordInput } from '@/components/password-input'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { StatusIcon } from '@/components/ui/status-icon'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

function toPermissionTreeNodes(
  nodes: AdminPermissionMenuNode[]
): PermissionNode[] {
  return nodes.map((n) => ({
    id: String(n.id),
    label: n.title,
    code: n.permission || undefined,
    children:
      n.children.length > 0 ? toPermissionTreeNodes(n.children) : undefined,
  }))
}

const MODULE_LABELS: Record<string, string> = {
  users: '客户管理',
  membership: '会员权益',
  credits: '算力账本',
  authentication: '实名审核',
  operations: '运营统计',
  platform_model: '大模型池',
  platform_storage: '全局存储',
  iam: '权限安全',
}

interface FlatMenuRow {
  id: number
  title: string
  type: 1 | 2 | 3
  path: string | null
  permission: string | null
  sort: number
  depth: number
  hasChildren: boolean
}

export function IamSecurityHub() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/iam/' })
  const session = useAdminSession()

  const canUpdateAdmin = useHasAdminPerm('system:admin:update')
  const canDeleteAdmin = useHasAdminPerm('system:admin:delete')
  const canAssignRole = useHasAdminPerm('system:role:assign')

  const activeTab = search.tab || 'admins'

  const [admins, setAdmins] = useState<SystemAdminItem[]>([])
  const [roles, setRoles] = useState<SystemRoleItem[]>([])
  const [menuTree, setMenuTree] = useState<AdminPermissionMenuNode[]>([])
  const [opLogs, setOpLogs] = useState<OperationLogListItem[]>([])

  // Tab 1: Admin Create / Edit Modal
  const [admModalOpen, setAdmModalOpen] = useState(false)
  const [editingAdm, setEditingAdm] = useState<SystemAdminItem | null>(null)
  const [admUsername, setAdmUsername] = useState('')
  const [admPhone, setAdmPhone] = useState('')
  const [admPassword, setAdmPassword] = useState('')
  const [admStatus, setAdmStatus] = useState<'enabled' | 'disabled'>('enabled')
  const [admRoleIds, setAdmRoleIds] = useState<number[]>([2])

  // Tab 1: Individual Permission Override Diff Modal
  const [permDetail, setPermDetail] = useState<AdminPermissionsDetail | null>(
    null
  )
  const [permDraftIds, setPermDraftIds] = useState<string[]>([])

  // Tab 2: Role Create / Edit Modal & Role Menu Matrix Sheet
  const [roleModalOpen, setRoleModalOpen] = useState(false)
  const [editingRole, setEditingRole] = useState<SystemRoleItem | null>(null)
  const [rlName, setRlName] = useState('')
  const [rlCode, setRlCode] = useState('')
  const [rlRemark, setRlRemark] = useState('')

  const [roleMenuTarget, setRoleMenuTarget] = useState<{
    role: SystemRoleItem
    tree: AdminPermissionMenuNode[]
  } | null>(null)
  const [roleMenuIds, setRoleMenuIds] = useState<string[]>([])

  // Tab 3: Read-only Menu Tree expand/collapse state
  const [collapsedMenuIds, setCollapsedMenuIds] = useState<
    Record<number, boolean>
  >({})

  // Tab 4: 420px Operation Log JSON Payload Sheet
  const [logDetail, setLogDetail] = useState<OperationLogDetailItem | null>(
    null
  )

  const loadAll = useCallback(async () => {
    try {
      const [admList, rlList, mTree, lgRes] = await Promise.all([
        iamAdminService.listAdmins(),
        iamAdminService.listRoles(),
        iamAdminService.getReadOnlyMenuTree(),
        iamAdminService.listOperationLogs({ page: 1, pageSize: 120 }),
      ])
      setAdmins(admList)
      setRoles(rlList)
      setMenuTree(mTree)
      setOpLogs(lgRes.list)
    } catch (err) {
      notifyAdminError(err, '加载超管权限与审计数据失败')
    }
  }, [])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  const activeSuperCount = useMemo(
    () =>
      admins.filter((a) => a.isSuperAdmin && a.status === 'enabled').length,
    [admins]
  )

  const openAdminModal = useCallback(
    (adm?: SystemAdminItem) => {
      if (adm) {
        setEditingAdm(adm)
        setAdmUsername(adm.username)
        setAdmPhone(adm.phone || '')
        setAdmPassword('')
        setAdmStatus(adm.status)
        setAdmRoleIds(adm.roles.map((r) => r.id))
      } else {
        setEditingAdm(null)
        setAdmUsername('')
        setAdmPhone('')
        setAdmPassword('Admin@2027')
        setAdmStatus('enabled')
        setAdmRoleIds([roles[1]?.id || 2])
      }
      setAdmModalOpen(true)
    },
    [roles]
  )

  const openAdminPermModal = useCallback(async (adm: SystemAdminItem) => {
    try {
      const res = await iamAdminService.getAdminPermissions(adm.id)
      setPermDetail(res)
      setPermDraftIds(res.effectiveMenuIds.map(String))
    } catch (err) {
      notifyAdminError(err, '读取个体权限矩阵失败')
    }
  }, [])

  /* ==================== Tab 1: 系统管理员 7 列单行化 ==================== */
  const adminColumns = useMemo<ColumnDef<DataTableFeatures, SystemAdminItem>[]>(
    () => [
      {
        id: 'adminEntity',
        accessorFn: (r) =>
          `${r.username} ${r.phone || ''} ${r.roles.map((x) => x.name).join(' ')}`,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='管理员 / 手机号' />
        ),
        cell: ({ row }) => {
          const adm = row.original
          const isSelf = adm.id === session.id
          return (
            <div className='flex max-w-[260px] min-w-[204px] items-center gap-2.5'>
              <span className='grid size-8 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
                {extractAvatarChar(adm.username, '管')}
              </span>
              <div className='flex min-w-0 flex-col gap-0.5'>
                <div className='flex items-center gap-1.5'>
                  <span className='truncate font-mono text-[14px] leading-5 font-medium text-foreground'>
                    {adm.username}
                  </span>
                  {isSelf && (
                    <span className='shrink-0 rounded-[4px] bg-[var(--primary-subtle)] px-1.5 py-0.5 text-[11px] leading-none text-primary'>
                      当前登录
                    </span>
                  )}
                </div>
                <div className='truncate font-mono text-xs text-[var(--foreground-muted)] tabular-nums'>
                  {adm.phone || '未绑手机'} · 累计登录 {adm.loginCount} 次
                </div>
              </div>
            </div>
          )
        },
        enableHiding: false,
      },
      {
        id: 'roleCode',
        accessorFn: (r) => r.roles[0]?.code || 'none',
        header: () => <span>绑定角色</span>,
        cell: ({ row }) => {
          const r = row.original.roles[0]
          if (!r) return <Badge variant='neutral'>未分配</Badge>
          return (
            <Badge
              variant={r.code === 'admin' ? 'warning' : 'info'}
              className='whitespace-nowrap'
            >
              {r.name}
            </Badge>
          )
        },
        filterFn: (row, _id, value) => {
          if (!Array.isArray(value) || value.length === 0) return true
          return row.original.roles.some((r) => value.includes(r.code))
        },
      },
      {
        accessorKey: 'permissionMode',
        header: () => <span>权限模式</span>,
        cell: ({ row }) => {
          const adm = row.original
          if (adm.isSuperAdmin) {
            return (
              <Badge variant='primary' className='whitespace-nowrap'>
                超管全量权限
              </Badge>
            )
          }
          if (adm.permissionMode === 'custom') {
            return (
              <Badge variant='warning' className='whitespace-nowrap'>
                个体覆盖 ({adm.customMenuCount} 项)
              </Badge>
            )
          }
          return (
            <Badge variant='neutral' className='whitespace-nowrap'>
              继承角色基线
            </Badge>
          )
        },
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        accessorKey: 'lastLoginAt',
        header: () => <span>最近登录</span>,
        cell: ({ row }) => {
          const adm = row.original
          return (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className='cursor-default text-[13px] whitespace-nowrap text-[var(--foreground-tertiary)]'>
                  {formatRelativeTime(adm.lastLoginAt)}
                </span>
              </TooltipTrigger>
              <TooltipContent className='space-y-0.5 text-xs'>
                <div>精确时间：{formatDateTime(adm.lastLoginAt)}</div>
                <div>登录来源 IP：{adm.lastLoginIp || '—'}</div>
              </TooltipContent>
            </Tooltip>
          )
        },
      },
      {
        accessorKey: 'status',
        header: () => <span>账号状态</span>,
        cell: ({ row }) => (
          <span className='whitespace-nowrap'>
            <StatusBadge
              tone={row.original.status === 'enabled' ? 'success' : 'neutral'}
              label={row.original.status === 'enabled' ? '正常启用' : '已停用'}
            />
          </span>
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        accessorKey: 'createdAt',
        header: () => <span>创建日期</span>,
        cell: ({ row }) => (
          <span className='font-mono text-[13px] whitespace-nowrap text-[var(--foreground-tertiary)] tabular-nums'>
            {formatShortDate(row.original.createdAt)}
          </span>
        ),
      },
      {
        id: 'actions',
        header: () => <div className='text-end'>操作</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const adm = row.original
          const isSelf = adm.id === session.id
          const isLastSuper =
            adm.isSuperAdmin &&
            adm.status === 'enabled' &&
            activeSuperCount <= 1
          const deleteBlocked = isSelf || isLastSuper

          return (
            <div className='flex items-center justify-end gap-0.5 whitespace-nowrap'>
              {canUpdateAdmin && (
                <Button
                  variant='ghost'
                  size='xs'
                  className='h-7 px-2 font-normal text-[var(--foreground-secondary)] hover:bg-primary/8 hover:text-primary'
                  onClick={() => openAdminModal(adm)}
                >
                  编辑
                </Button>
              )}
              <Button
                variant='ghost'
                size='xs'
                className='h-7 px-2 font-normal text-[var(--foreground-secondary)] hover:bg-primary/8 hover:text-primary'
                onClick={() => void openAdminPermModal(adm)}
              >
                权限
              </Button>
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant='ghost'
                    size='icon-xs'
                    aria-label='更多管理员操作'
                  >
                    <MoreHorizontal className='size-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-48'>
                  <DropdownMenuItem
                    onClick={() => void openAdminPermModal(adm)}
                  >
                    <KeyRound className='size-3.5' />
                    {adm.isSuperAdmin ? '查看全量权限树' : '配置个体权限覆盖'}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() =>
                      void navigate({
                        to: '/iam',
                        search: {
                          tab: 'operation-logs',
                          operatorName: adm.username,
                        },
                      })
                    }
                  >
                    <FileSearch className='size-3.5' />
                    查看操作审计足迹
                  </DropdownMenuItem>
                  {canUpdateAdmin && !isSelf && !isLastSuper && (
                    <DropdownMenuItem
                      onClick={async () => {
                        try {
                          await iamAdminService.saveAdmin(
                            {
                              username: adm.username,
                              phone: adm.phone || '',
                              status:
                                adm.status === 'enabled'
                                  ? 'disabled'
                                  : 'enabled',
                              roleIds: adm.roles.map((r) => r.id),
                            },
                            adm.id
                          )
                          appMessage.success('管理员账号状态已更新')
                          await loadAll()
                        } catch (err) {
                          notifyAdminError(err, '切换状态被安全规则拦截')
                        }
                      }}
                    >
                      {adm.status === 'enabled' ? (
                        <>
                          <Ban className='size-3.5' />
                          停用该管理员
                        </>
                      ) : (
                        <>
                          <RotateCcw className='size-3.5' />
                          恢复启用账号
                        </>
                      )}
                    </DropdownMenuItem>
                  )}
                  {canDeleteAdmin && (
                    <>
                      <DropdownMenuSeparator />
                      {deleteBlocked ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span tabIndex={0} className='block'>
                              <DropdownMenuItem variant='destructive' disabled>
                                <Trash2 className='size-3.5' />
                                删除管理员
                              </DropdownMenuItem>
                            </span>
                          </TooltipTrigger>
                          <TooltipContent side='left' className='max-w-[230px]'>
                            {isSelf
                              ? '安全保护：禁止删除当前登录管理员自身账号'
                              : '安全保底：系统至少保留一名启用态超级管理员'}
                          </TooltipContent>
                        </Tooltip>
                      ) : (
                        <DropdownMenuItem
                          variant='destructive'
                          onClick={async () => {
                            await iamAdminService.deleteAdmin(adm.id)
                            appMessage.success('已删除管理员账号')
                            await loadAll()
                          }}
                        >
                          <Trash2 className='size-3.5' />
                          删除管理员
                        </DropdownMenuItem>
                      )}
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )
        },
        enableHiding: false,
      },
    ],
    [
      activeSuperCount,
      canDeleteAdmin,
      canUpdateAdmin,
      loadAll,
      navigate,
      openAdminModal,
      openAdminPermModal,
      session.id,
    ]
  )

  const adminTable = useTable({
    features: dataTableFeatures,
    data: admins,
    columns: adminColumns,
    initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
  })

  /* ==================== Tab 2: 角色权限矩阵 ==================== */
  const roleColumns = useMemo<ColumnDef<DataTableFeatures, SystemRoleItem>[]>(
    () => [
      {
        id: 'roleEntity',
        accessorFn: (r) => `${r.name} ${r.code} ${r.remark || ''}`,
        header: () => <span>角色名称 / 标识码</span>,
        cell: ({ row }) => {
          const rl = row.original
          const isSuperRole = rl.code === 'admin'
          return (
            <div className='flex items-center gap-2.5'>
              <span className='grid size-8 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
                {extractAvatarChar(rl.name, '角')}
              </span>
              <div className='flex flex-col gap-0.5'>
                <div className='flex items-center gap-1.5'>
                  <span className='text-[14px] leading-5 font-medium text-foreground'>
                    {rl.name}
                  </span>
                  {isSuperRole && (
                    <span className='rounded-[4px] bg-[var(--warning-bg)] px-1.5 py-0.5 text-[11px] leading-none text-[var(--warning-fg)]'>
                      内置超管
                    </span>
                  )}
                </div>
                <span className='font-mono text-xs text-[var(--foreground-muted)]'>
                  {rl.code}
                </span>
              </div>
            </div>
          )
        },
        enableHiding: false,
      },
      {
        accessorKey: 'remark',
        header: () => <span>职责边界说明</span>,
        cell: ({ row }) => (
          <span className='block max-w-[290px] truncate text-xs text-[var(--foreground-secondary)]'>
            {row.original.remark || '—'}
          </span>
        ),
      },
      {
        accessorKey: 'adminCount',
        header: () => <div className='text-end'>绑定人数</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <span className='font-mono text-[13px] whitespace-nowrap tabular-nums'>
            {row.original.adminCount} 人
          </span>
        ),
      },
      {
        accessorKey: 'menuCount',
        header: () => <div className='text-end'>授权节点</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <span className='font-mono text-[13px] whitespace-nowrap tabular-nums'>
            {row.original.code === 'admin'
              ? '全量节点'
              : `${row.original.menuCount} 项`}
          </span>
        ),
      },
      {
        accessorKey: 'updatedAt',
        header: () => <span className='ps-5'>更新时间</span>,
        meta: { className: 'ps-5!' },
        cell: ({ row }) => (
          <span className='font-mono text-xs whitespace-nowrap text-[var(--foreground-tertiary)] tabular-nums'>
            {formatShortDate(row.original.updatedAt)}
          </span>
        ),
      },
      {
        id: 'actions',
        header: () => <div className='text-end'>操作</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const rl = row.original
          const isSuperRole = rl.code === 'admin'
          return (
            <div className='flex items-center justify-end gap-0.5 whitespace-nowrap'>
              <Button
                variant='ghost'
                size='xs'
                className='h-7 px-2 font-normal text-[var(--foreground-secondary)] hover:bg-primary/8 hover:text-primary'
                onClick={async () => {
                  const res = await iamAdminService.getRoleMenus(rl.id)
                  setRoleMenuTarget({ role: res.role, tree: res.tree })
                  setRoleMenuIds(res.menuIds.map(String))
                }}
              >
                {isSuperRole ? '检视' : '分配权限'}
              </Button>
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button variant='ghost' size='icon-xs' aria-label='角色操作'>
                    <MoreHorizontal className='size-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-44'>
                  <DropdownMenuItem
                    onClick={async () => {
                      const res = await iamAdminService.getRoleMenus(rl.id)
                      setRoleMenuTarget({ role: res.role, tree: res.tree })
                      setRoleMenuIds(res.menuIds.map(String))
                    }}
                  >
                    <ShieldCheck className='size-3.5' />
                    打开菜单权限矩阵
                  </DropdownMenuItem>
                  {!isSuperRole && canAssignRole && (
                    <>
                      <DropdownMenuItem
                        onClick={() => {
                          setEditingRole(rl)
                          setRlName(rl.name)
                          setRlCode(rl.code)
                          setRlRemark(rl.remark || '')
                          setRoleModalOpen(true)
                        }}
                      >
                        <Edit3 className='size-3.5' />
                        编辑角色名称与备注
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        disabled={rl.adminCount > 0}
                        variant='destructive'
                        onClick={async () => {
                          await iamAdminService.deleteRole(rl.id)
                          appMessage.success('角色已删除')
                          await loadAll()
                        }}
                      >
                        <Trash2 className='size-3.5' />
                        删除角色
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )
        },
        enableHiding: false,
      },
    ],
    [canAssignRole, loadAll]
  )

  const roleTable = useTable({
    features: dataTableFeatures,
    data: roles,
    columns: roleColumns,
    initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
  })

  /* ==================== Tab 3: 权限节点字典（只读） ==================== */
  const flatMenus = useMemo<FlatMenuRow[]>(() => {
    const out: FlatMenuRow[] = []
    const walk = (list: AdminPermissionMenuNode[], depth: number) => {
      for (const n of list) {
        const hasChildren = n.children.length > 0
        out.push({
          id: n.id,
          title: n.title,
          type: n.type,
          path: n.path,
          permission: n.permission,
          sort: n.sort,
          depth,
          hasChildren,
        })
        if (hasChildren && !collapsedMenuIds[n.id]) {
          walk(n.children, depth + 1)
        }
      }
    }
    walk(menuTree, 0)
    return out
  }, [collapsedMenuIds, menuTree])

  const menuColumns = useMemo<ColumnDef<DataTableFeatures, FlatMenuRow>[]>(
    () => [
      {
        id: 'menuEntity',
        accessorFn: (r) => `${r.title} ${r.permission || ''} ${r.path || ''}`,
        header: () => <span>菜单与权限节点名称</span>,
        cell: ({ row }) => {
          const item = row.original
          const collapsed = Boolean(collapsedMenuIds[item.id])
          return (
            <div
              style={{ paddingInlineStart: `${item.depth * 20}px` }}
              className='flex items-center gap-1.5 whitespace-nowrap'
            >
              {item.hasChildren ? (
                <button
                  type='button'
                  onClick={() =>
                    setCollapsedMenuIds((prev) => ({
                      ...prev,
                      [item.id]: !collapsed,
                    }))
                  }
                  aria-label='展开或收起'
                  className='grid size-5 place-items-center rounded-[4px] text-[var(--foreground-muted)] hover:bg-[var(--surface-hover)] hover:text-foreground'
                >
                  {collapsed ? (
                    <ChevronRight className='size-3.5' />
                  ) : (
                    <ChevronDown className='size-3.5' />
                  )}
                </button>
              ) : (
                <span className='inline-block w-5' />
              )}
              <span
                className={
                  item.type === 1
                    ? 'font-medium text-[var(--foreground-strong)]'
                    : 'text-foreground'
                }
              >
                {item.title}
              </span>
            </div>
          )
        },
        enableHiding: false,
      },
      {
        id: 'nodeType',
        accessorFn: (r) => String(r.type),
        header: () => <span>节点类型</span>,
        cell: ({ row }) => {
          const t = row.original.type
          return (
            <span className='whitespace-nowrap'>
              {t === 1 && <Badge variant='neutral'>目录分组</Badge>}
              {t === 2 && <Badge variant='primary'>一级菜单</Badge>}
              {t === 3 && <Badge variant='info'>按钮权限</Badge>}
            </span>
          )
        },
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        accessorKey: 'path',
        header: () => <span>路由路径</span>,
        cell: ({ row }) => (
          <span className='font-mono text-xs whitespace-nowrap text-[var(--foreground-tertiary)]'>
            {row.original.path || '—'}
          </span>
        ),
      },
      {
        accessorKey: 'permission',
        header: () => <span>权限标识码（点击复制）</span>,
        cell: ({ row }) => {
          const p = row.original.permission
          if (!p) {
            return (
              <span className='text-xs text-[var(--foreground-muted)]'>—</span>
            )
          }
          return (
            <button
              type='button'
              onClick={() => void copyToClipboard(p, `已复制权限码 ${p}`)}
              className='inline-flex items-center gap-1.5 rounded-[4px] border border-[var(--row-border)] bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-xs whitespace-nowrap text-foreground hover:border-primary hover:text-primary'
            >
              <span>{p}</span>
              <Copy className='size-3 opacity-70' />
            </button>
          )
        },
      },
      {
        accessorKey: 'sort',
        header: () => <div className='text-end'>排序</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <span className='font-mono text-xs whitespace-nowrap text-[var(--foreground-tertiary)] tabular-nums'>
            {row.original.sort}
          </span>
        ),
      },
    ],
    [collapsedMenuIds]
  )

  const menuTable = useTable({
    features: dataTableFeatures,
    data: flatMenus,
    columns: menuColumns,
    initialState: { pagination: { pageIndex: 0, pageSize: 50 } },
  })

  /* ==================== Tab 4: 安全审计台账（只读） 7 列单行化 ==================== */
  const logColumns = useMemo<
    ColumnDef<DataTableFeatures, OperationLogListItem>[]
  >(
    () => [
      {
        id: 'logEntity',
        accessorFn: (r) =>
          `#${r.id} ${r.operatorName} ${r.module} ${r.action} ${r.summary}`,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='审计单号 / 时间' />
        ),
        cell: ({ row }) => {
          const lg = row.original
          return (
            <div className='flex items-center gap-2.5'>
              <span className='grid size-8 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
                审
              </span>
              <div className='flex flex-col gap-0.5'>
                <button
                  type='button'
                  onClick={async () => {
                    const full = await iamAdminService.getOperationLogDetail(
                      lg.id
                    )
                    setLogDetail(full)
                  }}
                  className='text-start font-mono text-[13px] leading-5 font-medium text-foreground hover:text-primary hover:underline'
                >
                  AUD-{String(lg.id).padStart(5, '0')}
                </button>
                <span className='font-mono text-xs text-[var(--foreground-muted)] tabular-nums'>
                  {lg.createdAt}
                </span>
              </div>
            </div>
          )
        },
        enableHiding: false,
      },
      {
        accessorKey: 'operatorName',
        header: () => <span>操作管理员</span>,
        cell: ({ row }) => (
          <span className='font-mono text-[13px] whitespace-nowrap text-foreground'>
            @{row.original.operatorName}
          </span>
        ),
      },
      {
        accessorKey: 'module',
        header: () => <span>所属模块</span>,
        cell: ({ row }) => (
          <Badge variant='neutral' className='whitespace-nowrap'>
            {MODULE_LABELS[row.original.module] || row.original.module}
          </Badge>
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        accessorKey: 'summary',
        header: () => <span>动作摘要</span>,
        cell: ({ row }) => (
          <span className='block max-w-[290px] truncate text-xs whitespace-nowrap text-foreground'>
            {row.original.summary}
          </span>
        ),
      },
      {
        id: 'statusCode',
        accessorFn: () => '200',
        header: () => <span>状态码</span>,
        cell: () => (
          <StatusBadge tone='success' label='200 成功' />
        ),
      },
      {
        id: 'targetObject',
        accessorFn: (r) => `${r.objectType || 'system'}:${r.objectId ?? '-'}`,
        header: () => <span>关联对象</span>,
        cell: ({ row }) => (
          <span className='font-mono text-xs whitespace-nowrap text-[var(--foreground-tertiary)]'>
            {row.original.objectType || 'system'} #{row.original.objectId ?? '—'}
          </span>
        ),
      },
      {
        id: 'actionKind',
        accessorFn: (r) =>
          r.action.includes('delete') || r.action.includes('revoke')
            ? 'DELETE'
            : r.action.includes('create') ||
                r.action.includes('login') ||
                r.action.includes('grant')
              ? 'POST'
              : 'PUT',
        header: () => <span>请求方法</span>,
        cell: ({ row }) => <span>{row.getValue('actionKind')}</span>,
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        id: 'actions',
        header: () => <div className='text-end'>操作</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const lg = row.original
          return (
            <Button
              variant='ghost'
              size='xs'
              className='h-7 px-2 font-normal text-[var(--foreground-secondary)] hover:bg-primary/8 hover:text-primary'
              onClick={async () => {
                try {
                  const full = await iamAdminService.getOperationLogDetail(
                    lg.id
                  )
                  setLogDetail(full)
                } catch (err) {
                  notifyAdminError(err, '拉取审计载荷详情失败')
                }
              }}
            >
              详情
            </Button>
          )
        },
        enableHiding: false,
      },
    ],
    []
  )

  const logTable = useTable({
    features: dataTableFeatures,
    data: opLogs,
    columns: logColumns,
    initialState: {
      pagination: { pageIndex: 0, pageSize: 10 },
      columnVisibility: { actionKind: false },
    },
  })

  useEffect(() => {
    const col = logTable.getColumn('logEntity')
    if (!col) return
    if (search.operatorName) {
      col.setFilterValue(search.operatorName)
    }
  }, [logTable, search.operatorName])

  return (
    <>
      <TopBar
        section='基础设施与超管安全'
        title='超管权限与审计'
        onRefresh={() => void loadAll()}
      />

      <Main>
        <Tabs
          value={activeTab}
          onValueChange={(v) =>
            void navigate({
              to: '/iam',
              search: {
                tab: v as 'admins' | 'roles' | 'menus' | 'operation-logs',
              },
              replace: true,
            })
          }
          className='gap-3.5'
        >
          <div className='border-b border-[var(--row-border)] pb-0.5'>
            <TabsList variant='underline' className='w-auto border-b-0'>
              <TabsTrigger value='admins'>系统管理员</TabsTrigger>
              <TabsTrigger value='roles'>角色权限矩阵</TabsTrigger>
              <TabsTrigger value='menus'>权限节点字典（只读）</TabsTrigger>
              <TabsTrigger value='operation-logs'>
                安全审计台账（只读）
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Tab 1: 系统管理员 */}
          <TabsContent value='admins' className='space-y-3.5'>
            <DataTableFilterCard
              table={adminTable}
              searchKey='adminEntity'
              searchPlaceholder='搜索管理员账号、手机号或角色...'
              extraLeft={
                <>
                  <DataTableFacetedFilter
                    column={adminTable.getColumn('roleCode')}
                    title='角色'
                    options={roles.map((r) => ({
                      label: r.name,
                      value: r.code,
                    }))}
                  />
                  <DataTableFacetedFilter
                    column={adminTable.getColumn('permissionMode')}
                    title='权限模式'
                    options={[
                      { label: '继承角色基线', value: 'role' },
                      { label: '个体权限覆盖', value: 'custom' },
                    ]}
                  />
                </>
              }
              statusTabs={{
                columnId: 'status',
                allValue: 'all',
                options: [
                  { value: 'all', label: '全部', count: admins.length },
                  {
                    value: 'enabled',
                    label: '正常启用',
                    count: admins.filter((a) => a.status === 'enabled').length,
                    dotColor: 'var(--success)',
                  },
                  {
                    value: 'disabled',
                    label: '已停用',
                    count: admins.filter((a) => a.status !== 'enabled').length,
                    dotColor: 'var(--g-400)',
                  },
                ],
              }}
            />

            <DataTablePanel
              table={adminTable}
              entityLabel='位系统管理员'
              onRefresh={() => void loadAll()}
              columnLabels={{
                roleCode: '绑定角色',
                permissionMode: '权限模式',
                lastLoginAt: '最近登录',
                status: '账号状态',
                createdAt: '创建日期',
              }}
              actions={
                canUpdateAdmin && (
                  <Button size='sm' onClick={() => openAdminModal()}>
                    <Plus className='size-3.5' />
                    新建管理员
                  </Button>
                )
              }
            />
          </TabsContent>

          {/* Tab 2: 角色权限矩阵 */}
          <TabsContent value='roles' className='space-y-3.5'>
            <DataTableFilterCard
              table={roleTable}
              searchKey='roleEntity'
              searchPlaceholder='搜索角色名称、编码或职责说明...'
            />

            <DataTablePanel
              table={roleTable}
              entityLabel='个权限角色'
              onRefresh={() => void loadAll()}
              actions={
                canAssignRole && (
                  <Button
                    size='sm'
                    onClick={() => {
                      setEditingRole(null)
                      setRlName('')
                      setRlCode('')
                      setRlRemark('')
                      setRoleModalOpen(true)
                    }}
                  >
                    <Plus className='size-3.5' />
                    新建权限角色
                  </Button>
                )
              }
            />
          </TabsContent>

          {/* Tab 3: 权限节点字典（只读） */}
          <TabsContent value='menus' className='space-y-3.5'>
            <DataTableFilterCard
              table={menuTable}
              searchKey='menuEntity'
              searchPlaceholder='搜索菜单名称、路由路径或权限标识码...'
              extraLeft={
                <DataTableFacetedFilter
                  column={menuTable.getColumn('nodeType')}
                  title='节点类型'
                  options={[
                    { label: '目录分组', value: '1' },
                    { label: '一级菜单', value: '2' },
                    { label: '按钮权限', value: '3' },
                  ]}
                />
              }
            />

            <DataTablePanel
              table={menuTable}
              entityLabel='个权限树节点'
              onRefresh={() => void loadAll()}
              actions={
                <div className='flex items-center gap-2'>
                  <Badge variant='neutral'>
                    <Lock className='size-3' />
                    系统权威只读字典
                  </Badge>
                  <Button
                    variant='outline'
                    size='xs'
                    onClick={() => setCollapsedMenuIds({})}
                  >
                    全部展开
                  </Button>
                  <Button
                    variant='outline'
                    size='xs'
                    onClick={() => {
                      const next: Record<number, boolean> = {}
                      menuTree.forEach((n) => {
                        next[n.id] = true
                      })
                      setCollapsedMenuIds(next)
                    }}
                  >
                    折叠至一级
                  </Button>
                </div>
              }
            />
          </TabsContent>

          {/* Tab 4: 安全审计台账（只读） */}
          <TabsContent value='operation-logs' className='space-y-3.5'>
            <DataTableFilterCard
              table={logTable}
              searchKey='logEntity'
              searchPlaceholder='搜索审计单号、操作管理员或动作摘要...'
              hasExtraFilter={Boolean(search.operatorName)}
              onResetExtra={() =>
                void navigate({
                  to: '/iam',
                  search: { tab: 'operation-logs' },
                  replace: true,
                })
              }
              extraLeft={
                <>
                  <DataTableFacetedFilter
                    column={logTable.getColumn('module')}
                    title='操作模块'
                    options={Object.entries(MODULE_LABELS).map(([k, lbl]) => ({
                      label: lbl,
                      value: k,
                    }))}
                  />
                  <DataTableFacetedFilter
                    column={logTable.getColumn('actionKind')}
                    title='请求方法'
                    options={[
                      { label: '新增与授权 (POST)', value: 'POST' },
                      { label: '变更与配置 (PUT)', value: 'PUT' },
                      { label: '删除与吊销 (DELETE)', value: 'DELETE' },
                    ]}
                  />
                </>
              }
            />

            <DataTablePanel
              table={logTable}
              entityLabel='条安全审计流水'
              onRefresh={() => void loadAll()}
              columnLabels={{
                operatorName: '操作管理员',
                module: '所属模块',
                summary: '动作摘要',
                statusCode: '状态码',
                targetObject: '关联对象',
                actionKind: '请求方法',
              }}
              actions={
                <Badge variant='neutral'>
                  <Lock className='size-3' />
                  不可篡改安全审计流水
                </Badge>
              }
            />
          </TabsContent>
        </Tabs>
      </Main>

      {/* 管理员个体权限覆盖矩阵与差异对比弹窗 */}
      <Dialog
        open={Boolean(permDetail)}
        onOpenChange={(op) => !op && setPermDetail(null)}
      >
        <DialogContent size='lg'>
          <DialogHeader>
            <DialogTitle>
              管理员个体权限覆盖对比 · @{permDetail?.username}
            </DialogTitle>
            <DialogDescription>
              当前生效模式：
              {permDetail?.isSuperAdmin
                ? '超级管理员全量权限'
                : permDetail?.mode === 'custom'
                  ? '个体自定义覆盖'
                  : '继承角色默认基线'}
              ；权限树实时高亮相对角色基线的增减差异项。
            </DialogDescription>
          </DialogHeader>

          {permDetail && (
            <div className='space-y-3'>
              {permDetail.isSuperAdmin && (
                <Alert variant='info' className='py-2'>
                  <StatusIcon tone='primary' size={15} />
                  <AlertDescription className='mt-0 text-xs'>
                    超级管理员天然拥有全站所有权限节点，不支持个体裁剪。
                  </AlertDescription>
                </Alert>
              )}

              <div className='max-h-[420px] overflow-y-auto'>
                <PermissionTree
                  nodes={toPermissionTreeNodes(permDetail.tree)}
                  value={permDraftIds}
                  onChange={setPermDraftIds}
                  baselineIds={new Set(permDetail.roleMenuIds.map(String))}
                  readOnly={permDetail.isSuperAdmin || !canUpdateAdmin}
                />
              </div>
            </div>
          )}

          <DialogFooter className='flex-wrap justify-between'>
            <div>
              {permDetail &&
                !permDetail.isSuperAdmin &&
                permDetail.mode === 'custom' &&
                canUpdateAdmin && (
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    onClick={async () => {
                      const fresh =
                        await iamAdminService.resetAdminPermissionsToRole(
                          permDetail.userId
                        )
                      setPermDetail(fresh)
                      setPermDraftIds(fresh.effectiveMenuIds.map(String))
                      appMessage.success('已清空个体覆盖，恢复继承角色默认权限')
                      await loadAll()
                    }}
                  >
                    <RotateCcw className='size-3.5' />
                    恢复继承角色默认权限
                  </Button>
                )}
            </div>
            <div className='flex items-center gap-2'>
              <Button
                variant='outline'
                size='sm'
                onClick={() => setPermDetail(null)}
              >
                关闭
              </Button>
              {permDetail && !permDetail.isSuperAdmin && canUpdateAdmin && (
                <Button
                  size='sm'
                  onClick={async () => {
                    await iamAdminService.saveAdminCustomPermissions(
                      permDetail.userId,
                      permDraftIds.map(Number)
                    )
                    appMessage.success('个体权限覆盖已保存生效')
                    setPermDetail(null)
                    await loadAll()
                  }}
                >
                  保存个体权限配置
                </Button>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 720px 角色菜单权限矩阵抽屉 */}
      <Sheet
        open={Boolean(roleMenuTarget)}
        onOpenChange={(op) => !op && setRoleMenuTarget(null)}
      >
        <SheetContent size='lg'>
          <SheetHeader>
            <SheetTitle>
              角色权限树配置 · {roleMenuTarget?.role.name}
            </SheetTitle>
            <SheetDescription>
              角色标识：{roleMenuTarget?.role.code} ·
              保存后自动同步所有继承该角色的后台管理员。
            </SheetDescription>
          </SheetHeader>
          {roleMenuTarget && (
            <div className='flex-1 overflow-y-auto p-5'>
              <PermissionTree
                nodes={toPermissionTreeNodes(roleMenuTarget.tree)}
                value={roleMenuIds}
                onChange={setRoleMenuIds}
                readOnly={roleMenuTarget.role.code === 'admin' || !canAssignRole}
              />
            </div>
          )}
          <SheetFooter>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setRoleMenuTarget(null)}
            >
              关闭
            </Button>
            {roleMenuTarget &&
              roleMenuTarget.role.code !== 'admin' &&
              canAssignRole && (
                <Button
                  size='sm'
                  onClick={async () => {
                    await iamAdminService.assignRoleMenus(
                      roleMenuTarget.role.id,
                      roleMenuIds.map(Number)
                    )
                    appMessage.success('角色权限矩阵已更新')
                    setRoleMenuTarget(null)
                    await loadAll()
                  }}
                >
                  保存角色授权
                </Button>
              )}
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* 420px 安全审计台账脱敏载荷抽屉 */}
      <Sheet
        open={Boolean(logDetail)}
        onOpenChange={(op) => !op && setLogDetail(null)}
      >
        <SheetContent size='md'>
          <SheetHeader>
            <SheetTitle>
              安全审计详情 · AUD-{String(logDetail?.id || 0).padStart(5, '0')}
            </SheetTitle>
            <SheetDescription className='font-mono'>
              追踪编号：{logDetail?.trackId || '—'}
            </SheetDescription>
          </SheetHeader>
          {logDetail && (
            <div className='flex-1 space-y-4 overflow-y-auto p-5 text-xs'>
              <dl className='grid grid-cols-1 gap-3 rounded-[10px] border border-[var(--surface-border)] p-4 sm:grid-cols-2'>
                <div>
                  <dt className='text-[var(--foreground-tertiary)]'>操作管理员</dt>
                  <dd className='mt-0.5 font-mono font-medium'>
                    @{logDetail.operatorName} (#{logDetail.operatorId})
                  </dd>
                </div>
                <div>
                  <dt className='text-[var(--foreground-tertiary)]'>记录时间</dt>
                  <dd className='mt-0.5 font-mono tabular-nums'>
                    {logDetail.createdAt}
                  </dd>
                </div>
                <div>
                  <dt className='text-[var(--foreground-tertiary)]'>动作标识</dt>
                  <dd className='mt-0.5 font-mono'>{logDetail.action}</dd>
                </div>
                <div>
                  <dt className='text-[var(--foreground-tertiary)]'>
                    来源客户端 IP
                  </dt>
                  <dd className='mt-0.5 font-mono tabular-nums'>
                    {logDetail.ip || '—'}
                  </dd>
                </div>
                <div className='sm:col-span-2'>
                  <dt className='text-[var(--foreground-tertiary)]'>
                    客户端环境摘要
                  </dt>
                  <dd className='mt-0.5 break-all font-mono text-[var(--foreground-secondary)]'>
                    {logDetail.ua || '—'}
                  </dd>
                </div>
              </dl>

              <CodeViewer
                title='脱敏审计请求载荷 (JSON)'
                statusBadge='200 OK'
                statusTone='ok'
                code={JSON.stringify(logDetail.payload ?? {}, null, 2)}
                maxHeightClassName='max-h-[320px]'
              />
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* 新建 / 编辑管理员弹窗 */}
      <Dialog open={admModalOpen} onOpenChange={setAdmModalOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>
              {editingAdm
                ? `编辑管理员 · @${editingAdm.username}`
                : '新建系统管理员'}
            </DialogTitle>
          </DialogHeader>
          <div className='space-y-3.5'>
            <div className='grid grid-cols-2 gap-3'>
              <div className='space-y-1.5'>
                <Label>管理员登录账号</Label>
                <Input
                  value={admUsername}
                  disabled={Boolean(editingAdm)}
                  onChange={(e) => setAdmUsername(e.target.value)}
                  className='font-mono'
                />
              </div>
              <div className='space-y-1.5'>
                <Label>绑定手机号</Label>
                <Input
                  value={admPhone}
                  onChange={(e) => setAdmPhone(e.target.value)}
                  className='font-mono'
                />
              </div>
            </div>
            <div className='space-y-1.5'>
              <Label>
                登录密码{editingAdm ? '（留空保持原密码不变）' : ''}
              </Label>
              <PasswordInput
                value={admPassword}
                onChange={(e) => setAdmPassword(e.target.value)}
                placeholder={editingAdm ? '留空不修改密码' : '设置初始密码'}
              />
            </div>
            <div className='space-y-1.5'>
              <Label>绑定权限角色（至少勾选 1 个）</Label>
              <div className='grid grid-cols-2 gap-2 rounded-[8px] border border-[var(--surface-border)] p-2.5 text-xs'>
                {roles.map((r) => {
                  const hit = admRoleIds.includes(r.id)
                  return (
                    <label
                      key={r.id}
                      className='flex cursor-pointer items-center gap-2'
                    >
                      <Checkbox
                        checked={hit}
                        onCheckedChange={(v) =>
                          setAdmRoleIds((prev) =>
                            v
                              ? [...prev, r.id]
                              : prev.filter((x) => x !== r.id)
                          )
                        }
                      />
                      <span>{r.name}</span>
                    </label>
                  )
                })}
              </div>
            </div>
            <div className='flex items-center justify-between rounded-[8px] border border-[var(--row-border)] px-3 py-2 text-xs'>
              <span>允许登录总控后台（自动保护当前自身与末位超管）</span>
              <Switch
                checked={admStatus === 'enabled'}
                onCheckedChange={(v) =>
                  setAdmStatus(v ? 'enabled' : 'disabled')
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setAdmModalOpen(false)}
            >
              取消
            </Button>
            <Button
              size='sm'
              onClick={async () => {
                try {
                  await iamAdminService.saveAdmin(
                    {
                      username: admUsername,
                      phone: admPhone,
                      password: admPassword || undefined,
                      status: admStatus,
                      roleIds: admRoleIds,
                    },
                    editingAdm?.id
                  )
                  appMessage.success('管理员信息已保存')
                  setAdmModalOpen(false)
                  await loadAll()
                } catch (err) {
                  notifyAdminError(err, '保存管理员被安全规则拦截')
                }
              }}
            >
              保存管理员
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 新建 / 编辑角色弹窗 */}
      <Dialog open={roleModalOpen} onOpenChange={setRoleModalOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>
              {editingRole ? '编辑角色信息' : '新建权限角色'}
            </DialogTitle>
          </DialogHeader>
          <div className='space-y-3'>
            <div className='space-y-1.5'>
              <Label>角色编码</Label>
              <Input
                value={rlCode}
                disabled={Boolean(editingRole)}
                onChange={(e) => setRlCode(e.target.value)}
                placeholder='content_editor'
                className='font-mono'
              />
            </div>
            <div className='space-y-1.5'>
              <Label>角色名称</Label>
              <Input
                value={rlName}
                onChange={(e) => setRlName(e.target.value)}
              />
            </div>
            <div className='space-y-1.5'>
              <Label>职责说明</Label>
              <Input
                value={rlRemark}
                onChange={(e) => setRlRemark(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setRoleModalOpen(false)}
            >
              取消
            </Button>
            <Button
              size='sm'
              onClick={async () => {
                try {
                  await iamAdminService.saveRole(
                    { name: rlName, code: rlCode, remark: rlRemark },
                    editingRole?.id
                  )
                  appMessage.success('角色信息已保存')
                  setRoleModalOpen(false)
                  await loadAll()
                } catch (err) {
                  notifyAdminError(err, '保存角色失败')
                }
              }}
            >
              保存角色
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
