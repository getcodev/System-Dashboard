import { type QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, Link, Outlet } from '@tanstack/react-router'
import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Toaster } from '@/components/ui/sonner'
import { NavigationProgress } from '@/components/navigation-progress'
import { NotFoundError } from '@/features/errors/not-found-error'

function RootRuntimeError({ error }: { error?: unknown }) {
  const msg =
    error instanceof Error ? error.message : '页面渲染或接口请求发生未预期异常'
  return (
    <div className='flex min-h-svh flex-col items-center justify-center gap-3 bg-background px-6 text-center'>
      <span className='grid size-12 place-items-center rounded-[12px] bg-[var(--danger-bg)] text-[var(--danger-fg)]'>
        <AlertTriangle className='size-6 stroke-[1.7]' />
      </span>
      <h1 className='text-page-title text-[var(--foreground-strong)]'>
        工作台视图加载异常
      </h1>
      <p className='max-w-md font-mono text-xs text-[var(--foreground-tertiary)]'>
        {msg}
      </p>
      <div className='mt-2 flex items-center gap-2'>
        <Button
          type='button'
          variant='outline'
          size='sm'
          onClick={() => window.location.reload()}
        >
          刷新重试
        </Button>
        <Button size='sm' asChild>
          <Link to='/'>返回控制台总览</Link>
        </Button>
      </div>
    </div>
  )
}

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient
}>()({
  component: () => {
    return (
      <>
        <NavigationProgress />
        <Outlet />
        <Toaster duration={3500} />
      </>
    )
  },
  notFoundComponent: NotFoundError,
  errorComponent: RootRuntimeError,
})
