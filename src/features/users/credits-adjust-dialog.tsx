import { useEffect, useState } from 'react'
import { Coins } from 'lucide-react'
import { type AdminUserListItem } from '@/contracts/admin-dto'
import { appMessage } from '@/lib/feedback'
import { creditsAdminService, notifyAdminError } from '@/services/admin'
import { NumberStepper } from '@/components/biz'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { StatusIcon } from '@/components/ui/status-icon'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

export function CreditsAdjustDialog({
  open,
  onOpenChange,
  user,
  users,
  onSuccess,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: AdminUserListItem | null
  users?: AdminUserListItem[]
  onSuccess?: () => void
}) {
  const [selectedUserId, setSelectedUserId] = useState<number>(user?.id || 0)
  const [direction, setDirection] = useState<'add' | 'deduct'>('add')
  const [amount, setAmount] = useState<number>(1000)
  const [bizScene, setBizScene] = useState<'admin_recharge' | 'manual_adjust'>(
    'admin_recharge'
  )
  const [remark, setRemark] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (open) {
      setSelectedUserId(user?.id || users?.[0]?.id || 0)
      setDirection('add')
      setAmount(1000)
      setBizScene('admin_recharge')
      setRemark('')
    }
  }, [open, user, users])

  const targetUser =
    user || users?.find((u) => u.id === selectedUserId) || null
  const currentBalance = targetUser?.credits.balance ?? 0
  const signedDelta = direction === 'add' ? amount : -amount
  const projectedBalance = currentBalance + signedDelta

  const handleConfirm = async () => {
    if (!targetUser) {
      appMessage.warning('请选择目标终端客户')
      return
    }
    if (!remark.trim()) {
      appMessage.warning('请填写财务充值回单号或调账事由')
      return
    }
    setSubmitting(true)
    try {
      const ldg = await creditsAdminService.adjust({
        userId: targetUser.id,
        delta: signedDelta,
        bizScene:
          direction === 'deduct' ? 'manual_adjust' : bizScene,
        remark: remark.trim(),
      })
      appMessage.success(
        `算力账本已入账（流水号 ${ldg.ledgerUid}，最新余额 ${ldg.balanceAfter.toLocaleString()} 点）`
      )
      onOpenChange(false)
      onSuccess?.()
    } catch (err) {
      notifyAdminError(err, '算力调账校验未通过')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size='sm'>
        <DialogHeader>
          <DialogTitle>客户算力充值与手工调账</DialogTitle>
          <DialogDescription>
            POST /api/credits/admin/adjust · 写入 24 字段不可篡改流水并开启该客户账本防删保护。
          </DialogDescription>
        </DialogHeader>

        <div className='space-y-4'>
          {!user && users && users.length > 0 && (
            <div className='space-y-1.5'>
              <Label>选择目标客户账号</Label>
              <Select
                value={String(selectedUserId)}
                onValueChange={(v) => setSelectedUserId(Number(v))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {users.map((u) => (
                    <SelectItem key={u.id} value={String(u.id)}>
                      @{u.username}（{u.companyName || '未填企业名'} · 余额{' '}
                      {u.credits.balance.toLocaleString()}）
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {targetUser && (
            <div className='grid grid-cols-3 gap-2 rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-3 text-xs'>
              <div>
                <div className='text-[var(--foreground-tertiary)]'>目标客户</div>
                <div className='mt-0.5 truncate font-mono font-medium text-foreground'>
                  @{targetUser.username}
                </div>
              </div>
              <div>
                <div className='text-[var(--foreground-tertiary)]'>当前可用余额</div>
                <div className='mt-0.5 font-mono font-medium text-foreground tabular-nums'>
                  {currentBalance.toLocaleString()} 点
                </div>
              </div>
              <div>
                <div className='text-[var(--foreground-tertiary)]'>调账后预计余额</div>
                <div
                  className={`mt-0.5 font-mono font-medium tabular-nums ${
                    projectedBalance < 0
                      ? 'text-[var(--danger-fg)]'
                      : 'text-primary'
                  }`}
                >
                  {projectedBalance.toLocaleString()} 点
                </div>
              </div>
            </div>
          )}

          <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
            <div className='space-y-1.5'>
              <Label>调账方向</Label>
              <ToggleGroup
                type='single'
                value={direction}
                onValueChange={(v) => {
                  if (v) setDirection(v as 'add' | 'deduct')
                }}
                className='w-full'
              >
                <ToggleGroupItem value='add' className='flex-1'>
                  发放充值 (+)
                </ToggleGroupItem>
                <ToggleGroupItem value='deduct' className='flex-1'>
                  手工冲正 (-)
                </ToggleGroupItem>
              </ToggleGroup>
            </div>

            <div className='space-y-1.5'>
              <Label>算力点数（正整数）</Label>
              <div>
                <NumberStepper
                  value={amount}
                  onChange={setAmount}
                  min={1}
                  max={1000000}
                  step={500}
                  inputWidthClassName='w-24'
                />
              </div>
            </div>
          </div>

          {direction === 'add' && (
            <div className='space-y-1.5'>
              <Label>入账业务场景 (bizScene)</Label>
              <Select
                value={bizScene}
                onValueChange={(v) =>
                  setBizScene(v as 'admin_recharge' | 'manual_adjust')
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='admin_recharge'>
                    管理员算力充值 (admin_recharge)
                  </SelectItem>
                  <SelectItem value='manual_adjust'>
                    售后补偿手工发放 (manual_adjust)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <div className='space-y-1.5'>
            <Label htmlFor='credit-adjust-remark'>
              财务回单号 / 调账审计备注（必填）
            </Label>
            <Textarea
              id='credit-adjust-remark'
              rows={2}
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder='例如：对公收款回单 HZ-20270102-18 充值加油包 1,000 点'
            />
          </div>

          {projectedBalance < 0 && (
            <Alert variant='danger' className='py-2'>
              <StatusIcon tone='danger' size={15} />
              <AlertDescription className='mt-0 text-xs'>
                扣减额度超过客户当前可用余额，提交将被服务端 400 INSUFFICIENT_CREDITS 拒绝。
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button
            type='button'
            variant='outline'
            size='sm'
            onClick={() => onOpenChange(false)}
          >
            取消
          </Button>
          <Button
            type='button'
            size='sm'
            loading={submitting}
            onClick={() => void handleConfirm()}
          >
            <Coins className='size-3.5' />
            确认记账
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
