import { useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import {
  BookOpen,
  ChevronDown,
  LogOut,
  Settings,
  Shield,
  User,
} from 'lucide-react'
import { appMessage } from '@/lib/feedback'
import { authAdminService, useAdminSession } from '@/services/admin'
import { useUiPrefsStore } from '@/stores/ui-prefs-store'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const DEMO_RBAC_ACCOUNTS = [
  { username: 'admin', label: 'admin（超管 * 全权限）' },
  { username: 'ops_lin', label: 'ops_lin（运营主管 · 无超管模块）' },
  { username: 'audit_chen', label: 'audit_chen（实名风控专员 · 裁剪菜单）' },
] as const

export function ProfileDropdown() {
  const navigate = useNavigate()
  const session = useAdminSession()
  const setConfigDrawerOpen = useUiPrefsStore((s) => s.setConfigDrawerOpen)
  const [accountOpen, setAccountOpen] = useState(false)

  const initial = (session.username || 'A').slice(0, 1).toUpperCase()
  const primaryRoleName = session.roles[0]?.name || '管理员'

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <button
            type='button'
            aria-label='当前登录管理员'
            className='group/user -me-1 inline-flex h-9 items-center gap-2 rounded-[8px] ps-1.5 pe-2 transition-[background-color,transform] duration-150 outline-none hover:bg-[var(--surface-hover)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] active:scale-[0.98] data-[state=open]:bg-[var(--surface-hover)]'
          >
            <span className='relative grid size-7 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] font-mono text-xs font-medium text-primary'>
              <span>{initial}</span>
              <i
                aria-hidden='true'
                className='absolute -end-px -bottom-px size-2 rounded-full border-[1.5px] border-[var(--surface)] bg-[var(--success)]'
              />
            </span>
            <span className='hidden max-w-[116px] truncate text-[13px] leading-5 text-foreground sm:inline'>
              {session.username}
            </span>
            <ChevronDown className='hidden size-3.5 text-[var(--foreground-muted)] transition-transform duration-150 group-hover/user:text-[var(--foreground-secondary)] group-data-[state=open]/user:rotate-180 group-data-[state=open]/user:text-foreground sm:inline-block' />
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent className='w-[252px]' align='end'>
          <div className='mb-1 flex items-center gap-2.5 border-b border-[var(--row-border)] px-2.5 pt-2 pb-2.5'>
            <span className='relative grid size-7 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] font-mono text-xs font-medium text-primary'>
              <span>{initial}</span>
              <i
                aria-hidden='true'
                className='absolute -end-px -bottom-px size-2 rounded-full border-[1.5px] border-[var(--surface)] bg-[var(--success)]'
              />
            </span>
            <div className='min-w-0 flex-1'>
              <div className='flex items-center gap-1.5'>
                <span className='truncate font-mono text-[13px] font-medium text-[var(--foreground-strong)]'>
                  {session.username}
                </span>
                <Badge
                  variant='primary'
                  className='h-[18px] px-1.5 text-[11px]'
                >
                  {primaryRoleName}
                </Badge>
              </div>
              <div className='truncate font-mono text-xs text-[var(--foreground-muted)] tabular-nums'>
                Realm: {session.realm} · ID #{session.id}
              </div>
            </div>
          </div>

          <DropdownMenuItem onClick={() => setAccountOpen(true)}>
            <User className='size-[15px]' />
            会话身份与权限明细
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setConfigDrawerOpen(true)}>
            <Settings className='size-[15px]' />
            外观与密度调校
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to='/design-system'>
              <BookOpen className='size-[15px]' />
              量化令牌与组件规范画廊
            </Link>
          </DropdownMenuItem>

          <DropdownMenuSeparator />
          <DropdownMenuLabel className='text-[11px] text-[var(--foreground-muted)]'>
            RBAC 视角快速切换预览
          </DropdownMenuLabel>
          {DEMO_RBAC_ACCOUNTS.map((acc) => (
            <DropdownMenuItem
              key={acc.username}
              onClick={() => {
                authAdminService.switchDemoAdmin(acc.username)
                appMessage.success(`已切换为 ${acc.label} 权限视角`)
              }}
              className='text-xs'
            >
              <Shield className='size-3.5 text-[var(--foreground-tertiary)]' />
              <span className='truncate'>{acc.label}</span>
            </DropdownMenuItem>
          ))}

          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant='destructive'
            onClick={() => {
              authAdminService.logout()
              appMessage.info('已安全退出当前后台会话')
              void navigate({ to: '/sign-in' })
            }}
          >
            <LogOut className='size-[15px]' />
            退出当前登录
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={accountOpen} onOpenChange={setAccountOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>当前管理员会话与 RBAC 权限域</DialogTitle>
          </DialogHeader>
          <dl className='grid grid-cols-1 gap-x-6 gap-y-4 pt-1 text-sm sm:grid-cols-2'>
            <div>
              <dt className='text-xs text-[var(--foreground-tertiary)]'>
                登录用户名
              </dt>
              <dd className='mt-0.5 font-mono font-medium text-[var(--foreground-strong)]'>
                {session.username}
              </dd>
            </div>
            <div>
              <dt className='text-xs text-[var(--foreground-tertiary)]'>
                绑定手机号
              </dt>
              <dd className='mt-0.5 font-mono text-foreground tabular-nums'>
                {session.phone || '未绑定'}
              </dd>
            </div>
            <div>
              <dt className='text-xs text-[var(--foreground-tertiary)]'>
                角色与隔离域
              </dt>
              <dd className='mt-0.5 flex flex-wrap items-center gap-1.5'>
                {session.roles.map((r) => (
                  <Badge key={r.id} variant='primary'>
                    {r.name}
                  </Badge>
                ))}
                <span className='font-mono text-xs text-[var(--foreground-tertiary)]'>
                  Realm: {session.realm}
                </span>
              </dd>
            </div>
            <div>
              <dt className='text-xs text-[var(--foreground-tertiary)]'>
                生效权限节点数
              </dt>
              <dd className='mt-0.5 font-mono text-foreground tabular-nums'>
                {session.isSuperAdmin || session.permissions.includes('*')
                  ? '*（超级管理员全量授权）'
                  : `${session.permissions.length} 项细粒度权限码`}
              </dd>
            </div>
            <div>
              <dt className='text-xs text-[var(--foreground-tertiary)]'>
                最近登录时间
              </dt>
              <dd className='mt-0.5 font-mono text-foreground tabular-nums'>
                {session.lastLoginAt || '-'}
              </dd>
            </div>
            <div>
              <dt className='text-xs text-[var(--foreground-tertiary)]'>
                最近登录 IP
              </dt>
              <dd className='mt-0.5 font-mono text-foreground tabular-nums'>
                {session.lastLoginIp || '-'}
              </dd>
            </div>
          </dl>
          <DialogFooter className='border-t border-[var(--row-border)] pt-3.5'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => setAccountOpen(false)}
            >
              关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
