import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Activity,
  Ban,
  Check,
  ChevronRight,
  Clock,
  Copy,
  FileText,
  Image as ImageIcon,
  RotateCcw,
  Search as SearchIcon,
  TriangleAlert,
  ZoomIn,
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import z from 'zod'
import { appMessage, appNotify, copyToClipboard } from '@/lib/feedback'
import { cn } from '@/lib/utils'
import { useMockStore } from '@/mocks/mock-db'
import {
  ImageLightbox,
  type LightboxDocItem,
} from '@/components/biz'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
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
import { StatusIcon } from '@/components/ui/status-icon'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

const REJECT_REASONS = [
  '证件照片模糊、反光或边角缺失',
  '填报主体名称与证件 OCR 不一致',
  '该营业执照已被平台其他账号绑定',
  '身份证件已过有效期',
] as const

const rejectSchema = z.object({
  reasons: z
    .array(z.string())
    .min(1, '请至少勾选一项结构化驳回理由（D-09 合规门禁）'),
  note: z.string().optional(),
})

type RejectFormValues = z.infer<typeof rejectSchema>

export function Approvals() {
  const approvals = useMockStore((s) => s.approvals)
  const approveKyc = useMockStore((s) => s.approveKyc)
  const rejectKyc = useMockStore((s) => s.rejectKyc)
  const returnKycForResubmit = useMockStore((s) => s.returnKycForResubmit)

  const [tab, setTab] = useState<
    'pending' | 'approved' | 'rejected' | 'returned'
  >('pending')
  const [typeFilter, setTypeFilter] = useState<'all' | '企业' | '个人'>('all')
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [lightboxIdx, setLightboxIdx] = useState(0)

  const rejectForm = useForm<RejectFormValues>({
    resolver: zodResolver(rejectSchema),
    defaultValues: {
      reasons: [],
      note: '',
    },
  })

  const pendingCount = useMemo(
    () => approvals.filter((a) => a.status === 'pending').length,
    [approvals]
  )

  const filteredList = useMemo(() => {
    const q = query.trim().toLowerCase()
    return approvals.filter(
      (x) =>
        x.status === tab &&
        (typeFilter === 'all' || x.type === typeFilter) &&
        (!q ||
          x.name.toLowerCase().includes(q) ||
          x.id.toLowerCase().includes(q) ||
          x.person.toLowerCase().includes(q))
    )
  }, [approvals, tab, typeFilter, query])

  const safeIndex = Math.min(
    selectedIndex,
    Math.max(0, filteredList.length - 1)
  )
  const current = filteredList[safeIndex] ?? null
  const hasBlockingRisk =
    tab === 'pending' && !!current?.risk.some((r) => r.level === 'bad')

  const lightboxDocs: LightboxDocItem[] = useMemo(() => {
    if (!current) return []
    if (current.type === '企业') {
      return [
        {
          title: `${current.name} · 营业执照副本`,
          kind: 'license',
          companyName: current.name,
          creditCode: current.maskedDocNo,
          legalPerson: current.person,
        },
        {
          title: `${current.person} · 法定代表人身份证人像面`,
          kind: 'id_front',
          legalPerson: current.person,
        },
        {
          title: `${current.person} · 法定代表人身份证国徽面`,
          kind: 'id_back',
          legalPerson: current.person,
        },
      ]
    }
    return [
      {
        title: `${current.person} · 个人身份证人像面`,
        kind: 'id_front',
        legalPerson: current.person,
      },
      {
        title: `${current.person} · 个人身份证国徽面`,
        kind: 'id_back',
        legalPerson: current.person,
      },
      {
        title: `${current.person} · 实名主体备案照`,
        kind: 'id_front',
        legalPerson: current.person,
      },
    ]
  }, [current])

  const handleApprove = useCallback(() => {
    if (!current || tab !== 'pending' || hasBlockingRisk) return
    approveKyc(current.id)
    appNotify.success(
      '实名认证已通过',
      `已同步开放「${current.name}」自媒体分发门禁并写入操作审计日志`
    )
  }, [approveKyc, current, hasBlockingRisk, tab])

  const openRejectModal = useCallback(() => {
    if (!current || tab !== 'pending') return
    rejectForm.reset({ reasons: [], note: '' })
    setRejectOpen(true)
  }, [current, rejectForm, tab])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        tab !== 'pending' ||
        rejectOpen ||
        lightboxOpen ||
        /INPUT|TEXTAREA|SELECT/.test(
          (document.activeElement as HTMLElement | null)?.tagName ?? ''
        ) ||
        document.querySelector(
          '[data-slot="dialog-content"], [data-slot="sheet-content"]'
        )
      ) {
        return
      }
      if (!filteredList.length) return
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex((idx) =>
          Math.max(
            0,
            Math.min(
              filteredList.length - 1,
              idx + (e.key === 'ArrowDown' ? 1 : -1)
            )
          )
        )
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault()
        openRejectModal()
      } else if (e.key.toLowerCase() === 'a' && !hasBlockingRisk) {
        e.preventDefault()
        handleApprove()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [
    filteredList.length,
    handleApprove,
    hasBlockingRisk,
    lightboxOpen,
    openRejectModal,
    rejectOpen,
    tab,
  ])

  const onSubmitReject = (values: RejectFormValues) => {
    if (!current) return
    rejectKyc(current.id, values.reasons, values.note?.trim() ?? '')
    setRejectOpen(false)
    appNotify.success('已驳回并通知客户修改', `${current.name} · 驳回理由已归档`)
  }

  const watchedReasons = rejectForm.watch('reasons')

  return (
    <>
      <TopBar section='核心工作台' title='实名认证审核' />

      <Main>
        {/* 单张纯白主从分栏卡片 */}
        <Card className='grid min-h-[590px] grid-cols-1 overflow-hidden lg:grid-cols-[340px_minmax(0,1fr)]'>
          {/* 左列：4 态丝滑滑动 Tabs + 类型快筛 + 搜索 + 申请队列 */}
          <div className='flex flex-col border-b border-[var(--surface-border)] bg-[color-mix(in_srgb,var(--surface-muted)_50%,var(--surface))] lg:border-e lg:border-b-0'>
            <Tabs
              value={tab}
              onValueChange={(v) => {
                setTab(v as typeof tab)
                setSelectedIndex(0)
              }}
            >
              <TabsList variant='underline' className='h-[56px] gap-4 px-3.5'>
                <TabsTrigger value='pending'>
                  待审核
                  {pendingCount > 0 && (
                    <Badge variant='count-danger' className='ms-1'>
                      {pendingCount}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value='approved'>已通过</TabsTrigger>
                <TabsTrigger value='rejected'>已驳回</TabsTrigger>
                <TabsTrigger value='returned'>已退回</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className='space-y-2 px-3 pt-2.5 pb-1'>
              <div className='relative flex items-center'>
                <SearchIcon className='pointer-events-none absolute start-2.5 size-3.5 text-[var(--foreground-muted)]' />
                <Input
                  size='sm'
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value)
                    setSelectedIndex(0)
                  }}
                  placeholder='搜索申请主体、提交人或单号...'
                  className='ps-8'
                />
              </div>

              <div className='flex items-center gap-1'>
                {(['all', '企业', '个人'] as const).map((tp) => (
                  <button
                    key={tp}
                    type='button'
                    aria-pressed={typeFilter === tp}
                    onClick={() => {
                      setTypeFilter(tp)
                      setSelectedIndex(0)
                    }}
                    className={cn(
                      'h-6 flex-1 rounded-[6px] text-xs transition-colors',
                      typeFilter === tp
                        ? 'bg-[var(--primary-subtle)] font-medium text-primary'
                        : 'text-[var(--foreground-tertiary)] hover:bg-[var(--surface-hover)] hover:text-foreground'
                    )}
                  >
                    {tp === 'all' ? '全部类型' : `${tp}主体`}
                  </button>
                ))}
              </div>
            </div>

            <div className='flex-1 overflow-y-auto p-2'>
              {filteredList.length === 0 ? (
                <div className='py-12 text-center text-xs text-[var(--foreground-muted)]'>
                  当前筛选队列为空
                </div>
              ) : (
                <div className='flex flex-col gap-1'>
                  {filteredList.map((item, idx) => {
                    const selected = idx === safeIndex
                    return (
                      <button
                        key={item.id}
                        type='button'
                        aria-selected={selected}
                        onClick={() => setSelectedIndex(idx)}
                        className={cn(
                          'flex flex-col gap-1 rounded-[8px] border p-3 text-start transition-[background-color,border-color,transform] duration-150',
                          selected
                            ? 'border-[var(--primary-light-8)] bg-[var(--primary-row)]'
                            : 'border-transparent hover:translate-x-0.5 hover:bg-[var(--surface-hover)]'
                        )}
                      >
                        <div className='flex items-center justify-between gap-2'>
                          <span
                            className={cn(
                              'truncate text-[13px] font-medium',
                              selected
                                ? 'text-primary'
                                : 'text-[var(--foreground-strong)]'
                            )}
                          >
                            {item.name}
                          </span>
                          <Badge
                            variant={item.type === '企业' ? 'info' : 'neutral'}
                          >
                            {item.type}
                          </Badge>
                        </div>
                        <div className='flex items-center justify-between gap-2 text-xs text-[var(--foreground-muted)]'>
                          <span className='font-mono tabular-nums'>
                            {item.id}
                          </span>
                          <span className='inline-flex items-center gap-1'>
                            <Clock className='size-3' />
                            {tab === 'pending'
                              ? `等待 ${item.wait}`
                              : item.doneAt}
                          </span>
                        </div>
                      </button>
                    )
                  })}
                  <div className='py-2 text-center text-xs text-[var(--foreground-muted)] tabular-nums'>
                    共 {filteredList.length} 条记录
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 右列：审核工作台详情 */}
          {!current ? (
            <div className='flex flex-col'>
              <div className='flex h-[56px] items-center border-b border-[var(--surface-border)] px-5 text-[13px] text-[var(--foreground-tertiary)]'>
                认证详情
              </div>
              <div className='flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center'>
                <span className='mb-1 grid size-11 place-items-center rounded-[8px] bg-[var(--success-bg)] text-[var(--success-fg)]'>
                  <Check className='size-5' />
                </span>
                <div className='text-[15px] font-medium text-[var(--foreground-strong)]'>
                  {query
                    ? '无匹配认证单'
                    : tab === 'pending'
                      ? '待审队列已清零'
                      : '暂无归档记录'}
                </div>
                <div className='text-[13px] text-[var(--foreground-tertiary)]'>
                  {query
                    ? '可清空左侧搜索词查看全部记录'
                    : tab === 'pending'
                      ? '新提交的实名申请将实时进入此处'
                      : '本会话已处理单据将归档在此'}
                </div>
              </div>
            </div>
          ) : (
            <div
              key={current.id}
              className='gf-tab-enter-right flex min-w-0 flex-col'
            >
              {/* 右列顶栏（含单号行内一键复制） */}
              <div className='flex h-[56px] shrink-0 items-center gap-3 border-b border-[var(--surface-border)] px-5'>
                <div className='min-w-0'>
                  <h2 className='truncate text-[15px] font-medium text-[var(--foreground-strong)]'>
                    {current.name}
                  </h2>
                  <div className='flex items-center gap-1.5 font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                    <span>{current.id}</span>
                    <button
                      type='button'
                      aria-label='复制审核单号'
                      onClick={() =>
                        void copyToClipboard(
                          current.id,
                          `已复制实名单号 ${current.id}`
                        )
                      }
                      className='inline-flex items-center gap-0.5 font-sans text-primary hover:underline'
                    >
                      <Copy className='size-3' />
                      复制
                    </button>
                    <span>· 提交人 {current.person}</span>
                  </div>
                </div>
                <div className='ms-auto flex items-center gap-2.5'>
                  {tab === 'pending' && (
                    <kbd className='hidden rounded-[4px] border border-[var(--surface-border)] bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-[11px] text-[var(--foreground-tertiary)] sm:inline-block'>
                      A 通过 · R 驳回 · ↑↓
                    </kbd>
                  )}
                  {tab === 'pending' ? (
                    <Badge variant='warning'>待人工复核</Badge>
                  ) : tab === 'approved' ? (
                    <Badge variant='success'>审核已通过</Badge>
                  ) : tab === 'returned' ? (
                    <Badge variant='info'>已退回补充</Badge>
                  ) : (
                    <Badge variant='danger'>已驳回重提</Badge>
                  )}
                </div>
              </div>

              {/* 右列主体 */}
              <div className='flex-1 space-y-6 overflow-y-auto p-5'>
                {hasBlockingRisk && (
                  <Alert variant='danger'>
                    <StatusIcon tone='danger' size={17} />
                    <div>
                      <AlertTitle>
                        命中主体唯一性阻断规则，禁止直接放行
                      </AlertTitle>
                      <AlertDescription>
                        同一统一社会信用代码重复认证会导致免费试用与配额叠加，请予以驳回或核查关联租户。
                      </AlertDescription>
                    </div>
                  </Alert>
                )}

                {current.rejectReasons && current.rejectReasons.length > 0 && (
                  <Alert variant='danger'>
                    <StatusIcon tone='danger' size={17} />
                    <div>
                      <AlertTitle>
                        驳回理由：{current.rejectReasons.join('；')}
                      </AlertTitle>
                      {current.rejectNote && (
                        <AlertDescription>{current.rejectNote}</AlertDescription>
                      )}
                    </div>
                  </Alert>
                )}

                {tab === 'returned' && current.rejectNote && (
                  <Alert variant='warning'>
                    <StatusIcon tone='warning' size={17} />
                    <div>
                      <AlertTitle>退回重提说明</AlertTitle>
                      <AlertDescription>{current.rejectNote}</AlertDescription>
                    </div>
                  </Alert>
                )}

                {/* 主体登记信息 */}
                <section>
                  <h3 className='mb-3 text-sm font-medium text-foreground'>
                    主体登记信息
                  </h3>
                  <dl className='grid grid-cols-2 gap-4 lg:grid-cols-4'>
                    <div>
                      <dt className='text-xs text-[var(--foreground-tertiary)]'>
                        认证类型
                      </dt>
                      <dd className='mt-0.5 text-sm text-foreground'>
                        {current.type}实名主体
                      </dd>
                    </div>
                    <div>
                      <dt className='text-xs text-[var(--foreground-tertiary)]'>
                        {current.type === '企业' ? '法定代表人' : '真实姓名'}
                      </dt>
                      <dd className='mt-0.5 text-sm text-foreground'>
                        {current.person}
                      </dd>
                    </div>
                    <div>
                      <dt className='text-xs text-[var(--foreground-tertiary)]'>
                        证件号码（脱敏）
                      </dt>
                      <dd className='mt-0.5 font-mono text-sm text-foreground tabular-nums'>
                        {current.maskedDocNo}
                      </dd>
                    </div>
                    <div>
                      <dt className='text-xs text-[var(--foreground-tertiary)]'>
                        关联租户
                      </dt>
                      <dd className='mt-0.5'>
                        <Link
                          to='/users'
                          search={{ keyword: current.tenantId }}
                          className='inline-flex items-center gap-0.5 font-mono text-[13px] text-primary hover:underline'
                        >
                          {current.tenantId}
                          <ChevronRight className='size-3.5' />
                        </Link>
                      </dd>
                    </div>
                  </dl>
                </section>

                {/* 影像附件核验（接入 ImageLightbox 全屏缩放/旋转/审计水印灯箱） */}
                <section>
                  <div className='mb-3 flex items-center justify-between'>
                    <h3 className='text-sm font-medium text-foreground'>
                      证照影像核验（点击打开缩放/旋转/动态水印灯箱）
                    </h3>
                    <span className='text-xs text-[var(--foreground-muted)]'>
                      支持滚轮 50%–200% 缩放与 ±90° 旋转纠偏
                    </span>
                  </div>
                  <div className='grid grid-cols-1 gap-3 sm:grid-cols-3'>
                    {(current.type === '企业'
                      ? ['营业执照副本', '法人身份证人像面', '法人身份证国徽面']
                      : ['身份证人像面', '身份证国徽面', '手持证件备案照']
                    ).map((docLabel, idx) => (
                      <div key={docLabel}>
                        <button
                          type='button'
                          onClick={() => {
                            setLightboxIdx(idx)
                            setLightboxOpen(true)
                          }}
                          className='group flex h-28 w-full flex-col items-center justify-center gap-1.5 rounded-[8px] border border-dashed border-[var(--border-dashed)] bg-[var(--surface-muted)] text-[var(--foreground-muted)] transition-colors hover:border-solid hover:border-primary hover:bg-[var(--primary-row)] hover:text-primary active:scale-[0.985]'
                        >
                          <ImageIcon className='size-5 stroke-[1.75]' />
                          <span className='inline-flex items-center gap-1 text-[11px] text-[var(--foreground-tertiary)] group-hover:text-primary'>
                            <ZoomIn className='size-3' />
                            打开高清核验灯箱
                          </span>
                        </button>
                        <div className='mt-1.5 text-center text-xs text-[var(--foreground-tertiary)]'>
                          {docLabel}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* 规则引擎预检 */}
                <section>
                  <h3 className='mb-3 text-sm font-medium text-foreground'>
                    规则引擎预检
                  </h3>
                  <div className='space-y-2'>
                    {current.risk.map((r, i) => (
                      <div
                        key={`${r.text}-${i}`}
                        className='flex items-center gap-2 text-[13px]'
                      >
                        {r.level === 'ok' ? (
                          <Check className='size-4 shrink-0 text-[var(--success-fg)]' />
                        ) : (
                          <TriangleAlert
                            className={cn(
                              'size-4 shrink-0',
                              r.level === 'bad'
                                ? 'text-[var(--danger-fg)]'
                                : 'text-[var(--warning-fg)]'
                            )}
                          />
                        )}
                        <span className='text-foreground'>{r.text}</span>
                      </div>
                    ))}
                  </div>
                </section>

                {/* 审计流转记录 */}
                <section>
                  <h3 className='mb-3 text-sm font-medium text-foreground'>
                    审计流转记录
                  </h3>
                  <div className='space-y-4'>
                    <div className='relative grid grid-cols-[20px_minmax(0,1fr)] gap-3 before:absolute before:start-[9px] before:top-[22px] before:-bottom-4 before:w-px before:bg-[var(--surface-border)]'>
                      <span className='grid size-5 place-items-center rounded-full bg-[var(--primary-subtle)] text-primary'>
                        <FileText className='size-3' />
                      </span>
                      <div>
                        <div className='text-[13px] font-medium text-[var(--foreground-strong)]'>
                          {current.person} 提交实名申请
                        </div>
                        <div className='text-xs text-[var(--foreground-tertiary)]'>
                          {current.wait} · 客户端工作台
                        </div>
                      </div>
                    </div>

                    <div
                      className={cn(
                        'relative grid grid-cols-[20px_minmax(0,1fr)] gap-3',
                        current.doneAt &&
                          'before:absolute before:start-[9px] before:top-[22px] before:-bottom-4 before:w-px before:bg-[var(--surface-border)]'
                      )}
                    >
                      <span className='grid size-5 place-items-center rounded-full bg-[var(--g-200)] text-[var(--foreground-tertiary)]'>
                        <Activity className='size-3' />
                      </span>
                      <div>
                        <div className='text-[13px] font-medium text-[var(--foreground-strong)]'>
                          OCR 与主体唯一性自动核验
                        </div>
                        <div className='text-xs text-[var(--foreground-tertiary)]'>
                          {current.risk.length} 项规则执行完毕 ·{' '}
                          {current.risk.filter((r) => r.level !== 'ok').length}{' '}
                          项风险提示
                        </div>
                      </div>
                    </div>

                    {current.doneAt && (
                      <div className='relative grid grid-cols-[20px_minmax(0,1fr)] gap-3'>
                        <span
                          className={cn(
                            'grid size-5 place-items-center rounded-full',
                            tab === 'approved'
                              ? 'bg-[var(--success-bg)] text-[var(--success-fg)]'
                              : tab === 'returned'
                                ? 'bg-[var(--warning-bg)] text-[var(--warning-fg)]'
                                : 'bg-[var(--danger-bg)] text-[var(--danger-fg)]'
                          )}
                        >
                          {tab === 'approved' ? (
                            <Check className='size-3' />
                          ) : tab === 'returned' ? (
                            <RotateCcw className='size-3' />
                          ) : (
                            <Ban className='size-3' />
                          )}
                        </span>
                        <div>
                          <div className='text-[13px] font-medium text-[var(--foreground-strong)]'>
                            林管理员{' '}
                            {tab === 'approved'
                              ? '审核通过'
                              : tab === 'returned'
                                ? '退回补充材料'
                                : '审核驳回'}
                          </div>
                          <div className='text-xs text-[var(--foreground-tertiary)]'>
                            {current.doneAt}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              </div>

              {/* 右列底栏操作 */}
              {tab === 'pending' && (
                <div className='flex flex-wrap items-center justify-end gap-2 border-t border-[var(--surface-border)] bg-[var(--surface-muted)] px-5 py-3.5'>
                  <Button
                    type='button'
                    variant='ghost'
                    size='sm'
                    onClick={() => {
                      returnKycForResubmit(
                        current.id,
                        '请补充加盖鲜章的高清原件扫描件后重新提交'
                      )
                      appMessage.info(`已将「${current.name}」退回客户补充材料`)
                    }}
                  >
                    <RotateCcw className='size-3.5' />
                    退回补充
                  </Button>

                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    onClick={openRejectModal}
                  >
                    驳回申请
                  </Button>

                  {hasBlockingRisk ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span tabIndex={0} className='inline-flex'>
                          <Button type='button' size='sm' disabled>
                            <Check className='size-3.5' />
                            审核通过
                          </Button>
                        </span>
                      </TooltipTrigger>
                      <TooltipContent>
                        存在主体统一社会信用代码冲突风险，必须先解除冲突或驳回申请
                      </TooltipContent>
                    </Tooltip>
                  ) : (
                    <Button type='button' size='sm' onClick={handleApprove}>
                      <Check className='size-3.5' />
                      审核通过
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}
        </Card>
      </Main>

      {/* ImageLightbox 高清证照核验灯箱 */}
      <ImageLightbox
        open={lightboxOpen}
        onOpenChange={setLightboxOpen}
        items={lightboxDocs}
        initialIndex={lightboxIdx}
      />

      {/* 结构化驳回理由弹窗（D-09 强制不少于 1 项） */}
      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>驳回实名认证申请</DialogTitle>
            {current && <DialogDescription>{current.name}</DialogDescription>}
          </DialogHeader>

          <form
            onSubmit={rejectForm.handleSubmit(onSubmitReject)}
            className='space-y-4 pt-1'
          >
            <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-start sm:gap-3'>
              <Label className='pt-0.5 text-[13px] font-normal text-[var(--foreground-secondary)]'>
                驳回理由 <span className='text-[var(--danger-fg)]'>*</span>
              </Label>
              <div className='space-y-2.5'>
                {REJECT_REASONS.map((reason) => {
                  const checked = watchedReasons.includes(reason)
                  return (
                    <label
                      key={reason}
                      className='flex cursor-pointer items-center gap-2 text-[13px] text-foreground'
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(on) => {
                          const next = on
                            ? [...watchedReasons, reason]
                            : watchedReasons.filter((x) => x !== reason)
                          rejectForm.setValue('reasons', next, {
                            shouldValidate: true,
                          })
                        }}
                      />
                      <span>{reason}</span>
                    </label>
                  )
                })}
                {rejectForm.formState.errors.reasons && (
                  <p className='text-xs text-[var(--danger-fg)]'>
                    {rejectForm.formState.errors.reasons.message}
                  </p>
                )}
              </div>
            </div>

            <div className='grid grid-cols-1 gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-start sm:gap-3'>
              <Label
                htmlFor='rj-note'
                className='pt-2 text-[13px] font-normal text-[var(--foreground-secondary)]'
              >
                补充说明
              </Label>
              <Textarea
                id='rj-note'
                placeholder='选填，客户端可见'
                {...rejectForm.register('note')}
              />
            </div>

            <DialogFooter className='border-t border-[var(--row-border)] pt-3.5'>
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={() => setRejectOpen(false)}
              >
                取消
              </Button>
              <Button type='submit' variant='destructive' size='sm'>
                确认驳回
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
