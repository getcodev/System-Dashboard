import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  ChevronDown,
  ChevronRight,
  Copy,
  Edit3,
  FileSearch,
  KeyRound,
  Lock,
  Plus,
  RotateCcw,
  Search as SearchIcon,
  ShieldCheck,
  Trash2,
  X,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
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

export function IamSecurityHub() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/iam/' })
  const session = useAdminSession()

  const canUpdateAdmin = useHasAdminPerm('system:admin:update')
  const canDeleteAdmin = useHasAdminPerm('system:admin:delete')
  const canAssignRole = useHasAdminPerm('system:role:assign')

  const activeTab = search.tab || 'admins'
  const [keyword, setKeyword] = useState(search.operatorName || '')
  const [moduleFilter, setModuleFilter] = useState('all')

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

  // Tab 1: 960px Individual Permission Override Diff Modal
  const [permDetail, setPermDetail] = useState<AdminPermissionsDetail | null>(
    null
  )
  const [permDraftIds, setPermDraftIds] = useState<string[]>([])

  // Tab 2: Role Create / Edit Modal & 720px Role Menu Matrix Sheet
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

  // Tab 4: 720px On-demand Operation Log Detail Sheet (fetches :id payload)
  const [logDetail, setLogDetail] = useState<OperationLogDetailItem | null>(
    null
  )

  const loadAll = useCallback(async () => {
    try {
      const [admList, rlList, mTree, lgRes] = await Promise.all([
        iamAdminService.listAdmins({
          keyword: activeTab === 'admins' ? keyword : undefined,
        }),
        iamAdminService.listRoles(),
        iamAdminService.getReadOnlyMenuTree(),
        iamAdminService.listOperationLogs({
          page: 1,
          pageSize: 100,
          keyword: activeTab === 'operation-logs' ? keyword : undefined,
          module: moduleFilter === 'all' ? undefined : moduleFilter,
        }),
      ])
      setAdmins(admList)
      setRoles(rlList)
      setMenuTree(mTree)
      setOpLogs(lgRes.list)
    } catch (err) {
      notifyAdminError(err, '加载超管权限与审计数据失败')
    }
  }, [activeTab, keyword, moduleFilter])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  const activeSuperCount = useMemo(
    () =>
      admins.filter((a) => a.isSuperAdmin && a.status === 'enabled').length,
    [admins]
  )

  const openAdminModal = (adm?: SystemAdminItem) => {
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
  }

  const openAdminPermModal = async (adm: SystemAdminItem) => {
    try {
      const res = await iamAdminService.getAdminPermissions(adm.id)
      setPermDetail(res)
      setPermDraftIds(res.effectiveMenuIds.map(String))
    } catch (err) {
      notifyAdminError(err, '读取个体权限矩阵失败')
    }
  }

  const flattenReadOnlyMenus = useMemo(() => {
    const rows: Array<{
      node: AdminPermissionMenuNode
      depth: number
      hasChildren: boolean
    }> = []
    const walk = (list: AdminPermissionMenuNode[], depth: number) => {
      for (const n of list) {
        const hasChildren = n.children.length > 0
        rows.push({ node: n, depth, hasChildren })
        if (hasChildren && !collapsedMenuIds[n.id]) {
          walk(n.children, depth + 1)
        }
      }
    }
    walk(menuTree, 0)
    return rows
  }, [collapsedMenuIds, menuTree])

  return (
    <>
      <TopBar
        section='基础设施与超管安全'
        title='超管权限与审计'
        onRefresh={() => void loadAll()}
      />

      <Main>
        {/* 修正 2 & 修正 4 硬约束：纯 4-Tab 身份与安全审计（站点 API 适配器已拆为独立一级菜单），TabsList 内聚于首张检索白卡顶栏 */}
        <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] shadow-[var(--shadow-card)]'>
          <div className='border-b border-[var(--row-border)] px-4 pt-1'>
            <Tabs
              value={activeTab}
              onValueChange={(v) => {
                setKeyword('')
                void navigate({
                  to: '/iam',
                  search: {
                    tab: v as
                      | 'admins'
                      | 'roles'
                      | 'menus'
                      | 'operation-logs',
                  },
                  replace: true,
                })
              }}
            >
              <TabsList variant='underline' className='border-b-0'>
                <TabsTrigger value='admins'>
                  管理员管理 ({admins.length})
                </TabsTrigger>
                <TabsTrigger value='roles'>
                  角色与权限矩阵 ({roles.length})
                </TabsTrigger>
                <TabsTrigger value='menus'>
                  只读菜单权限树 [只读]
                </TabsTrigger>
                <TabsTrigger value='operation-logs'>
                  操作审计日志 [只读] ({opLogs.length})
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <div className='flex flex-wrap items-center justify-between gap-2.5 px-4 py-3'>
            {activeTab === 'admins' && (
              <>
                <div className='relative flex w-[256px] items-center'>
                  <SearchIcon className='pointer-events-none absolute start-2.5 size-3.5 text-[var(--foreground-muted)]' />
                  <Input
                    size='sm'
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder='搜索管理员用户名、手机号、角色...'
                    className='ps-8 pe-7'
                  />
                  {keyword && (
                    <button
                      type='button'
                      onClick={() => setKeyword('')}
                      className='absolute end-1.5 grid size-5 place-items-center text-[var(--foreground-muted)]'
                    >
                      <X className='size-3' />
                    </button>
                  )}
                </div>
                {canUpdateAdmin && (
                  <Button size='sm' onClick={() => openAdminModal()}>
                    <Plus className='size-3.5' />
                    新建后台管理员
                  </Button>
                )}
              </>
            )}

            {activeTab === 'roles' && (
              <>
                <span className='text-xs text-[var(--foreground-tertiary)]'>
                  内置 <code className='font-mono'>admin</code> 超管角色固定拥有 <code className='font-mono'>*</code> 通配全权限且受底层锁定不可编辑或删除
                </span>
                {canAssignRole && (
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
                    新建 RBAC 角色
                  </Button>
                )}
              </>
            )}

            {activeTab === 'menus' && (
              <>
                <div className='flex items-center gap-2 text-xs text-[var(--foreground-secondary)]'>
                  <Lock className='size-3.5 text-primary' />
                  <span>
                    100% 纯只读菜单权限树（由后端 <code className='font-mono'>seed-data/menus.json</code> 权威定义，零新增/编辑/删除写入口）
                  </span>
                </div>
                <div className='flex items-center gap-2'>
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
                    收起至一级目录
                  </Button>
                </div>
              </>
            )}

            {activeTab === 'operation-logs' && (
              <>
                <div className='flex flex-wrap items-center gap-2'>
                  <div className='relative flex w-[256px] items-center'>
                    <SearchIcon className='pointer-events-none absolute start-2.5 size-3.5 text-[var(--foreground-muted)]' />
                    <Input
                      size='sm'
                      value={keyword}
                      onChange={(e) => setKeyword(e.target.value)}
                      placeholder='搜索操作人、动作编码、审计摘要...'
                      className='ps-8 pe-7'
                    />
                    {keyword && (
                      <button
                        type='button'
                        onClick={() => setKeyword('')}
                        className='absolute end-1.5 grid size-5 place-items-center text-[var(--foreground-muted)]'
                      >
                        <X className='size-3' />
                      </button>
                    )}
                  </div>
                  <Select value={moduleFilter} onValueChange={setModuleFilter}>
                    <SelectTrigger size='sm' className='w-[156px]'>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value='all'>全部业务模块</SelectItem>
                      <SelectItem value='users'>客户管理 (users)</SelectItem>
                      <SelectItem value='membership'>
                        会员权益 (membership)
                      </SelectItem>
                      <SelectItem value='credits'>算力账本 (credits)</SelectItem>
                      <SelectItem value='authentication'>
                        实名审核 (authentication)
                      </SelectItem>
                      <SelectItem value='platform_model'>
                        大模型池 (platform_model)
                      </SelectItem>
                      <SelectItem value='platform_storage'>
                        全局存储 (platform_storage)
                      </SelectItem>
                      <SelectItem value='iam'>权限安全 (iam)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Badge variant='neutral'>
                  不可篡改只读台账 · 点击详情按需拉取脱敏报文
                </Badge>
              </>
            )}
          </div>
        </div>

        {/* 下卡：4-Tab 工作台 */}
        <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] shadow-[var(--shadow-card)]'>
          {/* Tab 1: 管理员管理（三大安全红线 + 个体覆盖差异对比） */}
          {activeTab === 'admins' && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>管理员账号与手机号</TableHead>
                  <TableHead>绑定角色</TableHead>
                  <TableHead>权限生效模式</TableHead>
                  <TableHead>最近登录时间 / IP</TableHead>
                  <TableHead>账号状态</TableHead>
                  <TableHead className='text-end'>安全管控</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {admins.map((adm) => {
                  const isSelf = adm.id === session.id
                  const isLastSuper =
                    adm.isSuperAdmin &&
                    adm.status === 'enabled' &&
                    activeSuperCount <= 1
                  const deleteBlocked = isSelf || isLastSuper

                  return (
                    <TableRow key={adm.id}>
                      <TableCell>
                        <div className='flex items-center gap-1.5'>
                          <span className='font-mono text-[13px] font-medium text-foreground'>
                            {adm.username}
                          </span>
                          {isSelf && <Badge variant='primary'>当前登录</Badge>}
                        </div>
                        <div className='font-mono text-xs text-[var(--foreground-muted)] tabular-nums'>
                          {adm.phone || '未绑手机'} · 登录 {adm.loginCount} 次
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className='flex flex-wrap gap-1'>
                          {adm.roles.map((r) => (
                            <Badge
                              key={r.id}
                              variant={
                                r.code === 'admin' ? 'warning' : 'neutral'
                              }
                            >
                              {r.name}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        {adm.isSuperAdmin ? (
                          <Badge variant='primary'>超管全量 (*)</Badge>
                        ) : adm.permissionMode === 'custom' ? (
                          <Badge variant='warning'>
                            个体覆盖 ({adm.customMenuCount} 项)
                          </Badge>
                        ) : (
                          <Badge variant='neutral'>继承角色 (role)</Badge>
                        )}
                      </TableCell>
                      <TableCell className='font-mono text-xs tabular-nums'>
                        <div>{adm.lastLoginAt || '-'}</div>
                        <div className='text-[var(--foreground-muted)]'>
                          {adm.lastLoginIp || '-'}
                        </div>
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          tone={
                            adm.status === 'enabled' ? 'success' : 'danger'
                          }
                          label={adm.status === 'enabled' ? '正常' : '已停用'}
                        />
                      </TableCell>
                      <TableCell className='text-end'>
                        <div className='flex items-center justify-end gap-1'>
                          <Button
                            variant='outline'
                            size='xs'
                            onClick={() => void openAdminPermModal(adm)}
                          >
                            <KeyRound className='size-3.5' />
                            {adm.isSuperAdmin ? '查看权限' : '个体覆盖'}
                          </Button>
                          <Button
                            variant='ghost'
                            size='xs'
                            onClick={() => {
                              setKeyword(adm.username)
                              void navigate({
                                to: '/iam',
                                search: {
                                  tab: 'operation-logs',
                                  operatorName: adm.username,
                                },
                              })
                            }}
                          >
                            审计足迹
                          </Button>
                          {canUpdateAdmin && (
                            <Button
                              variant='ghost'
                              size='icon-xs'
                              aria-label='编辑管理员'
                              onClick={() => openAdminModal(adm)}
                            >
                              <Edit3 className='size-3.5' />
                            </Button>
                          )}
                          {canDeleteAdmin &&
                            (deleteBlocked ? (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span tabIndex={0} className='inline-flex'>
                                    <Button
                                      variant='ghost'
                                      size='icon-xs'
                                      disabled
                                      aria-label='红线保护禁删'
                                    >
                                      <Trash2 className='size-3.5' />
                                    </Button>
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent>
                                  {isSelf
                                    ? '自我保护红线：禁止删除当前登录管理员自身账号'
                                    : '超管保底红线：禁止删除系统最后一名启用态超级管理员'}
                                </TooltipContent>
                              </Tooltip>
                            ) : (
                              <Popconfirm
                                variant='destructive'
                                title={`删除管理员 @${adm.username}？`}
                                onConfirm={async () => {
                                  await iamAdminService.deleteAdmin(adm.id)
                                  appMessage.success('已删除管理员账号')
                                  await loadAll()
                                }}
                              >
                                <Button
                                  variant='ghost'
                                  size='icon-xs'
                                  aria-label='删除管理员'
                                  className='text-[var(--danger-fg)]'
                                >
                                  <Trash2 className='size-3.5' />
                                </Button>
                              </Popconfirm>
                            ))}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}

          {/* Tab 2: 角色管理 */}
          {activeTab === 'roles' && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>角色名称与标识码</TableHead>
                  <TableHead>职责描述</TableHead>
                  <TableHead className='text-end'>绑定管理员数</TableHead>
                  <TableHead className='text-end'>授权权限节点数</TableHead>
                  <TableHead className='text-end'>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {roles.map((rl) => {
                  const isSuperRole = rl.code === 'admin'
                  return (
                    <TableRow key={rl.id}>
                      <TableCell>
                        <div className='flex items-center gap-1.5'>
                          <span className='text-[13px] font-medium text-foreground'>
                            {rl.name}
                          </span>
                          {isSuperRole && (
                            <Badge variant='warning'>内置锁定</Badge>
                          )}
                        </div>
                        <div className='font-mono text-xs text-[var(--foreground-muted)]'>
                          {rl.code}
                        </div>
                      </TableCell>
                      <TableCell className='max-w-[320px] text-xs text-[var(--foreground-secondary)]'>
                        {rl.remark || '-'}
                      </TableCell>
                      <TableCell className='text-end font-mono tabular-nums'>
                        {rl.adminCount} 人
                      </TableCell>
                      <TableCell className='text-end font-mono tabular-nums'>
                        {isSuperRole ? '* 全量' : `${rl.menuCount} 项`}
                      </TableCell>
                      <TableCell className='text-end'>
                        <div className='flex items-center justify-end gap-1'>
                          <Button
                            variant='outline'
                            size='xs'
                            onClick={async () => {
                              const res = await iamAdminService.getRoleMenus(
                                rl.id
                              )
                              setRoleMenuTarget({
                                role: res.role,
                                tree: res.tree,
                              })
                              setRoleMenuIds(res.menuIds.map(String))
                            }}
                          >
                            <ShieldCheck className='size-3.5' />
                            {isSuperRole ? '检视权限树' : '分配权限'}
                          </Button>
                          {!isSuperRole && canAssignRole && (
                            <>
                              <Button
                                variant='ghost'
                                size='icon-xs'
                                aria-label='编辑角色'
                                onClick={() => {
                                  setEditingRole(rl)
                                  setRlName(rl.name)
                                  setRlCode(rl.code)
                                  setRlRemark(rl.remark || '')
                                  setRoleModalOpen(true)
                                }}
                              >
                                <Edit3 className='size-3.5' />
                              </Button>
                              {rl.adminCount === 0 && (
                                <Popconfirm
                                  variant='destructive'
                                  title={`删除零关联角色「${rl.name}」？`}
                                  onConfirm={async () => {
                                    await iamAdminService.deleteRole(rl.id)
                                    appMessage.success('角色已删除')
                                    await loadAll()
                                  }}
                                >
                                  <Button
                                    variant='ghost'
                                    size='icon-xs'
                                    aria-label='删除角色'
                                    className='text-[var(--danger-fg)]'
                                  >
                                    <Trash2 className='size-3.5' />
                                  </Button>
                                </Popconfirm>
                              )}
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}

          {/* Tab 3: 100% 纯只读菜单与权限节点树（零写按钮） */}
          {activeTab === 'menus' && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>层级菜单与操作按钮名称</TableHead>
                  <TableHead>节点类型</TableHead>
                  <TableHead>前端路由路径</TableHead>
                  <TableHead>后端门禁权限码 (点击复制)</TableHead>
                  <TableHead className='text-end'>排序</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {flattenReadOnlyMenus.map(({ node, depth, hasChildren }) => {
                  const collapsed = Boolean(collapsedMenuIds[node.id])
                  return (
                    <TableRow key={node.id}>
                      <TableCell>
                        <div
                          style={{ paddingInlineStart: `${depth * 22}px` }}
                          className='flex items-center gap-1.5'
                        >
                          {hasChildren ? (
                            <button
                              type='button'
                              onClick={() =>
                                setCollapsedMenuIds((prev) => ({
                                  ...prev,
                                  [node.id]: !collapsed,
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
                              node.type === 1
                                ? 'font-medium text-[var(--foreground-strong)]'
                                : 'text-foreground'
                            }
                          >
                            {node.title}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {node.type === 1 && (
                          <Badge variant='neutral'>目录分组</Badge>
                        )}
                        {node.type === 2 && (
                          <Badge variant='primary'>一级菜单</Badge>
                        )}
                        {node.type === 3 && (
                          <Badge variant='info'>按钮权限</Badge>
                        )}
                      </TableCell>
                      <TableCell className='font-mono text-xs text-[var(--foreground-tertiary)]'>
                        {node.path || '-'}
                      </TableCell>
                      <TableCell>
                        {node.permission ? (
                          <button
                            type='button'
                            onClick={() =>
                              void copyToClipboard(
                                node.permission!,
                                `已复制权限码 ${node.permission}`
                              )
                            }
                            className='inline-flex items-center gap-1.5 rounded-[4px] border border-[var(--row-border)] bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-xs text-foreground hover:border-primary hover:text-primary'
                          >
                            <span>{node.permission}</span>
                            <Copy className='size-3 opacity-70' />
                          </button>
                        ) : (
                          <span className='text-xs text-[var(--foreground-muted)]'>
                            -
                          </span>
                        )}
                      </TableCell>
                      <TableCell className='text-end font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                        {node.sort}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}

          {/* Tab 4: 100% 纯只读操作审计日志（列表轻量字段 + 点击按需 GET /:id 脱敏报文） */}
          {activeTab === 'operation-logs' && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>日志 ID / 记录时间</TableHead>
                  <TableHead>操作管理员</TableHead>
                  <TableHead>模块 / 动作编码</TableHead>
                  <TableHead>目标对象</TableHead>
                  <TableHead>操作审计摘要</TableHead>
                  <TableHead className='text-end'>报文检视</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {opLogs.map((lg) => (
                  <TableRow key={lg.id}>
                    <TableCell className='font-mono text-xs tabular-nums'>
                      <div>#{lg.id}</div>
                      <div className='text-[var(--foreground-muted)]'>
                        {lg.createdAt}
                      </div>
                    </TableCell>
                    <TableCell className='font-mono text-xs font-medium'>
                      @{lg.operatorName}
                    </TableCell>
                    <TableCell>
                      <Badge variant='neutral'>{lg.module}</Badge>
                      <div className='mt-0.5 font-mono text-xs text-[var(--foreground-secondary)]'>
                        {lg.action}
                      </div>
                    </TableCell>
                    <TableCell className='font-mono text-xs text-[var(--foreground-tertiary)]'>
                      {lg.objectType || '-'} : {lg.objectId ?? '-'}
                    </TableCell>
                    <TableCell className='max-w-[340px] text-xs text-foreground'>
                      {lg.summary}
                    </TableCell>
                    <TableCell className='text-end'>
                      <Button
                        variant='outline'
                        size='xs'
                        onClick={async () => {
                          try {
                            const full =
                              await iamAdminService.getOperationLogDetail(lg.id)
                            setLogDetail(full)
                          } catch (err) {
                            notifyAdminError(err, '拉取审计报文详情失败')
                          }
                        }}
                      >
                        <FileSearch className='size-3.5' />
                        详情
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </Main>

      {/* 960px 管理员个体权限覆盖矩阵与差异对比弹窗 (role vs custom) */}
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
                ? '超级管理员全量通配 (*)'
                : permDetail?.mode === 'custom'
                  ? '个体自定义覆盖 (custom)'
                  : '继承角色默认基线 (role)'}
              ；树节点实时高亮相对角色基线的 +特批 与 -禁用 差异。
            </DialogDescription>
          </DialogHeader>

          {permDetail && (
            <div className='space-y-3'>
              {permDetail.isSuperAdmin && (
                <Alert variant='info' className='py-2'>
                  <StatusIcon tone='primary' size={15} />
                  <AlertDescription className='mt-0 text-xs'>
                    超级管理员天然拥有全站所有权限节点，不支持个体裁剪覆盖。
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
                    恢复继承角色基线 (DELETE /permissions)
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
                  保存个体覆盖 (custom)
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
              角色编码：{roleMenuTarget?.role.code} · 修改后自动同步所有处于 role 继承模式的管理员。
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

      {/* 720px 操作审计日志按需报文检视抽屉 (GET /api/system/operation-logs/:id) */}
      <Sheet
        open={Boolean(logDetail)}
        onOpenChange={(op) => !op && setLogDetail(null)}
      >
        <SheetContent size='lg'>
          <SheetHeader>
            <SheetTitle>安全操作审计详情 · #{logDetail?.id}</SheetTitle>
            <SheetDescription className='font-mono'>
              trackId: {logDetail?.trackId || '-'}
            </SheetDescription>
          </SheetHeader>
          {logDetail && (
            <div className='flex-1 space-y-4 overflow-y-auto p-5 text-xs'>
              <dl className='grid grid-cols-1 gap-3 rounded-[10px] border border-[var(--surface-border)] p-4 sm:grid-cols-2'>
                <div>
                  <dt className='text-[var(--foreground-tertiary)]'>操作人</dt>
                  <dd className='mt-0.5 font-mono font-medium'>
                    @{logDetail.operatorName} (#{logDetail.operatorId})
                  </dd>
                </div>
                <div>
                  <dt className='text-[var(--foreground-tertiary)]'>发生时间</dt>
                  <dd className='mt-0.5 font-mono tabular-nums'>
                    {logDetail.createdAt}
                  </dd>
                </div>
                <div>
                  <dt className='text-[var(--foreground-tertiary)]'>
                    HTTP 方法与路由
                  </dt>
                  <dd className='mt-0.5 font-mono'>
                    {logDetail.method} {logDetail.path}
                  </dd>
                </div>
                <div>
                  <dt className='text-[var(--foreground-tertiary)]'>
                    来源客户端 IP
                  </dt>
                  <dd className='mt-0.5 font-mono tabular-nums'>
                    {logDetail.ip || '-'}
                  </dd>
                </div>
                <div className='sm:col-span-2'>
                  <dt className='text-[var(--foreground-tertiary)]'>
                    User-Agent
                  </dt>
                  <dd className='mt-0.5 break-all font-mono text-[var(--foreground-secondary)]'>
                    {logDetail.ua || '-'}
                  </dd>
                </div>
              </dl>

              <CodeViewer
                title={`${logDetail.method || 'POST'} ${logDetail.path || ''}`}
                statusBadge={logDetail.action}
                statusTone='info'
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
                : '新建后台管理员'}
            </DialogTitle>
          </DialogHeader>
          <div className='space-y-3.5'>
            <div className='grid grid-cols-2 gap-3'>
              <div className='space-y-1.5'>
                <Label>管理员登录名</Label>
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
              <Label>绑定 RBAC 角色（至少勾选 1 个）</Label>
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
              <span>允许登录后台（自我保护与最后超管保底自动校验）</span>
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
                  notifyAdminError(err, '保存管理员被安全红线拦截')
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
              {editingRole ? '编辑角色信息' : '新建 RBAC 角色'}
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
              <Label>职责备注</Label>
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
