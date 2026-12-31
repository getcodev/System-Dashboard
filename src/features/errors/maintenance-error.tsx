import { Button } from '@/components/ui/button'

export function MaintenanceError() {
  return (
    <div className='h-svh'>
      <div className='m-auto flex h-full w-full flex-col items-center justify-center gap-2 px-4'>
        <h1 className='font-mono text-6xl leading-tight font-semibold tracking-tight'>
          503
        </h1>
        <span className='text-sm font-semibold'>系统例行升级维护中</span>
        <p className='text-center text-xs text-muted-foreground'>
          正在执行迁移台账与节点滚动发布，预计数分钟内恢复全部后台治理能力。
        </p>
        <div className='mt-5 flex gap-3'>
          <Button
            variant='outline'
            size='sm'
            onClick={() => window.location.reload()}
          >
            刷新重试
          </Button>
        </div>
      </div>
    </div>
  )
}
