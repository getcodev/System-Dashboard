import { useMemo, useState } from 'react'
import {
  type ColumnDef,
  type PaginationState,
  type SortingState,
  useTable,
} from '@tanstack/react-table'
import {
  Activity,
  Edit3,
  KeyRound,
  Lock,
  Plus,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react'
import { appMessage } from '@/lib/feedback'
import { cn } from '@/lib/utils'
import {
  type AdminAccountItem,
  useMockStore,
} from '@/mocks/mock-db'
import { CheckableTag, PermissionTree } from '@/components/biz'
import {
  type DataTableFeatures,
  dataTableFeatures,
  DataTableFilterCard,
  DataTablePanel,
} from '@/components/data-table'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { PasswordInput } from '@/components/password-input'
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
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

export function AdminsGovernance() {
  const admins = useMockStore((s) => s.admins)
  const roles = useMockStore((s) => s.roles)
  const operationLogs = useMockStore((s) => s.operationLogs)
  const upsertAdmin = useMockStore((s) => s.upsertAdminAccount)
  const toggleAdminStatus = useMockStore((s) => s.toggleAdminStatus)
  const saveAdminPermissions = useMockStore((s) => s.saveAdminPermissions)

  const [sorting, setSorting] = useState<SortingState>([])
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const [globalFilter, setGlobalFilter] = useState('')

  // 新建/编辑管理员弹窗
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<AdminAccountItem | null>(null)
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [capsWarn, setCapsWarn] = useState(false)
  const [pickedRoles, setPickedRoles] = useState<string[]>(['ops_director'])

  // 960px 个体权限微调弹窗
  const [permTarget, setPermTarget] = useState<AdminAccountItem | null>(null)
  const [permMode, setPermMode] = useState<'follow_role' | 'custom_override'>(
    'follow_role'
  )
  const [permSelection, setPermSelection] = useState<string[]>([])

  // 操作轨迹抽屉
  const [logTarget, setLogTarget] = useState<AdminAccountItem | null>(null)

  const getBaselinePerms = (roleCodes: string[]) => {
    const matched = roles.filter((r) => roleCodes.includes(r.code))
    return new Set(matched.flatMap((r) => r.permIds))
  }

  const openAdminForm = (adm?: AdminAccountItem) => {
    if (adm) {
      setEditing(adm)
      setUsername(adm.username)
      setDisplayName(adm.displayName)
      setPhone(adm.phone)
      setPassword('')
      setPickedRoles(adm.roleCodes)
    } else {
      setEditing(null)
      setUsername('')
      setDisplayName('')
      setPhone('')
      setPassword('Getfa@2027')
      setPickedRoles(['ops_director'])
    }
    setCapsWarn(false)
    setFormOpen(true)
  }

  const openPermModal = (adm: AdminAccountItem) => {
    setPermTarget(adm)
    setPermMode(adm.permMode)
    const base = Array.from(getBaselinePerms(adm.roleCodes))
    setPermSelection(
      adm.permMode === 'custom_override' ? [...adm.overridePerms] : base
    )
  }

  const columns = useMemo<ColumnDef<DataTableFeatures, AdminAccountItem>[]>(
    () => [
      {
        accessorKey: 'displayName',
        header: () => <span>管理员姓名 / 登录账号</span>,
        cell: ({ row }) => {
          const a = row.original
          return (
            <div className='min-w-[190px]'>
              <div className='flex items-center gap-1.5'>
                <span className='font-medium text-[var(--foreground-strong)]'>
                  {a.displayName}
                </span>
                {a.isSuperAdmin && (
                  <Badge variant='primary'>
                    <Lock className='me-0.5 size-2.5' />
                    系统内置超管
                  </Badge>
                )}
              </div>
              <div className='mt-0.5 font-mono text-xs text-[var(--foreground-muted)]'>
                {a.username} · {a.phone}
              </div>
            </div>
          )
        },
      },
      {
        id: 'roles',
        header: () => <span>绑定角色</span>,
        cell: ({ row }) => (
          <div className='flex flex-wrap gap-1'>
            {row.original.roleNames.map((rn) => (
              <Badge key={rn} variant='info'>
                {rn}
              </Badge>
            ))}
          </div>
        ),
      },
      {
        id: 'permMode',
        header: () => <span>权限覆盖模式</span>,
        cell: ({ row }) => {
          const a = row.original
          if (a.permMode === 'follow_role') {
            return <Badge variant='neutral'>完全跟随角色</Badge>
          }
          const base = getBaselinePerms(a.roleCodes)
          const extra = a.overridePerms.filter((p) => !base.has(p)).length
          const removed = Array.from(base).filter(
            (p) => !a.overridePerms.includes(p)
          ).length
          return (
            <div className='flex items-center gap-1'>
              <Badge variant='primary'>个体特批覆盖</Badge>
              {extra > 0 && (
                <span className='rounded-[4px] bg-[var(--success-bg)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--success-fg)]'>
                  +{extra}
                </span>
              )}
              {removed > 0 && (
                <span className='rounded-[4px] bg-[var(--warning-bg)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--warning-fg)]'>
                  -{removed}
                </span>
              )}
            </div>
          )
        },
      },
      {
        accessorKey: 'loginCount',
        header: () => <span className='block text-end'>登录次数 / 最近 IP</span>,
        meta: { className: 'text-end font-mono tabular-nums' },
        cell: ({ row }) => (
          <div className='font-mono text-xs tabular-nums'>
            <div>{row.original.loginCount} 次</div>
            <div className='text-[var(--foreground-muted)]'>
              {row.original.lastLoginAt} · {row.original.lastLoginIp}
            </div>
          </div>
        ),
      },
      {
        id: 'enabled',
        header: () => <span>状态</span>,
        meta: { className: 'ps-6' },
        cell: ({ row }) => {
          const a = row.original
          if (a.isSuperAdmin) {
            return (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span tabIndex={0} className='inline-flex items-center gap-2'>
                    <Switch checked={true} disabled />
                    <StatusBadge tone='success' label='超管锁定' />
                  </span>
                </TooltipTrigger>
                <TooltipContent>
                  系统内置超级管理员受安全基线保护，不可停用或物理删除
                </TooltipContent>
              </Tooltip>
            )
          }
          return (
            <div className='flex items-center gap-2'>
              <Switch
                checked={a.enabled}
                onCheckedChange={() => {
                  toggleAdminStatus(a.id)
                  appMessage.info(`已切换管理员「${a.displayName}」登录状态`)
                }}
              />
              <StatusBadge
                tone={a.enabled ? 'success' : 'neutral'}
                label={a.enabled ? '正常' : '已停用'}
              />
            </div>
          )
        },
      },
      {
        id: 'actions',
        header: () => <span className='block text-end'>治理操作</span>,
        meta: {
          className:
            'sticky end-0 z-[1] bg-[var(--surface)] text-end shadow-[-1px_0_0_var(--row-border)]',
          thClassName:
            'sticky end-0 z-[2] bg-[var(--surface-muted)] text-end shadow-[-1px_0_0_var(--surface-border)]',
        },
        cell: ({ row }) => {
          const a = row.original
          return (
            <div className='inline-flex items-center gap-1.5'>
              {a.isSuperAdmin ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span tabIndex={0} className='inline-flex'>
                      <Button type='button' variant='outline' size='xs' disabled>
                        <ShieldCheck className='size-3' />
                        全量权限
                      </Button>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>
                    超级管理员默认拥有全量权限，无需个体微调
                  </TooltipContent>
                </Tooltip>
              ) : (
                <Button
                  type='button'
                  variant='soft'
                  size='xs'
                  onClick={() => openPermModal(a)}
                >
                  <KeyRound className='size-3' />
                  个体权限微调
                </Button>
              )}

              <Button
                type='button'
                variant='outline'
                size='xs'
                onClick={() => openAdminForm(a)}
              >
                <Edit3 className='size-3' />
                编辑
              </Button>

              <Button
                type='button'
                variant='outline'
                size='xs'
                onClick={() => setLogTarget(a)}
              >
                <Activity className='size-3' />
                操作轨迹
              </Button>
            </div>
          )
        },
      },
    ],
    [roles, toggleAdminStatus]
  )

  const table = useTable({
    features: dataTableFeatures,
    data: admins,
    columns,
    state: { sorting, pagination, globalFilter },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    onGlobalFilterChange: setGlobalFilter,
  })

  const targetBaseline = permTarget
    ? getBaselinePerms(permTarget.roleCodes)
    : undefined

  return (
    <>
      <TopBar section='权限与超管治理' title='管理员管理' />
      <Main>
        <DataTableFilterCard
          table={table}
          searchPlaceholder='搜索管理员姓名、登录账号或手机号...'
        />
        <DataTablePanel
          table={table}
          entityLabel='位后台管理员'
          actions={
            <Button type='button' size='sm' onClick={() => openAdminForm()}>
              <Plus className='size-3.5' />
              新建管理员
            </Button>
          }
        />
      </Main>

      {/* 新建/编辑管理员弹窗（含 PasswordInput CapsLock 检测） */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>
              {editing ? '编辑管理员账号' : '新建后台管理员账号'}
            </DialogTitle>
          </DialogHeader>
          <div className='space-y-3.5 pt-1'>
            <div className='space-y-1.5'>
              <Label className='text-xs'>显示姓名</Label>
              <Input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder='例如：张审核'
              />
            </div>
            <div className='space-y-1.5'>
              <Label className='text-xs'>登录账号 (邮箱)</Label>
              <Input
                value={username}
                disabled={Boolean(editing?.isSuperAdmin)}
                onChange={(e) => setUsername(e.target.value)}
                placeholder='例如：kyc.zhang@getfa.cn'
                className='font-mono'
              />
            </div>
            <div className='space-y-1.5'>
              <Label className='text-xs'>安全手机号</Label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className='font-mono'
              />
            </div>
            <div className='space-y-1.5'>
              <Label className='text-xs'>
                {editing ? '重置登录密码（留空不修改）' : '初始登录密码'}
              </Label>
              <PasswordInput
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onCapsLockChange={setCapsWarn}
                placeholder='至少 8 位高强度密码'
              />
              {capsWarn && (
                <div className='text-xs text-[var(--warning-fg)]'>
                  检测到 CapsLock 大写锁定已开启
                </div>
              )}
            </div>
            <div className='space-y-1.5'>
              <Label className='text-xs'>分配角色（可多角色叠加）</Label>
              <div className='flex flex-wrap gap-1.5'>
                {roles
                  .filter((r) => !r.isSuperAdmin)
                  .map((role) => (
                    <CheckableTag
                      key={role.code}
                      checked={pickedRoles.includes(role.code)}
                      onCheckedChange={(on) =>
                        setPickedRoles((prev) =>
                          on
                            ? [...prev, role.code]
                            : prev.filter((x) => x !== role.code)
                        )
                      }
                    >
                      {role.name}
                    </CheckableTag>
                  ))}
              </div>
            </div>
          </div>
          <DialogFooter className='border-t border-[var(--row-border)] pt-3.5'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => setFormOpen(false)}
            >
              取消
            </Button>
            <Button
              type='button'
              size='sm'
              onClick={() => {
                if (!username.trim() || !displayName.trim()) {
                  appMessage.warning('请完整填写姓名与登录账号')
                  return
                }
                upsertAdmin({
                  id: editing?.id,
                  username: username.trim(),
                  displayName: displayName.trim(),
                  phone: phone.trim() || '13800008888',
                  roleCodes:
                    pickedRoles.length > 0 ? pickedRoles : ['ops_director'],
                })
                setFormOpen(false)
                appMessage.success('管理员账号配置已保存')
              }}
            >
              保存管理员
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 960px (size="lg") 个体权限微调弹窗（集成 PermissionTree +特批 / -禁用 差异矩阵） */}
      <Dialog
        open={Boolean(permTarget)}
        onOpenChange={(o) => !o && setPermTarget(null)}
      >
        <DialogContent size='lg'>
          {permTarget && (
            <>
              <DialogHeader>
                <DialogTitle>
                  个体权限覆盖矩阵 · {permTarget.displayName} ({permTarget.username})
                </DialogTitle>
                <DialogDescription>
                  基线角色：{permTarget.roleNames.join('、')}。实时高亮相对于角色基线的 +特批（绿）与 -禁用（琥珀）覆盖项。
                </DialogDescription>
              </DialogHeader>

              <div className='flex flex-wrap items-center justify-between gap-2 pb-1'>
                <div className='inline-flex h-8 items-center rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-0.5 text-xs'>
                  <button
                    type='button'
                    onClick={() => {
                      setPermMode('follow_role')
                      setPermSelection(Array.from(targetBaseline || []))
                    }}
                    className={cn(
                      'h-full rounded-[6px] px-3 transition-colors',
                      permMode === 'follow_role'
                        ? 'bg-[var(--surface)] font-medium text-foreground shadow-xs'
                        : 'text-[var(--foreground-tertiary)]'
                    )}
                  >
                    完全跟随所选角色
                  </button>
                  <button
                    type='button'
                    onClick={() => setPermMode('custom_override')}
                    className={cn(
                      'h-full rounded-[6px] px-3 transition-colors',
                      permMode === 'custom_override'
                        ? 'bg-[var(--surface)] font-medium text-primary shadow-xs'
                        : 'text-[var(--foreground-tertiary)]'
                    )}
                  >
                    自定义个体覆盖
                  </button>
                </div>

                <Button
                  type='button'
                  variant='outline'
                  size='xs'
                  onClick={() => {
                    setPermSelection(Array.from(targetBaseline || []))
                    appMessage.info('已重置为基线角色默认权限集')
                  }}
                >
                  <RotateCcw className='size-3' />
                  一键重置回角色默认
                </Button>
              </div>

              <div className='max-h-[420px] overflow-y-auto pe-1'>
                <PermissionTree
                  value={permSelection}
                  onChange={(next) => {
                    setPermMode('custom_override')
                    setPermSelection(next)
                  }}
                  baselineIds={targetBaseline}
                  readOnly={permMode === 'follow_role'}
                />
              </div>

              <DialogFooter className='border-t border-[var(--row-border)] pt-3.5'>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => setPermTarget(null)}
                >
                  取消
                </Button>
                <Button
                  type='button'
                  size='sm'
                  onClick={() => {
                    saveAdminPermissions(
                      permTarget.id,
                      permMode,
                      permSelection
                    )
                    setPermTarget(null)
                    appMessage.success(
                      `已保存「${permTarget.displayName}」的权限快照`
                    )
                  }}
                >
                  保存权限覆盖
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* 该管理员专属操作轨迹抽屉 */}
      <Sheet
        open={Boolean(logTarget)}
        onOpenChange={(o) => !o && setLogTarget(null)}
      >
        <SheetContent size='lg' className='flex flex-col'>
          {logTarget && (
            <>
              <SheetHeader>
                <SheetTitle>
                  管理员安全审计轨迹 · {logTarget.displayName}
                </SheetTitle>
              </SheetHeader>
              <div className='flex-1 space-y-3 overflow-y-auto p-5'>
                {operationLogs
                  .filter((l) => l.operator === logTarget.displayName)
                  .map((log) => (
                    <div
                      key={log.id}
                      className='rounded-[8px] border border-[var(--surface-border)] p-3.5 text-xs'
                    >
                      <div className='flex items-center justify-between'>
                        <Badge variant='neutral'>{log.module}</Badge>
                        <span className='font-mono text-[var(--foreground-muted)] tabular-nums'>
                          {log.time}
                        </span>
                      </div>
                      <div className='mt-1.5 text-[13px] font-medium text-foreground'>
                        {log.action}
                      </div>
                      <div className='mt-1 font-mono text-[var(--foreground-tertiary)]'>
                        {log.method} {log.path} · HTTP {log.httpStatus} ·{' '}
                        {log.trackId}
                      </div>
                    </div>
                  ))}
              </div>
              <SheetFooter>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => setLogTarget(null)}
                >
                  关闭
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}
