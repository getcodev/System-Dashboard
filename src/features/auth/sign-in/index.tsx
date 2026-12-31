import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { ThemeSwitch } from '@/components/theme-switch'
import { PasswordInput } from '@/components/password-input'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useMockStore } from '@/mocks/mock-db'

export function SignIn() {
  const navigate = useNavigate()
  const login = useMockStore((s) => s.login)
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('getfa2026')
  const [loading, setLoading] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!username.trim() || password.length < 6) {
      toast.warning('请输入管理员账号与不少于 6 位的登录密码')
      return
    }
    setLoading(true)
    setTimeout(() => {
      login(username === 'admin' ? '林管理员' : username)
      setLoading(false)
      toast.success('已进入星辰发总管理后台')
      void navigate({ to: '/' })
    }, 240)
  }

  return (
    <div className='relative flex min-h-svh w-full flex-col items-center justify-center bg-muted/30 px-4 py-12'>
      <div className='absolute top-4 right-4'>
        <ThemeSwitch />
      </div>

      <div className='mb-6 flex items-center gap-2.5'>
        <div className='flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground'>
          <svg
            viewBox='0 0 24 24'
            fill='none'
            className='size-4'
            aria-hidden='true'
          >
            <path
              d='M12 2.5L14.3 9.7L21.5 12L14.3 14.3L12 21.5L9.7 14.3L2.5 12L9.7 9.7L12 2.5Z'
              fill='currentColor'
            />
          </svg>
        </div>
        <div className='leading-tight'>
          <div className='text-sm font-semibold tracking-tight text-foreground'>
            星辰发
          </div>
          <div className='font-mono text-[10px] tracking-wider text-muted-foreground'>
            GETFA · ADMIN
          </div>
        </div>
      </div>

      <Card className='w-full max-w-[368px] gap-5 shadow-xs'>
        <CardHeader className='gap-1 pb-0'>
          <CardTitle className='text-base font-semibold tracking-tight'>
            管理员登录
          </CardTitle>
          <CardDescription className='text-xs'>
            使用总管理后台独立认证凭据登录（预览环境已预填演示账号）
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className='grid gap-4'>
            <div className='grid gap-1.5'>
              <Label htmlFor='admin-account' className='text-xs'>
                管理员账号
              </Label>
              <Input
                id='admin-account'
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder='请输入管理员账号'
                autoComplete='username'
                className='h-9 text-xs'
              />
            </div>

            <div className='grid gap-1.5'>
              <Label htmlFor='admin-pwd' className='text-xs'>
                登录密码
              </Label>
              <PasswordInput
                id='admin-pwd'
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder='请输入登录密码'
                autoComplete='current-password'
                className='h-9 text-xs'
              />
            </div>

            <Button type='submit' disabled={loading} className='mt-1 h-9 w-full text-xs'>
              {loading ? '正在验证身份...' : '进入管理控制台'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <p className='mt-6 text-center text-[11px] text-muted-foreground'>
        星辰发总管理后台 · UI 模板云端预览环境
      </p>
    </div>
  )
}
