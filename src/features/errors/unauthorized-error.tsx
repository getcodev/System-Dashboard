import { useNavigate, useRouter } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'

export function UnauthorisedError() {
  const navigate = useNavigate()
  const { history } = useRouter()
  return (
    <div className='h-svh'>
      <div className='m-auto flex h-full w-full flex-col items-center justify-center gap-2 px-4'>
        <h1 className='font-mono text-6xl leading-tight font-semibold tracking-tight'>
          401
        </h1>
        <span className='text-sm font-semibold'>后台登录会话已失效</span>
        <p className='text-center text-xs text-muted-foreground'>
          Admin Realm 认证凭据已过期或未携带，请重新验证管理员身份。
        </p>
        <div className='mt-5 flex gap-3'>
          <Button
            variant='outline'
            size='sm'
            onClick={() => history.go(-1)}
          >
            返回上一页
          </Button>
          <Button size='sm' onClick={() => navigate({ to: '/sign-in' })}>
            前往管理员登录
          </Button>
        </div>
      </div>
    </div>
  )
}
