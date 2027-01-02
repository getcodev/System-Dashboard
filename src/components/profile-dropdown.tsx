import { useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import {
  BookOpen,
  ChevronDown,
  KeyRound,
  LogOut,
  Settings,
  User,
} from 'lucide-react'
import { appMessage } from '@/lib/feedback'
import { useMockStore } from '@/mocks/mock-db'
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export function ProfileDropdown() {
  const navigate = useNavigate()
  const currentUser = useMockStore((s) => s.currentUser)
  const logout = useMockStore((s) => s.logout)
  const setConfigDrawerOpen = useUiPrefsStore((s) => s.setConfigDrawerOpen)
  const [accountOpen, setAccountOpen] = useState(false)

  const initial = (currentUser.name || '林').slice(0, 1).toUpperCase()

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <button
            type='button'
            aria-label='当前登录账号'
            className='group/user -me-1 inline-flex h-9 items-center gap-2 rounded-[8px] ps-1.5 pe-2 transition-[background-color,transform] duration-150 outline-none hover:bg-[var(--surface-hover)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] active:scale-[0.98] data-[state=open]:bg-[var(--surface-hover)]'
          >
            <span className='relative grid size-7 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
              <span>{initial}</span>
              <i
                aria-hidden='true'
                className='absolute -end-px -bottom-px size-2 rounded-full border-[1.5px] border-[var(--surface)] bg-[var(--success)]'
              />
            </span>
            <span className='hidden max-w-[112px] truncate text-[13px] leading-5 text-foreground sm:inline'>
              {currentUser.name}
            </span>
            <ChevronDown className='hidden size-3.5 text-[var(--foreground-muted)] transition-transform duration-150 group-hover/user:text-[var(--foreground-secondary)] group-data-[state=open]/user:rotate-180 group-data-[state=open]/user:text-foreground sm:inline-block' />
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent className='w-[236px]' align='end'>
          <div className='mb-1 flex items-center gap-2.5 border-b border-[var(--row-border)] px-2.5 pt-2 pb-2.5'>
            <span className='relative grid size-7 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
              <span>{initial}</span>
              <i
                aria-hidden='true'
                className='absolute -end-px -bottom-px size-2 rounded-full border-[1.5px] border-[var(--surface)] bg-[var(--success)]'
              />
            </span>
            <div className='min-w-0 flex-1'>
              <div className='flex items-center gap-1.5'>
                <span className='truncate text-[13px] font-medium text-[var(--foreground-strong)]'>
                  {currentUser.name}
                </span>
                <Badge
                  variant='primary'
                  className='h-[18px] px-1.5 text-[11px]'
                >
                  {currentUser.role}
                </Badge>
              </div>
              <div className='truncate font-mono text-xs text-[var(--foreground-muted)]'>
                {currentUser.account}
              </div>
            </div>
          </div>

          <DropdownMenuItem onClick={() => setAccountOpen(true)}>
            <User className='size-[15px]' />
            账号与会话安全
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setConfigDrawerOpen(true)}>
            <Settings className='size-[15px]' />
            外观与密度调校
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to='/design-system'>
              <BookOpen className='size-[15px]' />
              量化令牌与组件规范
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link to='/sign-in'>
              <KeyRound className='size-[15px]' />
              会员 / 后台登录页预览
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem
            variant='destructive'
            onClick={() => {
              logout()
              appMessage.info('已安全退出当前会话')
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
            <DialogTitle>当前登录账号与会话安全</DialogTitle>
          </DialogHeader>
          <dl className='grid grid-cols-1 gap-x-6 gap-y-4 pt-1 text-sm sm:grid-cols-2'>
            <div>
              <dt className='text-xs text-[var(--foreground-tertiary)]'>
                当前显示名
              </dt>
              <dd className='mt-0.5 font-medium text-[var(--foreground-strong)]'>
                {currentUser.name}
              </dd>
            </div>
            <div>
              <dt className='text-xs text-[var(--foreground-tertiary)]'>
                登录凭据
              </dt>
              <dd className='mt-0.5 font-mono text-foreground'>
                {currentUser.account}
              </dd>
            </div>
            <div>
              <dt className='text-xs text-[var(--foreground-tertiary)]'>
                角色与认证域
              </dt>
              <dd className='mt-0.5 flex items-center gap-2'>
                <Badge variant='primary'>{currentUser.role}</Badge>
                <span className='font-mono text-xs text-[var(--foreground-tertiary)]'>
                  Realm: {currentUser.realm}
                </span>
              </dd>
            </div>
            <div>
              <dt className='text-xs text-[var(--foreground-tertiary)]'>
                会话保护
              </dt>
              <dd className='mt-0.5 text-[var(--success-fg)]'>
                JWT + 双因素已验证
              </dd>
            </div>
            <div>
              <dt className='text-xs text-[var(--foreground-tertiary)]'>
                本次登录 IP
              </dt>
              <dd className='mt-0.5 font-mono text-foreground tabular-nums'>
                115.236.182.42（杭州）
              </dd>
            </div>
            <div>
              <dt className='text-xs text-[var(--foreground-tertiary)]'>
                令牌有效期
              </dt>
              <dd className='mt-0.5 font-mono text-foreground tabular-nums'>
                剩余 7h 42m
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
            <Button
              type='button'
              size='sm'
              onClick={() => {
                setAccountOpen(false)
                void navigate({ to: '/sign-in' })
              }}
            >
              <KeyRound className='size-3.5' />
              切换账号 / 预览登录页
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
