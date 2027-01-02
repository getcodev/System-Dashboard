import { useCallback, useEffect, useMemo, useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import {
  KeyRound,
  Lock,
  Moon,
  Shield,
  Sparkles,
  Sun,
  User,
  UserCheck,
} from 'lucide-react'
import { appMessage } from '@/lib/feedback'
import { cn } from '@/lib/utils'
import { AdminApiError, authAdminService } from '@/services/admin'
import {
  PRIMARY_PRESETS,
  resolveIsDark,
  useUiPrefsStore,
} from '@/stores/ui-prefs-store'
import { PasswordInput } from '@/components/password-input'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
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
import { Input } from '@/components/ui/input'
import { StatusIcon } from '@/components/ui/status-icon'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

const AUTH_SLIDES = [
  {
    kicker: 'GETFA ADMIN CONSOLE · ENTERPRISE GOVERNANCE',
    title: '欢迎使用星辰发总控后台',
    desc: '面向商业应用的全矩阵内容引擎与订阅治理中枢，统一管控企业租户、全局大模型共享池与行锁幂等算力账本。',
  },
  {
    kicker: 'ACCESS CONTROL · RBAC & TOTP ISOLATION',
    title: '多级权限隔离与动态安全核验',
    desc: '总控台与客户工作台会话严格隔离，配合三级级联权限矩阵与 TOTP 动态安全码，守护每一笔算力调账与实名审批。',
  },
  {
    kicker: 'MULTI-CHANNEL ENGINE · HIGH AVAILABILITY',
    title: '多路模型容灾与全矩阵分发监控',
    desc: '实时追踪多路大模型通道分时健康水位、企业官网 CMS 批次与 14 大自媒体平台投递回执，让运维更从容。',
  },
] as const

const CAPTCHA_PALETTE = [
  '#377dff',
  '#14b8a6',
  '#f59e0b',
  '#fb7185',
  '#ef3b45',
] as const

interface CaptchaGlyph {
  ch: string
  x: number
  rot: number
  color: string
}

function generateCaptchaData(): { code: string; glyphs: CaptchaGlyph[] } {
  const pool = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 4; i += 1) {
    code += pool[Math.floor(Math.random() * pool.length)]
  }
  const glyphs = [...code].map((ch, i) => {
    const x = 19 + i * 24
    const rot =
      (i % 2 === 0 ? -1 : 1) * (8 + ((ch.charCodeAt(0) + i * 5) % 8))
    const color =
      CAPTCHA_PALETTE[(i + ch.charCodeAt(0)) % CAPTCHA_PALETTE.length]!
    return { ch, x, rot, color }
  })
  return { code, glyphs }
}

function computeTotpCode(nowMs = Date.now()): string {
  const bucket = Math.floor(nowMs / 30000)
  const num = ((bucket * 73856093) % 900000) + 100000
  return String(Math.abs(num)).slice(0, 6)
}

const signInSchema = z.object({
  account: z.string().trim().min(1, '请输入管理员账号'),
  password: z.string().min(6, '登录密码长度不能少于 6 位'),
  captcha: z.string().optional(),
  totp: z.string().optional(),
})

type SignInFormValues = z.infer<typeof signInSchema>

const QUICK_ROLES = [
  { account: 'admin@getfa.cn', label: '超级管理员（全量权限）' },
  { account: 'ops_lin@getfa.cn', label: '平台运营主管（业务治理）' },
  { account: 'audit_chen@getfa.cn', label: '实名风控专员（资质与账本）' },
] as const

