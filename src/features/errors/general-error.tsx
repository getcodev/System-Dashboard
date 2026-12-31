import { useNavigate, useRouter } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type GeneralErrorProps = React.HTMLAttributes<HTMLDivElement> & {
  minimal?: boolean
}

export function GeneralError({
  className,
  minimal = false,
}: GeneralErrorProps) {
  const navigate = useNavigate()
  const { history } = useRouter()
  return (
    <div className={cn('h-svh w-full', className)}>
      <div className='m-auto flex h-full w-full flex-col items-center justify-center gap-2 px-4'>
        {!minimal && (
          <h1 className='font-mono text-6xl leading-tight font-semibold tracking-tight'>
            500
          </h1>
        )}
        <span className='text-sm font-semibold'>后台服务响应异常</span>
        <p className='text-center text-xs text-muted-foreground'>
          请求处理过程中遇到未预期错误，请稍后重试或检查网关日志。
        </p>
        {!minimal && (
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
        )}
      </div>
    </div>
  )
}
