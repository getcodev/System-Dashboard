import { useEffect, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import {
  ChevronRight,
  Coins,
  Lock,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react'
import { appMessage, appNotify } from '@/lib/feedback'
import { cn } from '@/lib/utils'
import { useMockStore } from '@/mocks/mock-db'
import { PasswordInput } from '@/components/password-input'
import { ThemeSwitch } from '@/components/theme-switch'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from '@/components/ui/input-otp'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export function SignIn() {
  const navigate = useNavigate()
  const setCurrentUser = useMockStore((s) => s.setCurrentUser)

  const [realm, setRealm] = useState<'client' | 'admin'>('client')
  const [method, setMethod] = useState<'pwd' | 'sms' | 'totp'>('pwd')

  const [account, setAccount] = useState(
    () => localStorage.getItem('gf_remember_acc') || 'u138000@getfa.cn'
  )
  const [adminAccount, setAdminAccount] = useState('admin@getfa.cn')
  const [password, setPassword] = useState('getfa2027')
  const [phone, setPhone] = useState('13800138000')
  const [smsCode, setSmsCode] = useState('')
  const [totpCode, setTotpCode] = useState('629041')
  const [remember, setRemember] = useState(true)

  const [capsLock, setCapsLock] = useState(false)
  const [smsLeft, setSmsLeft] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [fieldError, setFieldError] = useState<string | null>(null)

  // Forgot password & Trial apply modals
  const [forgotOpen, setForgotOpen] = useState(false)
  const [trialOpen, setTrialOpen] = useState(false)
  const [trialCompany, setTrialCompany] = useState('')
  const [trialPhone, setTrialPhone] = useState('')

  useEffect(() => {
    if (smsLeft <= 0) return
    const timer = window.setInterval(() => {
      setSmsLeft((n) => (n <= 1 ? 0 : n - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [smsLeft])

  const isMember = realm === 'client'

  const handleRealmChange = (next: 'client' | 'admin') => {
    if (next === realm) return
    setRealm(next)
    setMethod('pwd')
    setFieldError(null)
  }

  const handleSendSms = () => {
    if (!/^1\d{10}$/.test(phone.trim())) {
      setFieldError('请输入有效的 11 位中国大陆手机号')
      appMessage.warning('请输入有效的 11 位中国大陆手机号')
      return
    }
    setFieldError(null)
    setSmsCode('842916')
    setSmsLeft(60)
    appMessage.success('验证码已发送：842916（演示已自动填入）')
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setFieldError(null)

    let loginName = isMember ? '杭州云帆' : '林管理员'
    let loginAcc = isMember ? account.trim() : adminAccount.trim()

    if (method === 'pwd') {
      if (!loginAcc) {
        setFieldError('请输入登录账号')
        return
      }
      if (password.length < 6) {
        setFieldError('登录密码不能少于 6 位')
        return
      }
      loginName = loginAcc.startsWith('admin')
        ? '林管理员'
        : loginAcc.startsWith('audit')
          ? '陈审计'
          : loginAcc.includes('138037')
            ? '深圳星河'
            : isMember
              ? '杭州云帆'
              : loginAcc.split('@')[0] || '管理员'
      if (isMember && remember) {
        localStorage.setItem('gf_remember_acc', loginAcc)
      }
    } else if (method === 'sms') {
      if (!/^1\d{10}$/.test(phone.trim())) {
        setFieldError('请输入有效的 11 位手机号')
        return
      }
      if (!/^\d{6}$/.test(smsCode.trim())) {
        setFieldError('请输入 6 位数字短信验证码')
        return
      }
      loginAcc = phone.trim()
      loginName = '杭州云帆'
    } else {
      if (!adminAccount.trim()) {
        setFieldError('请输入管理员账号')
        return
      }
      if (!/^\d{6}$/.test(totpCode.trim())) {
        setFieldError('请输入 6 位动态安全码')
        return
      }
      loginAcc = adminAccount.trim()
      loginName = loginAcc.startsWith('audit') ? '陈审计' : '林管理员'
    }

    setSubmitting(true)
    window.setTimeout(() => {
      setCurrentUser({
        name: loginName,
        account: loginAcc,
        role: isMember
          ? '旗舰版会员'
          : loginAcc.startsWith('audit')
            ? '风控审计员'
            : '超级管理员',
        realm,
      })
      setSubmitting(false)
      appMessage.success(`欢迎回来，${loginName}（顶栏右上角账号已同步）`)
      void navigate({ to: '/' })
    }, 360)
  }

  const demoAccounts = isMember
    ? [
        {
          title: '杭州云帆 · 旗舰版',
          acc: 'u138000@getfa.cn',
          name: '杭州云帆',
          role: '旗舰版会员',
        },
        {
          title: '深圳星河 · 专业版',
          acc: 'u138037@getfa.cn',
          name: '深圳星河',
          role: '专业版会员',
        },
      ]
    : [
        {
          title: '林管理员 · 超级管理',
          acc: 'admin@getfa.cn',
          name: '林管理员',
          role: '超级管理员',
        },
        {
          title: '陈审计 · 财务风控',
          acc: 'audit@getfa.cn',
          name: '陈审计',
          role: '风控审计员',
        },
      ]

  return (
    <div className='grid min-h-svh w-full grid-cols-1 bg-[var(--surface)] lg:grid-cols-[minmax(420px,45%)_minmax(0,1fr)]'>
      {/* 左侧：深色产品能力遥测展台 */}
      <aside className='gf-auth-showcase relative hidden flex-col justify-between overflow-hidden px-11 py-9 text-slate-200 lg:flex'>
        <div className='flex items-center gap-2.5'>
          <span className='grid size-[34px] place-items-center rounded-[10px] bg-primary text-white shadow-[0_8px_20px_-4px_color-mix(in_srgb,var(--primary)_55%,transparent)]'>
            <Sparkles className='size-[17px]' />
          </span>
          <div>
            <div className='text-[15px] font-medium tracking-[-0.01em] text-white'>
              星辰发 Getfa
            </div>
            <div className='font-mono text-[11px] text-slate-400'>
              MATRIX &amp; CONTENT ENGINE
            </div>
          </div>
        </div>

        <div className='my-auto w-full max-w-[500px] -translate-y-2'>
          <div className='mb-5 text-[25px] leading-[35px] font-medium tracking-[-0.015em] text-white'>
            企业级内容生成与全矩阵同步分发平台
          </div>

          <div className='space-y-3.5 rounded-[14px] border border-white/10 bg-white/[0.045] p-6 shadow-[0_24px_48px_-16px_rgba(0,0,0,0.45)] backdrop-blur-md'>
            <div className='flex items-center justify-between'>
              <span className='text-[13px] text-slate-300'>
                跨平台实时分发吞吐
              </span>
              <span className='rounded-full bg-[#2dd4aa]/12 px-2 py-0.5 font-mono text-xs text-[#2dd4aa]'>
                ● 98.4% 投递成功
              </span>
            </div>

            <div className='grid grid-cols-3 gap-2.5'>
              {[
                { k: '自媒体矩阵', v: '14 平台' },
                { k: 'CMS 官网直连', v: '毫秒回执' },
                { k: '全局模型池', v: '4 路双活' },
              ].map((m) => (
                <div
                  key={m.k}
                  className='rounded-[8px] border border-white/[0.07] bg-white/[0.04] px-3 py-2.5'
                >
                  <div className='text-[11px] text-slate-400'>{m.k}</div>
                  <div className='mt-0.5 font-mono text-lg font-medium text-white tabular-nums'>
                    {m.v}
                  </div>
                </div>
              ))}
            </div>

            <div className='flex flex-wrap gap-1.5'>
              {[
                '微信公众号',
                '小红书专业号',
                '抖音企业号',
                '百家号',
                '知乎专栏',
                'PBootCMS / WordPress',
              ].map((ch) => (
                <span
                  key={ch}
                  className='inline-flex h-[26px] items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-2.5 text-xs text-slate-300'
                >
                  <i className='size-1.5 rounded-full bg-[#377dff]' />
                  {ch}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className='flex flex-wrap gap-4.5 text-xs text-slate-400'>
          <span className='inline-flex items-center gap-1.5'>
            <ShieldCheck className='size-3.5' />双 Realm 认证物理隔离
          </span>
          <span className='inline-flex items-center gap-1.5'>
            <Lock className='size-3.5' />AES-256-GCM 凭据加密
          </span>
          <span className='inline-flex items-center gap-1.5'>
            <Coins className='size-3.5' />行锁幂等算力账本
          </span>
        </div>
      </aside>

      {/* 右侧：纯净认证舞台 */}
      <section className='relative flex min-h-svh flex-col bg-[var(--surface)]'>
        <header className='flex items-center justify-end gap-2 px-6 pt-6 pb-3 sm:px-10'>
          <ThemeSwitch />
          <Button variant='outline' size='sm' asChild>
            <Link to='/'>
              返回工作台
              <ChevronRight className='size-3.5' />
            </Link>
          </Button>
        </header>

        <div className='flex flex-1 items-center justify-center px-6 pt-4 pb-9'>
          <div className='w-full max-w-[396px]'>
            {/* 认证域切换器 */}
            <div className='mb-4'>
              <div className='mb-3.5 flex items-center justify-between gap-2'>
                <div
                  role='group'
                  aria-label='切换认证域'
                  className='inline-flex h-[30px] items-center rounded-[8px] border border-[var(--surface-border)] bg-[var(--surface-muted)] p-0.5'
                >
                  <button
                    type='button'
                    aria-pressed={isMember}
                    onClick={() => handleRealmChange('client')}
                    className={cn(
                      'h-full rounded-[6px] px-3 text-[13px] transition-colors',
                      isMember
                        ? 'bg-[var(--surface)] font-medium text-foreground shadow-[0_1px_2px_rgba(15,23,42,0.07)]'
                        : 'text-[var(--foreground-tertiary)] hover:text-foreground'
                    )}
                  >
                    会员工作台 · Client
                  </button>
                  <button
                    type='button'
                    aria-pressed={!isMember}
                    onClick={() => handleRealmChange('admin')}
                    className={cn(
                      'h-full rounded-[6px] px-3 text-[13px] transition-colors',
                      !isMember
                        ? 'bg-[var(--surface)] font-medium text-foreground shadow-[0_1px_2px_rgba(15,23,42,0.07)]'
                        : 'text-[var(--foreground-tertiary)] hover:text-foreground'
                    )}
                  >
                    总控后台 · Admin
                  </button>
                </div>
                <span className='text-xs text-[var(--foreground-tertiary)]'>
                  {isMember ? '桌面端租约支持' : '@AdminOnly 隔离'}
                </span>
              </div>

              <h1 className='text-[22px] leading-[30px] font-medium tracking-[-0.015em] text-foreground'>
                {isMember ? '欢迎登录星辰发会员中心' : '星辰发总管理后台认证'}
              </h1>
            </div>

            <Tabs
              value={method}
              onValueChange={(v) => {
                setMethod(v as typeof method)
                setFieldError(null)
              }}
              className='gap-5'
            >
              <TabsList variant='underline'>
                <TabsTrigger value='pwd'>
                  {isMember ? '账号密码登录' : '管理员密码'}
                </TabsTrigger>
                {isMember ? (
                  <TabsTrigger value='sms'>手机验证码登录</TabsTrigger>
                ) : (
                  <TabsTrigger value='totp'>双因素动态码</TabsTrigger>
                )}
              </TabsList>

              <form onSubmit={handleSubmit} noValidate>
                <TabsContent value='pwd' className='space-y-4'>
                  <div>
                    <div className='mb-1.5 flex items-center justify-between text-[13px] text-[var(--foreground-secondary)]'>
                      <label htmlFor='au-acc'>
                        {isMember
                          ? '会员账号 / 手机号 / 企业邮箱'
                          : '管理员专属账号'}
                      </label>
                    </div>
                    <div className='relative flex items-center'>
                      <User className='pointer-events-none absolute start-3 size-4 text-[var(--foreground-muted)]' />
                      <Input
                        id='au-acc'
                        size='lg'
                        autoComplete='username'
                        value={isMember ? account : adminAccount}
                        onChange={(e) =>
                          isMember
                            ? setAccount(e.target.value)
                            : setAdminAccount(e.target.value)
                        }
                        placeholder={
                          isMember
                            ? '请输入手机号、@账号或邮箱'
                            : '请输入管理员账号'
                        }
                        className='ps-9'
                      />
                    </div>
                  </div>

                  <div>
                    <div className='mb-1.5 flex items-center justify-between text-[13px] text-[var(--foreground-secondary)]'>
                      <label htmlFor='au-pwd'>登录密码</label>
                      {capsLock && (
                        <Badge
                          variant='warning'
                          className='h-[18px] px-1.5 text-[11px]'
                        >
                          大写锁定已开启
                        </Badge>
                      )}
                    </div>
                    <PasswordInput
                      id='au-pwd'
                      size='lg'
                      autoComplete='current-password'
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onCapsLockChange={setCapsLock}
                      leadingIcon={<Lock className='size-4' />}
                      placeholder='请输入不少于 6 位登录密码'
                    />
                  </div>
                </TabsContent>

                <TabsContent value='sms' className='space-y-4'>
                  <div>
                    <div className='mb-1.5 flex items-center justify-between text-[13px] text-[var(--foreground-secondary)]'>
                      <label htmlFor='au-phone'>绑定手机号码</label>
                      <span className='font-mono text-xs text-[var(--foreground-muted)]'>
                        +86 中国大陆
                      </span>
                    </div>
                    <div className='relative flex items-center'>
                      <Phone className='pointer-events-none absolute start-3 size-4 text-[var(--foreground-muted)]' />
                      <Input
                        id='au-phone'
                        size='lg'
                        inputMode='tel'
                        maxLength={11}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder='请输入 11 位手机号'
                        className='ps-9 font-mono tabular-nums'
                      />
                    </div>
                  </div>

                  <div>
                    <div className='mb-1.5 flex items-center justify-between text-[13px] text-[var(--foreground-secondary)]'>
                      <span>6 位短信验证码</span>
                    </div>
                    <div className='flex items-center justify-between gap-2'>
                      <InputOTP
                        maxLength={6}
                        value={smsCode}
                        onChange={setSmsCode}
                      >
                        <InputOTPGroup>
                          {[0, 1, 2, 3, 4, 5].map((idx) => (
                            <InputOTPSlot
                              key={idx}
                              index={idx}
                              className='h-10 w-10 font-mono tabular-nums'
                            />
                          ))}
                        </InputOTPGroup>
                      </InputOTP>
                      <Button
                        type='button'
                        variant='outline'
                        size='lg'
                        className='w-[116px] shrink-0 px-2.5 text-[13px] tabular-nums'
                        disabled={smsLeft > 0}
                        onClick={handleSendSms}
                      >
                        {smsLeft > 0 ? `${smsLeft}s 后重发` : '获取验证码'}
                      </Button>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value='totp' className='space-y-4'>
                  <div>
                    <div className='mb-1.5 flex items-center justify-between text-[13px] text-[var(--foreground-secondary)]'>
                      <label htmlFor='au-totp-acc'>管理员账号</label>
                    </div>
                    <div className='relative flex items-center'>
                      <User className='pointer-events-none absolute start-3 size-4 text-[var(--foreground-muted)]' />
                      <Input
                        id='au-totp-acc'
                        size='lg'
                        value={adminAccount}
                        onChange={(e) => setAdminAccount(e.target.value)}
                        placeholder='请输入管理员账号'
                        className='ps-9'
                      />
                    </div>
                  </div>

                  <div>
                    <div className='mb-1.5 flex items-center justify-between text-[13px] text-[var(--foreground-secondary)]'>
                      <span>TOTP 身份验证器动态码</span>
                      <span className='text-xs text-[var(--foreground-muted)]'>
                        每 30s 刷新
                      </span>
                    </div>
                    <InputOTP
                      maxLength={6}
                      value={totpCode}
                      onChange={setTotpCode}
                    >
                      <InputOTPGroup className='w-full'>
                        {[0, 1, 2, 3, 4, 5].map((idx) => (
                          <InputOTPSlot
                            key={idx}
                            index={idx}
                            className='h-10 flex-1 font-mono text-base tabular-nums'
                          />
                        ))}
                      </InputOTPGroup>
                    </InputOTP>
                  </div>
                </TabsContent>

                {fieldError && (
                  <p className='mt-2.5 text-xs text-[var(--danger-fg)]'>
                    {fieldError}
                  </p>
                )}

                <div className='mt-3.5 flex items-center justify-between'>
                  <label className='inline-flex cursor-pointer items-center gap-2 text-[13px] text-foreground'>
                    <Checkbox
                      checked={remember}
                      onCheckedChange={(v) => setRemember(!!v)}
                    />
                    记住登录账号
                  </label>

                  {isMember ? (
                    <button
                      type='button'
                      onClick={() => setForgotOpen(true)}
                      className='text-[13px] text-primary hover:underline'
                    >
                      忘记密码？
                    </button>
                  ) : (
                    <span className='text-xs text-[var(--foreground-muted)]'>
                      终端客户账号禁止由此登录
                    </span>
                  )}
                </div>

                <Button
                  type='submit'
                  size='lg'
                  loading={submitting}
                  className='mt-5 w-full'
                >
                  {isMember ? '登录会员工作台' : '进入总管理后台'}
                </Button>
              </form>
            </Tabs>

            {/* 一键填入演示账号 */}
            <div className='my-4 flex items-center gap-3 text-xs text-[var(--foreground-muted)] before:h-px before:flex-1 before:bg-[var(--row-border)] after:h-px after:flex-1 after:bg-[var(--row-border)]'>
              一键填入演示账号
            </div>

            <div className='grid grid-cols-2 gap-2'>
              {demoAccounts.map((item) => (
                <button
                  key={item.acc}
                  type='button'
                  onClick={() => {
                    if (method === 'sms') setMethod('pwd')
                    if (isMember) setAccount(item.acc)
                    else setAdminAccount(item.acc)
                    appMessage.info(
                      `已填入演示凭据：${item.name}（${item.role}）`
                    )
                  }}
                  className='flex flex-col gap-0.5 rounded-[8px] border border-[var(--surface-border)] bg-[var(--surface-muted)] px-3 py-2 text-start transition-[border-color,background-color,transform] duration-150 hover:border-[var(--primary-light-6)] hover:bg-[var(--surface)] active:scale-[0.985]'
                >
                  <span className='text-xs font-medium text-[var(--foreground-strong)]'>
                    {item.title}
                  </span>
                  <span className='truncate font-mono text-xs text-[var(--foreground-muted)]'>
                    {item.acc}
                  </span>
                </button>
              ))}
            </div>

            {isMember && (
              <div className='mt-5 flex items-center justify-center gap-1 text-[13px] text-[var(--foreground-tertiary)]'>
                <span>还没有星辰发企业会员账号？</span>
                <button
                  type='button'
                  onClick={() => setTrialOpen(true)}
                  className='text-primary hover:underline'
                >
                  申请 7 天免费试用 →
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 找回密码弹窗 */}
      <Dialog open={forgotOpen} onOpenChange={setForgotOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>找回会员登录密码</DialogTitle>
          </DialogHeader>
          <div className='grid grid-cols-1 gap-2 pt-1 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-center sm:gap-3'>
            <Label
              htmlFor='fp-acc'
              className='text-[13px] font-normal text-[var(--foreground-secondary)]'
            >
              绑定手机/邮箱 <span className='text-[var(--danger-fg)]'>*</span>
            </Label>
            <Input
              id='fp-acc'
              defaultValue={account}
              placeholder='输入绑定手机号或企业邮箱'
            />
          </div>
          <DialogFooter className='border-t border-[var(--row-border)] pt-3.5'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => setForgotOpen(false)}
            >
              取消
            </Button>
            <Button
              type='button'
              size='sm'
              onClick={() => {
                setForgotOpen(false)
                appMessage.success('密码重置验证链接已发送，请查收')
              }}
            >
              发送重置链接
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 7 天免费试用申请弹窗 */}
      <Dialog open={trialOpen} onOpenChange={setTrialOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>申请星辰发企业会员 7 天试用</DialogTitle>
          </DialogHeader>
          <div className='space-y-3.5 pt-1'>
            <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-center sm:gap-3'>
              <Label
                htmlFor='rg-co'
                className='text-[13px] font-normal text-[var(--foreground-secondary)]'
              >
                企业名称 <span className='text-[var(--danger-fg)]'>*</span>
              </Label>
              <Input
                id='rg-co'
                value={trialCompany}
                onChange={(e) => setTrialCompany(e.target.value)}
                placeholder='营业执照企业全称'
              />
            </div>
            <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-center sm:gap-3'>
              <Label
                htmlFor='rg-ph'
                className='text-[13px] font-normal text-[var(--foreground-secondary)]'
              >
                联系人手机 <span className='text-[var(--danger-fg)]'>*</span>
              </Label>
              <Input
                id='rg-ph'
                value={trialPhone}
                onChange={(e) => setTrialPhone(e.target.value)}
                placeholder='11 位手机号（用于接收开通通知）'
                className='font-mono tabular-nums'
              />
            </div>
          </div>
          <DialogFooter className='border-t border-[var(--row-border)] pt-3.5'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => setTrialOpen(false)}
            >
              取消
            </Button>
            <Button
              type='button'
              size='sm'
              onClick={() => {
                setTrialOpen(false)
                appNotify.success(
                  '试用申请已提交',
                  '体验配额（2,000 点算力 + 3 自媒体号）已自动开通'
                )
              }}
            >
              立即开通试用
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