export function SignIn() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/(auth)/sign-in' })

  const theme = useUiPrefsStore((s) => s.theme)
  const primary = useUiPrefsStore((s) => s.primary)
  const setPrimary = useUiPrefsStore((s) => s.setPrimary)
  const toggleTheme = useUiPrefsStore((s) => s.toggleTheme)

  const isDark = resolveIsDark(theme)

  const [method, setMethod] = useState<'pwd' | 'totp'>('pwd')
  const [slideIdx, setSlideIdx] = useState(0)
  const [slideDir, setSlideDir] = useState<'left' | 'right'>('right')
  const [tabDir, setTabDir] = useState<'left' | 'right'>('right')
  const [pauseCarousel, setPauseCarousel] = useState(false)

  const [capsLock, setCapsLock] = useState(false)
  const [remember, setRemember] = useState(true)
  const [forgotOpen, setForgotOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [captcha, setCaptcha] = useState(() => generateCaptchaData())
  const [totpAutoFill, setTotpAutoFill] = useState(true)
  const [totpRemain, setTotpRemain] = useState(
    () => 30 - (Math.floor(Date.now() / 1000) % 30)
  )
  const [liveTotp, setLiveTotp] = useState(() => computeTotpCode())

  const savedAcc = useMemo(() => {
    if (typeof window === 'undefined') return 'admin@getfa.cn'
    const stored = localStorage.getItem('gf_remember_acc')
    return stored && stored.trim() ? stored : 'admin@getfa.cn'
  }, [])

  const form = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      account: savedAcc,
      password: 'getfa2027',
      captcha: captcha.code,
      totp: liveTotp,
    },
  })

  // 30s TOTP 实时周期倒计时与自动轮换
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = Date.now()
      const rem = 30 - (Math.floor(now / 1000) % 30)
      setTotpRemain(rem)
      const nextCode = computeTotpCode(now)
      setLiveTotp((prev) => {
        if (prev !== nextCode) {
          if (totpAutoFill) {
            form.setValue('totp', nextCode, { shouldValidate: false })
          }
          return nextCode
        }
        return prev
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [form, totpAutoFill])

  // 左舞台大字报自动平滑轮播（悬停时暂停）
  useEffect(() => {
    if (pauseCarousel) return
    const timer = window.setInterval(() => {
      setSlideDir('right')
      setSlideIdx((idx) => (idx + 1) % AUTH_SLIDES.length)
    }, 7200)
    return () => window.clearInterval(timer)
  }, [pauseCarousel])

  const handleRefreshCaptcha = useCallback(() => {
    const next = generateCaptchaData()
    setCaptcha(next)
    form.setValue('captcha', next.code, { shouldValidate: true })
    form.clearErrors('captcha')
  }, [form])

  const handleMethodChange = (nextVal: string) => {
    const next = nextVal === 'totp' ? 'totp' : 'pwd'
    if (next === method) return
    setTabDir(next === 'totp' ? 'right' : 'left')
    setMethod(next)
    form.clearErrors()
  }

  const onSubmit = form.handleSubmit(async (values) => {
    if (method === 'pwd') {
      const entered = (values.captcha || '').trim().toUpperCase()
      if (entered !== captcha.code) {
        form.setError('captcha', {
          type: 'manual',
          message: `图形验证码不正确（当前演示码为 ${captcha.code}）`,
        })
        return
      }
    } else {
      const enteredTotp = (values.totp || '').trim()
      if (!/^\d{6}$/.test(enteredTotp)) {
        form.setError('totp', {
          type: 'manual',
          message: '请输入身份验证器生成的 6 位数字动态安全码',
        })
        return
      }
    }

    const loginAcc = values.account.trim()
    if (remember) {
      localStorage.setItem('gf_remember_acc', loginAcc)
    } else {
      localStorage.removeItem('gf_remember_acc')
    }

    setSubmitting(true)
    try {
      const res = await authAdminService.login({
        username: loginAcc,
        password: values.password,
      })
      const roleTitle = res.admin.roles[0]?.name || '管理员'
      appMessage.success(`欢迎回来，${res.admin.username}（${roleTitle}）`)
      const redirectTarget = search.redirect || '/'
      await navigate({ to: redirectTarget as '/' })
    } catch (err) {
      if (err instanceof AdminApiError) {
        appMessage.error(err.message)
      } else {
        appMessage.error('登录凭据核验未通过，请检查账号与密码')
      }
    } finally {
      setSubmitting(false)
    }
  })

  const currentSlide = AUTH_SLIDES[slideIdx]!
  const bgUrl = `${import.meta.env.BASE_URL}assets/${
    isDark ? 'bg_dark.webp' : 'bg_light.webp'
  }`

  const totpField = form.register('totp')

  return (
    <div className='flex min-h-svh w-full bg-[var(--surface)]'>
      {/* 左舞台（桌面端 65vw，<=1600px 60vw，<=1180px 隐藏）：三层建筑背景 + 瑞士左对齐大字报轮播 */}
      <aside
        onMouseEnter={() => setPauseCarousel(true)}
        onMouseLeave={() => setPauseCarousel(false)}
        style={
          {
            '--gf-auth-bg': `url("${bgUrl}")`,
          } as React.CSSProperties
        }
        className='gf-login-left-stage flex min-h-svh w-[65vw] shrink-0 items-center justify-center border-e border-[var(--surface-border)] p-[clamp(64px,7vw,120px)] max-[1600px]:w-[60vw] max-[1600px]:p-[clamp(56px,6vw,96px)] max-[1180px]:hidden'
      >
        <div className='gf-architectural-grid' aria-hidden='true' />

        <Tooltip>
          <TooltipTrigger asChild>
            <Link
              to='/'
              className='absolute top-5 start-[26px] z-[2] inline-flex items-center gap-[11px] rounded-[10px] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]'
            >
              <span className='grid size-10 place-items-center rounded-[11px] bg-primary text-white shadow-[0_8px_20px_-4px_color-mix(in_srgb,var(--primary)_46%,transparent)]'>
                <Sparkles className='size-[19px] stroke-[1.75]' />
              </span>
              <span className='text-[20px] font-normal tracking-[-0.01em] text-[var(--login-logo-color)]'>
                星辰发
              </span>
            </Link>
          </TooltipTrigger>
          <TooltipContent side='bottom'>进入总管理后台工作台预览</TooltipContent>
        </Tooltip>

        <div className='relative z-[1] w-[min(100%,672px)] text-start'>
          <span className='mb-6 block text-xs leading-[1.4] font-medium tracking-[0.18em] text-primary uppercase'>
            {currentSlide.kicker}
          </span>

          <div
            key={slideIdx}
            className={cn(
              slideDir === 'right' ? 'gf-tab-enter-right' : 'gf-tab-enter-left'
            )}
          >
            <h1 className='max-w-[640px] text-[clamp(38px,2.9vw,44px)] leading-[1.18] font-medium tracking-[-0.02em] text-balance text-[var(--login-title-color)]'>
              {currentSlide.title}
            </h1>
            <p className='mt-[22px] max-w-[540px] text-[17px] leading-[1.8] font-normal text-[var(--login-body-color)]'>
              {currentSlide.desc}
            </p>
          </div>

          <div
            role='tablist'
            aria-label='后台核心能力概览'
            className='flex items-center gap-3.5 pt-8'
          >
            {AUTH_SLIDES.map((s, idx) => {
              const selected = idx === slideIdx
              return (
                <button
                  key={s.kicker}
                  type='button'
                  role='tab'
                  aria-selected={selected}
                  aria-label={`能力概览 ${idx + 1}：${s.title}`}
                  onClick={() => {
                    if (idx === slideIdx) return
                    setSlideDir(idx > slideIdx ? 'right' : 'left')
                    setSlideIdx(idx)
                  }}
                  className={cn(
                    'block h-1 rounded-full transition-[width,background-color] duration-200',
                    selected
                      ? 'w-12 bg-primary'
                      : 'w-4 bg-[#c0c7d6] hover:bg-[color-mix(in_srgb,var(--primary)_45%,#c0c7d6)] dark:bg-white/22'
                  )}
                />
              )
            })}
          </div>
        </div>
      </aside>

      {/* 右舞台：封闭式 RBAC + TOTP 双因素总控认证（零公开注册入口） */}
      <section className='relative flex min-h-svh flex-1 flex-col bg-[var(--surface)]'>
        <header className='absolute inset-x-0 top-[18px] z-[5] flex items-center justify-end gap-1.5 px-6 max-[1180px]:justify-between'>
          <Link
            to='/'
            className='hidden items-center gap-2.5 text-base font-medium text-foreground max-[1180px]:inline-flex'
          >
            <span className='grid size-8 place-items-center rounded-[9px] bg-primary text-white'>
              <Sparkles className='size-4 stroke-[1.75]' />
            </span>
            <span>星辰发 Getfa</span>
          </Link>

          <div className='flex items-center gap-1.5'>
            <DropdownMenu modal={false}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <DropdownMenuTrigger asChild>
                    <button
                      type='button'
                      aria-label='快速切换演示角色'
                      className='inline-grid size-8 place-items-center rounded-[8px] text-[var(--foreground-tertiary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-foreground active:scale-[0.95]'
                    >
                      <UserCheck className='size-[16px] stroke-[1.75]' />
                    </button>
                  </DropdownMenuTrigger>
                </TooltipTrigger>
                <TooltipContent>切换演示管理员角色</TooltipContent>
              </Tooltip>
              <DropdownMenuContent align='end' className='w-56'>
                <DropdownMenuLabel className='text-xs text-[var(--foreground-muted)]'>
                  选择演示管理员身份
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {QUICK_ROLES.map((item) => (
                  <DropdownMenuItem
                    key={item.account}
                    onClick={() => {
                      form.setValue('account', item.account, {
                        shouldValidate: true,
                      })
                      form.setValue('password', 'getfa2027', {
                        shouldValidate: true,
                      })
                      appMessage.info(`已填入「${item.label}」登录凭据`)
                    }}
                    className='text-xs'
                  >
                    <span>{item.label}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <div
              role='group'
              aria-label='快捷切换品牌主色'
              className='inline-flex h-8 items-center gap-[5px] rounded-full border border-transparent px-2 transition-colors hover:border-[var(--surface-border)] hover:bg-[var(--surface-muted)]'
            >
              {PRIMARY_PRESETS.slice(0, 5).map((color) => {
                const active = primary.toUpperCase() === color
                return (
                  <button
                    key={color}
                    type='button'
                    aria-pressed={active}
                    aria-label={`切换主色 ${color}`}
                    onClick={() => setPrimary(color)}
                    style={{ backgroundColor: color }}
                    className={cn(
                      'size-[13px] rounded-full transition-[transform,opacity,box-shadow] duration-100',
                      active
                        ? 'opacity-100 shadow-[0_0_0_2px_var(--surface),0_0_0_3.5px_var(--primary)]'
                        : 'opacity-72 hover:scale-115 hover:opacity-100'
                    )}
                  />
                )
              })}
            </div>

            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type='button'
                  onClick={toggleTheme}
                  aria-label='切换明暗主题'
                  className='inline-grid size-8 place-items-center rounded-[8px] text-[var(--foreground-tertiary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-foreground active:scale-[0.95]'
                >
                  {isDark ? (
                    <Sun className='size-[17px] stroke-[1.75]' />
                  ) : (
                    <Moon className='size-[17px] stroke-[1.75]' />
                  )}
                </button>
              </TooltipTrigger>
              <TooltipContent>切换明暗主题</TooltipContent>
            </Tooltip>
          </div>
        </header>

        <div className='flex flex-1 items-center justify-center px-7 pt-14 pb-9'>
          <div className='w-full max-w-[420px]'>
            <div className='mb-[22px]'>
              <h2 className='text-[30px] leading-[38px] font-medium tracking-[-0.02em] text-foreground'>
                欢迎回来
              </h2>
              <p className='mt-2 text-[14px] leading-[22px] text-[var(--foreground-tertiary)]'>
                {method === 'pwd'
                  ? '输入管理员账号和密码登录总控后台'
                  : '通过管理员凭据与 TOTP 身份验证器 6 位动态安全码登录'}
              </p>
            </div>

            <Tabs value={method} onValueChange={handleMethodChange}>
              <TabsList
                variant='underline'
                aria-label='管理员认证方式'
                className='mb-[22px] w-full'
              >
                <TabsTrigger value='pwd'>账号密码登录</TabsTrigger>
                <TabsTrigger value='totp'>双因素动态码</TabsTrigger>
              </TabsList>
            </Tabs>

            <form onSubmit={(e) => void onSubmit(e)} noValidate autoComplete='on'>
              <div
                key={method}
                className={cn(
                  'space-y-4',
                  tabDir === 'right'
                    ? 'gf-tab-enter-right'
                    : 'gf-tab-enter-left'
                )}
              >
                {/* 管理员账号（无损同化为 <Input size='lg' />） */}
                <div>
                  <div className='group/field relative flex items-center'>
                    <span className='pointer-events-none absolute start-[13px] top-1/2 z-[1] -translate-y-1/2 text-[var(--foreground-muted)] transition-colors duration-150 group-focus-within/field:text-primary'>
                      <User className='size-4 stroke-[1.75]' />
                    </span>
                    <Input
                      type='text'
                      size='lg'
                      autoComplete='username'
                      aria-label='管理员账号'
                      aria-invalid={Boolean(form.formState.errors.account)}
                      placeholder='请输入管理员账号（如 admin@getfa.cn）'
                      {...form.register('account')}
                      className='ps-[38px] pe-3.5 text-[14px]'
                    />
                  </div>
                  {form.formState.errors.account && (
                    <p className='mt-1.5 text-xs text-[var(--danger-fg)]'>
                      {form.formState.errors.account.message}
                    </p>
                  )}
                </div>

                {/* 登录密码 + 显隐切换 + CapsLock 大写锁定告警（无损同化为 <PasswordInput size='lg' />） */}
                <div>
                  <div className='group/field relative flex items-center'>
                    <PasswordInput
                      size='lg'
                      autoComplete='current-password'
                      aria-label='登录密码'
                      aria-invalid={Boolean(form.formState.errors.password)}
                      placeholder='请输入登录密码'
                      leadingIcon={
                        <Lock className='size-4 stroke-[1.75] transition-colors duration-150 group-focus-within/field:text-primary' />
                      }
                      onCapsLockChange={setCapsLock}
                      {...form.register('password')}
                      className='ps-[38px] pe-10 text-[14px]'
                    />
                  </div>
                  {capsLock && (
                    <p className='mt-1.5 text-xs text-[var(--warning-fg)]'>
                      大写锁定（CapsLock）已开启，请注意密码大小写
                    </p>
                  )}
                  {form.formState.errors.password && (
                    <p className='mt-1.5 text-xs text-[var(--danger-fg)]'>
                      {form.formState.errors.password.message}
                    </p>
                  )}
                </div>

                {/* 分支 1：图形验证码（124×40 多色矢量贝塞尔曲线 SVG + 同化 <Input size='lg' />） */}
                {method === 'pwd' ? (
                  <div>
                    <div className='grid grid-cols-[minmax(0,1fr)_124px] items-start gap-3'>
                      <div className='group/field relative flex items-center'>
                        <span className='pointer-events-none absolute start-[13px] top-1/2 z-[1] -translate-y-1/2 text-[var(--foreground-muted)] transition-colors duration-150 group-focus-within/field:text-primary'>
                          <Shield className='size-4 stroke-[1.75]' />
                        </span>
                        <Input
                          type='text'
                          size='lg'
                          maxLength={6}
                          autoComplete='off'
                          aria-label='图形验证码'
                          aria-invalid={Boolean(form.formState.errors.captcha)}
                          placeholder='请输入验证码'
                          {...form.register('captcha')}
                          className='ps-[38px] pe-3.5 font-mono text-[14px] tracking-wider uppercase placeholder:font-sans placeholder:tracking-normal'
                        />
                      </div>

                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            type='button'
                            onClick={handleRefreshCaptcha}
                            aria-label={`点击刷新图形验证码（当前 ${captcha.code}）`}
                            className='grid h-10 w-[124px] place-items-center overflow-hidden rounded-[8px] border border-[var(--input)] bg-white transition-[border-color,transform] duration-150 hover:border-[color-mix(in_srgb,var(--primary)_52%,var(--input))] active:scale-[0.985] dark:border-white/12 dark:bg-[#151821]'
                          >
                            <svg
                              width='124'
                              height='40'
                              viewBox='0 0 124 40'
                              role='img'
                              aria-label={`图形验证码 ${captcha.code}`}
                            >
                              <path
                                d='M9 24 C 28 13, 46 30, 67 22 S 101 13, 116 24'
                                stroke='#3b7cff'
                                strokeWidth='1.3'
                                fill='none'
                                opacity='0.44'
                              />
                              <path
                                d='M13 16 C 31 26, 45 9, 62 18 S 94 33, 113 14'
                                stroke='#18cdb7'
                                strokeWidth='1.15'
                                fill='none'
                                opacity='0.4'
                              />
                              <path
                                d='M16 29 C 40 23, 70 34, 108 28'
                                stroke='#ffae1a'
                                strokeWidth='1.1'
                                fill='none'
                                opacity='0.38'
                              />
                              {captcha.glyphs.map((g, idx) => (
                                <text
                                  key={`${g.ch}-${idx}`}
                                  x={g.x}
                                  y={28}
                                  transform={`rotate(${g.rot} ${g.x} 26)`}
                                  fontFamily='Geist Mono, Inter, sans-serif'
                                  fontSize='21'
                                  fontWeight='500'
                                  letterSpacing='1.2'
                                  fill={g.color}
                                  stroke={
                                    isDark
                                      ? 'rgba(12, 14, 20, 0.72)'
                                      : '#ffffff'
                                  }
                                  strokeWidth='0.6'
                                  paintOrder='stroke'
                                >
                                  {g.ch}
                                </text>
                              ))}
                            </svg>
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>点击刷新图形验证码</TooltipContent>
                      </Tooltip>
                    </div>
                    {form.formState.errors.captcha && (
                      <p className='mt-1.5 text-xs text-[var(--danger-fg)]'>
                        {form.formState.errors.captcha.message}
                      </p>
                    )}
                  </div>
                ) : (
                  /* 分支 2：6 位双因素动态安全码 + 实时 30s 倒计时胶囊（同化 <Input size='lg' />） */
                  <div>
                    <div className='group/field relative flex items-center'>
                      <span className='pointer-events-none absolute start-[13px] top-1/2 z-[1] -translate-y-1/2 text-[var(--foreground-muted)] transition-colors duration-150 group-focus-within/field:text-primary'>
                        <KeyRound className='size-4 stroke-[1.75]' />
                      </span>
                      <Input
                        type='text'
                        size='lg'
                        inputMode='numeric'
                        maxLength={6}
                        autoComplete='one-time-code'
                        aria-label='6 位双因素动态安全码'
                        aria-invalid={Boolean(form.formState.errors.totp)}
                        placeholder='6 位动态安全码'
                        name={totpField.name}
                        ref={totpField.ref}
                        onBlur={totpField.onBlur}
                        onChange={(e) => {
                          setTotpAutoFill(false)
                          void totpField.onChange(e)
                        }}
                        className='ps-[38px] pe-[96px] font-mono text-[14px] tracking-[0.18em] tabular-nums placeholder:font-sans placeholder:tracking-normal'
                      />
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            type='button'
                            onClick={() => {
                              setTotpAutoFill(true)
                              form.setValue('totp', liveTotp, {
                                shouldValidate: true,
                              })
                              appMessage.info(`已同步当前动态码 ${liveTotp}`)
                            }}
                            className={cn(
                              'absolute end-[7px] top-1/2 inline-flex h-6 -translate-y-1/2 items-center rounded-[4px] px-2 font-mono text-[11px] tabular-nums transition-colors select-none',
                              totpRemain <= 5
                                ? 'bg-[var(--warning-bg)] text-[var(--warning-fg)]'
                                : 'bg-[var(--primary-subtle)] text-primary'
                            )}
                          >
                            {totpRemain}s 更新
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>
                          Authenticator 每 30 秒轮换一次（点击可填入当前动态码{' '}
                          {liveTotp}）
                        </TooltipContent>
                      </Tooltip>
                    </div>
                    {form.formState.errors.totp && (
                      <p className='mt-1.5 text-xs text-[var(--danger-fg)]'>
                        {form.formState.errors.totp.message}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className='mt-[18px] flex items-center justify-between'>
                <label className='inline-flex cursor-pointer items-center gap-2 text-[13px] text-[var(--foreground-secondary)] select-none'>
                  <Checkbox
                    checked={remember}
                    onCheckedChange={(v) => setRemember(Boolean(v))}
                  />
                  <span>记住登录账号</span>
                </label>

                <button
                  type='button'
                  onClick={() => setForgotOpen(true)}
                  className='text-[13px] font-medium text-primary hover:underline'
                >
                  忘记密码？
                </button>
              </div>

              <Button
                type='submit'
                size='lg'
                loading={submitting}
                className='mt-[26px] h-10 w-full text-[14px]'
              >
                {submitting ? '正在核验管理员权限...' : '登录'}
              </Button>
            </form>
          </div>
        </div>
      </section>

      {/* 封闭式 RBAC 凭据安全重置指引弹窗 */}
      <Dialog open={forgotOpen} onOpenChange={setForgotOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>管理员凭据与双因素重置指引</DialogTitle>
          </DialogHeader>

          <Alert variant='primary'>
            <StatusIcon tone='primary' size={17} />
            <div>
              <AlertTitle>总控后台采用封闭式账号治理体系</AlertTitle>
              <AlertDescription>
                出于生产环境与算力账本安全要求，总管理后台不开放外部自助注册或邮件找回。如需重置登录密码、解绑身份验证器或吊销异常会话，请联系超级管理员在「超管权限与审计
                → 系统管理员」中签发重置凭据。
              </AlertDescription>
            </div>
          </Alert>

          <DialogFooter>
            <Button
              type='button'
              size='sm'
              onClick={() => setForgotOpen(false)}
            >
              我已知晓
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
