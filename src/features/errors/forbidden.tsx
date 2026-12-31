import { useNavigate, useRouter } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'

export function ForbiddenError() {
  const navigate = useNavigate()
  const { history } = useRouter()
  return (
    <div className='h-svh'>
      <div className='m-auto flex h-full w-full flex-col items-center justify-center gap-2 px-4'>
        <h1 className='font-mono text-6xl leading-tight font-semibold tracking-tight'>
          403
        </h1>
        <span className='text-sm font-semibold'>当前角色无权访问该治理域</span>
        <p className='text-center text-xs text-muted-foreground'>
          操作已被 RBAC 最小权限门禁拦截，如需开通请联系平台超级管理员。
        </p>
        <div className='mt-5 flex gap-3'>
          <Button
            variant='outline'
            size='sm'
            onClick={() => history.go(-1)}
          >
            返回上一页
          </Button>
          <Button size='sm' onClick={() => navigate({ to: '/' })}>
            回到经营总览
          </Button>
        </div>
      </div>
    </div>
  )
}
