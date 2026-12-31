import { useNavigate, useRouter } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'

export function NotFoundError() {
  const navigate = useNavigate()
  const { history } = useRouter()
  return (
    <div className='h-svh'>
      <div className='m-auto flex h-full w-full flex-col items-center justify-center gap-2 px-4'>
        <h1 className='font-mono text-6xl leading-tight font-semibold tracking-tight'>
          404
        </h1>
        <span className='text-sm font-semibold'>访问的管理页面不存在</span>
        <p className='text-center text-xs text-muted-foreground'>
          该路由地址可能已变更或下线，请返回经营总览或通过顶部 ⌘K 搜索目标模块。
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
