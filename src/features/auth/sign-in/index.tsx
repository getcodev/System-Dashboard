import { useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
} from 'lucide-react'
import { appMessage } from '@/lib/feedback'
import {
  AdminApiError,
  authAdminService,
  notifyAdminError,
} from '@/services/admin'
import { PasswordInput } from '@/components/password-input'
import { ThemeSwitch } from '@/components/theme-switch'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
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
import { StatusIcon } from '@/components/ui/status-icon'

const DEMO_ACCOUNTS = [
  { username: 'admin', role: '超级管理员 (*)', desc: '全量 13 项菜单与写权限' },
  { username: 'ops_lin', role: '运营主管', desc: '无超管安全与存储权限' },
  { username: 'audit_chen', role: '实名风控专员', desc: '仅实名审核与账本查询' },
  { username: 'ops_intern_zhou', role: '已停用账号', desc: '触发 403 停用拦截' },
] as const

export function SignIn() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/(auth)/sign-in' })

  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('Admin@2026')
  const [rememberName, setRememberName] = useState(true)
  const [capsLockOn, setCapsLockOn] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorBanner, setErrorBanner] = useState<{
    code: string
    status: number
    message: string
  } | null>(null)
  const [resetHelpOpen, setResetHelpOpen] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!username.trim() || !password.trim()) {
      appMessage.warning('请输入管理员账号与登录密码')
      return
    }
    setSubmitting(true)
    setErrorBanner(null)
    try {
      const res = await authAdminService.login({
        username: username.trim(),
        password,
      })
      if (rememberName) {
        try {
          window.localStorage.setItem('getfa_admin_last_user', username.trim())
        } catch {
          // ignore
        }
      }
      appMessage.success(`欢迎回来，${res.admin.username}（Realm: admin）`)
      const redirectTarget = search.redirect || '/'
      await navigate({ to: redirectTarget as '/' })
    } catch (err) {
      const normalized = notifyAdminError(err, '后台登录校验未通过')
      if (normalized instanceof AdminApiError) {
        setErrorBanner({
          code: String(normalized.code),
          status: normalized.httpStatus,
          message: normalized.message,
        })
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className='relative flex min-h-svh flex-col justify-between bg-[var(--background)] px-4 py-6 sm:px-8'>
      {/* 顶部轻量栏 */}
      <div className='mx-auto flex w-full max-w-[1080px] items-center justify-between'>
        <div className='flex items-center gap-2.5'>
          <span className='grid size-8 place-items-center rounded-[8px] bg-primary text-primary-foreground'>
            <Sparkles className='size-4 stroke-[1.8]' />
          </span>
          <div>
            <div className='text-[14px] leading-5 font-medium text-[var(--foreground-strong)]'>
              星辰发 · 总管理后台
            </div>
            <div className='font-mono text-[11px] text-[var(--foreground-muted)]'>
              Realm: admin · 双域会话物理隔离
            </div>
          </div>
        </div>
        <ThemeSwitch />
      </div>

      {/* 主体登录双栏工作卡（无虚构 TOTP Tab，无手绘图形验证码） */}
      <div className='mx-auto my-8 grid w-full max-w-[920px] overflow-hidden rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] shadow-[var(--shadow-card)] md:grid-cols-[1fr_420px]'>
        {/* 左侧：真实治理边界与演示账号快切说明 */}
        <div className='flex flex-col justify-between border-b border-[var(--row-border)] bg-[var(--surface-muted)] p-7 md:border-e md:border-b-0'>
          <div className='space-y-4'>
            <Badge variant='primary'>封闭式 RBAC 运维控制面</Badge>
            <h1 className='text-[20px] leading-[28px] font-medium tracking-[-0.01em] text-[var(--foreground-strong)]'>
              多端商业化、AI 模型资源池与算力账本统一治理中心
            </h1>
            <p className='text-[13px] leading-[22px] text-[var(--foreground-secondary)]'>
              本系统仅面向星辰发内部授权运营、风控审核与基础设施超管开放。所有写操作均携带请求追踪号写入不可篡改安全审计台账。
            </p>

            <div className='space-y-2 pt-2'>
              <div className='text-xs font-medium text-[var(--foreground-tertiary)]'>
                点击填充 RBAC 联调测试账号（默认密码 Admin@2026）：
              </div>
              <div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
                {DEMO_ACCOUNTS.map((item) => {
                  const selected = username === item.username
                  return (
                    <button
                      key={item.username}
                      type='button'
                      onClick={() => {
                        setUsername(item.username)
                        setPassword('Admin@2026')
                        setErrorBanner(null)
                      }}
                      className={`flex flex-col items-start rounded-[8px] border p-2.5 text-start transition-colors ${
                        selected
                          ? 'border-primary bg-[var(--primary-subtle)]'
                          : 'border-[var(--surface-border)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div className='flex w-full items-center justify-between gap-1'>
                        <span className='font-mono text-xs font-medium text-[var(--foreground-strong)]'>
                          {item.username}
                        </span>
                        <span className='text-[11px] text-primary'>
                          {item.role}
                        </span>
                      </div>
                      <span className='mt-0.5 text-[11px] text-[var(--foreground-tertiary)]'>
                        {item.desc}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <div className='mt-6 flex items-center gap-2 border-t border-[var(--row-border)] pt-4 text-xs text-[var(--foreground-tertiary)]'>
            <ShieldCheck className='size-4 shrink-0 text-[var(--success)]' />
            <span>
              内置 15 分钟 / 5 次连续密码错误 <code className='font-mono'>429 RATE_LIMITED</code> 防暴力破解保护
            </span>
          </div>
        </div>

        {/* 右侧：纯净账号密码认证表单 */}
        <div className='flex flex-col justify-center p-7 sm:p-8'>
          <div className='mb-6'>
            <div className='text-[17px] leading-6 font-medium text-[var(--foreground-strong)]'>
              管理员身份登录
            </div>
            <div className='mt-1 text-xs text-[var(--foreground-tertiary)]'>
              POST /api/auth/admin/login · 签发独立 admin 域访问令牌
            </div>
          </div>

          {errorBanner && (
            <Alert variant='danger' className='mb-4'>
              <StatusIcon
                tone={errorBanner.status === 429 ? 'warning' : 'danger'}
                size={16}
              />
              <div className='min-w-0 flex-1'>
                <AlertTitle className='tabular-nums'>
                  认证拦截（HTTP {errorBanner.status} · {errorBanner.code}）
                </AlertTitle>
                <AlertDescription>{errorBanner.message}</AlertDescription>
              </div>
            </Alert>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className='space-y-4'>
            <div className='space-y-1.5'>
              <Label htmlFor='admin-username'>管理员用户名</Label>
              <div className='relative flex items-center'>
                <UserIcon
                  aria-hidden='true'
                  className='pointer-events-none absolute start-3 size-4 text-[var(--foreground-muted)]'
                />
                <Input
                  id='admin-username'
                  size='lg'
                  autoComplete='username'
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder='请输入后台管理员账号'
                  className='ps-9 font-mono'
                />
              </div>
            </div>

            <div className='space-y-1.5'>
              <div className='flex items-center justify-between'>
                <Label htmlFor='admin-password'>登录密码</Label>
                <button
                  type='button'
                  onClick={() => setResetHelpOpen(true)}
                  className='text-xs text-primary hover:underline'
                >
                  忘记密码？
                </button>
              </div>
              <PasswordInput
                id='admin-password'
                size='lg'
                autoComplete='current-password'
                leadingIcon={<Lock className='size-4' />}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onCapsLockChange={setCapsLockOn}
                placeholder='请输入登录密码'
              />
              {capsLockOn && (
                <div className='flex items-center gap-1.5 pt-0.5 text-xs text-[var(--warning-fg)]'>
                  <StatusIcon tone='warning' size={14} />
                  <span>检测到键盘大写锁定（Caps Lock）已开启</span>
                </div>
              )}
            </div>

            <div className='flex items-center justify-between pt-0.5'>
              <div className='flex items-center gap-2'>
                <Checkbox
                  id='remember-admin-name'
                  checked={rememberName}
                  onCheckedChange={(v) => setRememberName(Boolean(v))}
                />
                <Label
                  htmlFor='remember-admin-name'
                  className='cursor-pointer text-xs font-normal text-[var(--foreground-secondary)]'
                >
                  在此设备记住管理员账号
                </Label>
              </div>

              <button
                type='button'
                onClick={() => {
                  setPassword('wrong_pass_probe')
                  appMessage.info('已填入错误密码，连续点击登录 5 次可实测 429 锁定')
                }}
                className='text-xs text-[var(--foreground-muted)] hover:text-foreground'
              >
                模拟输错测 429
              </button>
            </div>

            <Button
              type='submit'
              size='lg'
              loading={submitting}
              className='mt-1 w-full'
            >
              <KeyRound className='size-4' />
              登录总管理后台
            </Button>
          </form>
        </div>
      </div>

      <div className='mx-auto text-center font-mono text-xs text-[var(--foreground-muted)] tabular-nums'>
        Getfa Admin Control Plane v2.0 · MySQL 5.7.26 Compatible Contract
      </div>

      {/* 封闭式 RBAC 忘记密码引导弹窗 */}
      <Dialog open={resetHelpOpen} onOpenChange={setResetHelpOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>后台管理员密码重置说明</DialogTitle>
            <DialogDescription>
              总管理后台采用封闭式超管授权机制，不开放外部自助找回或公开注册通道。
            </DialogDescription>
          </DialogHeader>
          <div className='space-y-2.5 rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-3.5 text-[13px] leading-[21px] text-[var(--foreground-secondary)]'>
            <div>
              1. <strong>普通运营 / 审核管理员</strong>：请联系系统超级管理员进入「超管权限与审计 → 管理员管理」执行密码重置。
            </div>
            <div>
              2. <strong>超级管理员应急恢复</strong>：请由运维工程师登录生产宿主机通过服务端受控运维脚本重置口令并登记安全审计单。
            </div>
            <div>
              3. <strong>429 限流自动解锁</strong>：连续 5 次输错触发的限流保护将在 15 分钟窗口到期后自动解除（右上角或 <code className='font-mono'>Ctrl+K</code> 重置仿真数据亦可立即清零）。
            </div>
          </div>
          <DialogFooter>
            <Button
              type='button'
              size='sm'
              onClick={() => setResetHelpOpen(false)}
            >
              我已知晓
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
