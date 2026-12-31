import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { CategoryBar } from '@/components/telemetry'
import { Button } from '@/components/ui/button'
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
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { type MockClient, useMockStore } from '@/mocks/mock-db'

const QUICK_AMOUNTS = [500, 2000, 10000, 50000]

export function CreditsAdjustDialog({
  client,
  open,
  onOpenChange,
}: {
  client: MockClient | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const adjustClientCredits = useMockStore((s) => s.adjustClientCredits)
  const [mode, setMode] = useState<'add' | 'deduct'>('add')
  const [amount, setAmount] = useState<string>('2000')
  const [remark, setRemark] = useState<string>('商务合同赠送算力包入账')

  useEffect(() => {
    if (open) {
      setMode('add')
      setAmount('2000')
      setRemark('商务合同赠送算力包入账')
    }
  }, [open, client?.id])

  if (!client) return null

  const numericAmount = Math.max(0, Number(amount) || 0)
  const delta = mode === 'add' ? numericAmount : -numericAmount
  const projectedBalance = Math.max(0, client.creditsBalance + delta)

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault()
    if (numericAmount <= 0) {
      toast.warning('请输入大于 0 的算力调整数值')
      return
    }
    if (!remark.trim()) {
      toast.warning('请填写财务审计备注事由')
      return
    }
    adjustClientCredits(client.id, delta, remark.trim())
    toast.success(
      `已为「${client.companyShortName}」${mode === 'add' ? '充值' : '核减'} ${numericAmount.toLocaleString()} 点算力`
    )
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-[460px]'>
        <DialogHeader>
          <DialogTitle className='text-base font-semibold'>
            客户算力手工调账
          </DialogTitle>
          <DialogDescription className='text-xs'>
            {client.companyName}（账号：<span className='font-mono'>@{client.username}</span>）
            · 每一笔手工调账均写入不可篡改算力流水账本。
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleConfirm} className='space-y-4 pt-1'>
          <div className='rounded-lg border border-border/80 bg-muted/25 p-3.5'>
            <div className='mb-2 flex items-baseline justify-between'>
              <span className='text-xs text-muted-foreground'>当前可用算力余额</span>
              <span className='font-mono text-lg font-semibold tabular-nums'>
                {client.creditsBalance.toLocaleString()}
                <span className='ms-1 text-xs font-normal text-muted-foreground'>点</span>
              </span>
            </div>
            <CategoryBar
              segments={[
                {
                  key: 'available',
                  label: '可用余额',
                  value: Math.max(1, client.creditsBalance),
                  tone: 'ink',
                },
                {
                  key: 'frozen',
                  label: '执行冻结',
                  value: client.creditsFrozen,
                  tone: 'amber',
                },
                {
                  key: 'consumed',
                  label: '历史消耗折算',
                  value: Math.round(client.creditsConsumed * 0.25),
                  tone: 'muted',
                },
              ]}
            />
          </div>

          <div className='grid grid-cols-2 gap-1 rounded-lg bg-muted p-1'>
            <button
              type='button'
              onClick={() => {
                setMode('add')
                setRemark('商务合同赠送算力包入账')
              }}
              className={cn(
                'rounded-md py-1.5 text-xs font-medium transition-colors',
                mode === 'add'
                  ? 'bg-background text-foreground shadow-2xs'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              充值加额 (+)
            </button>
            <button
              type='button'
              onClick={() => {
                setMode('deduct')
                setRemark('异常任务退单算力冲正核减')
              }}
              className={cn(
                'rounded-md py-1.5 text-xs font-medium transition-colors',
                mode === 'deduct'
                  ? 'bg-background text-foreground shadow-2xs'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              冲正核减 (-)
            </button>
          </div>

          <div className='space-y-2'>
            <div className='flex items-center justify-between'>
              <Label htmlFor='credit-amount' className='text-xs'>
                调整算力点数
              </Label>
              <div className='flex items-center gap-1'>
                {QUICK_AMOUNTS.map((preset) => (
                  <button
                    key={preset}
                    type='button'
                    onClick={() => setAmount(String(preset))}
                    className={cn(
                      'rounded border px-1.5 py-0.5 font-mono text-[11px] tabular-nums transition-colors',
                      Number(amount) === preset
                        ? 'border-foreground bg-foreground text-background'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {mode === 'add' ? '+' : '-'}
                    {preset >= 10000 ? `${preset / 1000}k` : preset}
                  </button>
                ))}
              </div>
            </div>
            <Input
              id='credit-amount'
              type='number'
              min={1}
              step={100}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className='h-9 font-mono text-sm tabular-nums'
            />
            <div className='flex items-center justify-between text-xs text-muted-foreground'>
              <span>变更后预计可用余额</span>
              <span className='font-mono font-semibold text-foreground tabular-nums'>
                {projectedBalance.toLocaleString()} 点
              </span>
            </div>
          </div>

          <div className='space-y-1.5'>
            <Label htmlFor='credit-remark' className='text-xs'>
              账本审计备注 <span className='text-destructive'>*</span>
            </Label>
            <Textarea
              id='credit-remark'
              rows={2}
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder='请输入合同编号、赠送原因或冲正流水说明...'
              className='resize-none text-xs'
            />
          </div>

          <DialogFooter className='gap-2 pt-1'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => onOpenChange(false)}
            >
              取消
            </Button>
            <Button type='submit' size='sm'>
              确认写入账本
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
