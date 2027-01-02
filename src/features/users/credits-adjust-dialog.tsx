import { useEffect, useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Lock, TriangleAlert } from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import z from 'zod'
import { appNotify } from '@/lib/feedback'
import { cn } from '@/lib/utils'
import { type MockCustomer, useMockStore } from '@/mocks/mock-db'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

const REASONS = ['签约赠送', '客诉补偿', '异常冲正', '商务测试'] as const

const creditSchema = z.object({
  direction: z.union([z.literal(1), z.literal(-1)]),
  amount: z
    .number({ error: '请输入大于 0 的正整数' })
    .int('变动点数须为整数')
    .positive('请输入大于 0 的正整数'),
  reason: z.string().min(1, '请选择调账业务原因'),
  remark: z.string().trim().min(5, '审计备注至少填写 5 个字'),
})

type CreditFormValues = z.infer<typeof creditSchema>

export function CreditsAdjustDialog({
  customer,
  open,
  onOpenChange,
}: {
  customer: MockCustomer | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const adjustCustomerCredits = useMockStore((s) => s.adjustCustomerCredits)
  const [highAmountConfirmed, setHighAmountConfirmed] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const idemKey = useMemo(
    () => `idem_${Math.random().toString(36).slice(2, 12)}`,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [open, customer?.id]
  )

  const form = useForm<CreditFormValues>({
    resolver: zodResolver(creditSchema),
    defaultValues: {
      direction: 1,
      amount: 10000,
      reason: '签约赠送',
      remark: '年度商业合同签约赠送算力包',
    },
  })

  useEffect(() => {
    if (open) {
      setHighAmountConfirmed(false)
      setSubmitting(false)
      form.reset({
        direction: 1,
        amount: 10000,
        reason: '签约赠送',
        remark: '年度商业合同签约赠送算力包',
      })
    }
  }, [open, customer?.id, form])

  if (!customer) return null

  const direction = form.watch('direction')
  const amount = form.watch('amount')
  const validAmount = Number.isFinite(amount) && amount > 0 ? amount : 0
  const projected = customer.credits + direction * validAmount
  const isNegative = validAmount > 0 && projected < 0
  const requiresHighConfirm = validAmount >= 100000

  const onSubmit = (values: CreditFormValues) => {
    const nextBalance = customer.credits + values.direction * values.amount
    if (nextBalance < 0) {
      form.setError('amount', { message: '调减后算力余额不可为负数' })
      return
    }
    if (values.amount >= 100000 && !highAmountConfirmed) {
      setHighAmountConfirmed(true)
      return
    }

    setSubmitting(true)
    window.setTimeout(() => {
      const delta = values.direction * values.amount
      adjustCustomerCredits(
        customer.id,
        delta,
        values.reason,
        values.remark.trim(),
        idemKey
      )
      setSubmitting(false)
      onOpenChange(false)
      appNotify.success(
        '算力账本调账成功',
        `${customer.name} ${delta > 0 ? '+' : ''}${delta.toLocaleString('zh-CN')} 点 · 幂等回执 ${idemKey} 已确认`
      )
    }, 520)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size='sm'>
        <DialogHeader>
          <DialogTitle>算力账本手工调账</DialogTitle>
          <DialogDescription>
            {customer.name} · 当前可用余额{' '}
            <span className='font-mono font-medium text-[var(--foreground-strong)] tabular-nums'>
              {customer.credits.toLocaleString('zh-CN')}
            </span>{' '}
            点
          </DialogDescription>
        </DialogHeader>

        <form
          id='credit-adjust-form'
          onSubmit={form.handleSubmit(onSubmit)}
          className='space-y-4 pt-1'
          noValidate
        >
          {/* 调账方向 */}
          <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-center sm:gap-3'>
            <Label className='text-[13px] font-normal text-[var(--foreground-secondary)]'>
              调账方向
            </Label>
            <div className='inline-flex h-8 w-fit items-center rounded-[8px] border border-[var(--surface-border)] bg-[var(--surface-muted)] p-0.5'>
              {(
                [
                  [1, '调增发放'],
                  [-1, '调减扣回'],
                ] as const
              ).map(([dirVal, label]) => {
                const active = direction === dirVal
                return (
                  <button
                    key={dirVal}
                    type='button'
                    aria-pressed={active}
                    onClick={() => {
                      form.setValue('direction', dirVal)
                      setHighAmountConfirmed(false)
                    }}
                    className={cn(
                      'h-full rounded-[6px] px-3 text-[13px] transition-colors',
                      active
                        ? 'bg-[var(--surface)] font-medium text-foreground shadow-[0_1px_2px_rgba(15,23,42,0.07)]'
                        : 'text-[var(--foreground-tertiary)] hover:text-foreground'
                    )}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* 变动点数 */}
          <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-start sm:gap-3'>
            <Label
              htmlFor='credit-amt'
              className='pt-2 text-[13px] font-normal text-[var(--foreground-secondary)]'
            >
              变动点数 <span className='text-[var(--danger-fg)]'>*</span>
            </Label>
            <div>
              <Input
                id='credit-amt'
                type='number'
                min={1}
                step={500}
                placeholder='输入正整数，单位：点'
                aria-invalid={
                  !!form.formState.errors.amount || isNegative
                }
                {...form.register('amount', {
                  valueAsNumber: true,
                  onChange: () => setHighAmountConfirmed(false),
                })}
                className='font-mono tabular-nums'
              />
              {form.formState.errors.amount ? (
                <p className='mt-1 text-xs text-[var(--danger-fg)]'>
                  {form.formState.errors.amount.message}
                </p>
              ) : (
                <p
                  className={cn(
                    'mt-1 text-xs tabular-nums',
                    isNegative
                      ? 'text-[var(--danger-fg)]'
                      : 'text-[var(--foreground-secondary)]'
                  )}
                >
                  {validAmount > 0
                    ? isNegative
                      ? `调减后算力余额不可为负数（预计 ${projected.toLocaleString('zh-CN')} 点）`
                      : `预计调账后结余：${projected.toLocaleString('zh-CN')} 点`
                    : '预计调账后结余：—'}
                </p>
              )}
            </div>
          </div>

          {/* 业务原因 */}
          <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-start sm:gap-3'>
            <Label className='pt-2 text-[13px] font-normal text-[var(--foreground-secondary)]'>
              业务原因 <span className='text-[var(--danger-fg)]'>*</span>
            </Label>
            <div>
              <Controller
                control={form.control}
                name='reason'
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger
                      className='w-full'
                      aria-invalid={!!form.formState.errors.reason}
                    >
                      <SelectValue placeholder='请选择原因' />
                    </SelectTrigger>
                    <SelectContent>
                      {REASONS.map((r) => (
                        <SelectItem key={r} value={r}>
                          {r}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {form.formState.errors.reason && (
                <p className='mt-1 text-xs text-[var(--danger-fg)]'>
                  {form.formState.errors.reason.message}
                </p>
              )}
            </div>
          </div>

          {/* 审计备注 */}
          <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-start sm:gap-3'>
            <Label
              htmlFor='credit-remark'
              className='pt-2 text-[13px] font-normal text-[var(--foreground-secondary)]'
            >
              审计备注 <span className='text-[var(--danger-fg)]'>*</span>
            </Label>
            <div>
              <Textarea
                id='credit-remark'
                placeholder='至少 5 个字，永久记入算力流水账本'
                aria-invalid={!!form.formState.errors.remark}
                {...form.register('remark')}
              />
              {form.formState.errors.remark && (
                <p className='mt-1 text-xs text-[var(--danger-fg)]'>
                  {form.formState.errors.remark.message}
                </p>
              )}
            </div>
          </div>

          {/* 幂等键锁定说明 */}
          <Alert variant='primary'>
            <Lock className='size-4' />
            <AlertDescription>
              服务端在数据库事务行锁内凭幂等键{' '}
              <code className='font-mono text-foreground'>{idemKey}</code>{' '}
              权威记账，重复提交仅生效一次。
            </AlertDescription>
          </Alert>

          {/* 大额 >= 100,000 点二次确认拦截（D-12） */}
          {requiresHighConfirm && highAmountConfirmed && (
            <Alert variant='warning'>
              <TriangleAlert className='size-4' />
              <div>
                <AlertTitle>大额算力变动需二次确认</AlertTitle>
                <AlertDescription>
                  单笔变动 ≥ 100,000 点，请核对无误后再次点击确认提交。
                </AlertDescription>
              </div>
            </Alert>
          )}

          <DialogFooter className='border-t border-[var(--row-border)] pt-3.5'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => onOpenChange(false)}
            >
              取消
            </Button>
            <Button type='submit' size='sm' loading={submitting}>
              {requiresHighConfirm && highAmountConfirmed
                ? '再次确认提交'
                : '确认调账'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
