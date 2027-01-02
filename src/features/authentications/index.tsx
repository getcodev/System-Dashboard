import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { type ColumnDef, useTable } from '@tanstack/react-table'
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  FileImage,
  History,
  MoreHorizontal,
  RotateCcw,
  XCircle,
} from 'lucide-react'
import {
  type AdminAuthDetailResponse,
  type AdminAuthListItem,
} from '@/contracts/admin-dto'
import { appMessage } from '@/lib/feedback'
import { formatDateTime, formatRelativeTime } from '@/lib/formatters'
import {
  authKycAdminService,
  notifyAdminError,
  useAdminSession,
  useHasAdminPerm,
} from '@/services/admin'
import { ImageLightbox, type LightboxDocItem } from '@/components/biz'
import {
  DataTableColumnHeader,
  DataTableFacetedFilter,
  type DataTableFeatures,
  dataTableFeatures,
  DataTableFilterCard,
  DataTablePanel,
} from '@/components/data-table'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Label } from '@/components/ui/label'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { StatusIcon } from '@/components/ui/status-icon'
import { Textarea } from '@/components/ui/textarea'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

const STATUS_MAP: Record<
  AdminAuthListItem['status'],
  { label: string; tone: 'warning' | 'success' | 'danger' | 'neutral' }
> = {
  pending: { label: '待审核', tone: 'warning' },
  approved: { label: '已通过', tone: 'success' },
  rejected: { label: '已驳回', tone: 'danger' },
  returned: { label: '退回重提', tone: 'neutral' },
}

function resolveSubjectCategory(item: AdminAuthListItem): {
  code: 'enterprise' | 'lawyer' | 'doctor'
  shortChar: string
  badgeLabel: string
  variant: 'primary' | 'info' | 'success'
  docSummary: string
} {
  if (item.authType === 'enterprise') {
    return {
      code: 'enterprise',
      shortChar: '企',
      badgeLabel: '企业主体',
      variant: 'primary',
      docSummary: '营业执照 · 1 份',
    }
  }
  if (item.industry === 'lawyer') {
    return {
      code: 'lawyer',
      shortChar: '律',
      badgeLabel: '律师执业',
      variant: 'info',
      docSummary: '执业证书 · 2 页',
    }
  }
  return {
    code: 'doctor',
    shortChar: '医',
    badgeLabel: '医师执业',
    variant: 'success',
    docSummary: '执业证书 · 2 页',
  }
}

export function AuthenticationsAudit() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/authentications/' })
  const session = useAdminSession()
  const canReview = useHasAdminPerm('system:authentication:review')
  const canReturn = useHasAdminPerm('system:authentication:return')

  const [list, setList] = useState<AdminAuthListItem[]>([])
  const [detailOpen, setDetailOpen] = useState(false)
  const [detail, setDetail] = useState<AdminAuthDetailResponse | null>(null)
  const [expectedVer, setExpectedVer] = useState<number>(1)
  const [reasonDraft, setReasonDraft] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // 受控证照 Blob -> ObjectURL 生命周期管理
  const blobUrlsRef = useRef<string[]>([])
  const [docItems, setDocItems] = useState<LightboxDocItem[]>([])
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [lightboxIdx, setLightboxIdx] = useState(0)

  const cleanupBlobUrls = useCallback(() => {
    blobUrlsRef.current.forEach((u) => URL.revokeObjectURL(u))
    blobUrlsRef.current = []
  }, [])

  useEffect(() => {
    return () => cleanupBlobUrls()
  }, [cleanupBlobUrls])

  const loadList = useCallback(async () => {
    try {
      const pageRes = await authKycAdminService.list({
        page: 1,
        pageSize: 100,
      })
      setList(pageRes.list)
    } catch (err) {
      notifyAdminError(err, '加载实名认证队列失败')
    }
  }, [])

  useEffect(() => {
    void loadList()
  }, [loadList])

  const openDetail = useCallback(
    async (id: number, autoOpenLightbox = false) => {
      cleanupBlobUrls()
      setDocItems([])
      try {
        const res = await authKycAdminService.getDetail(id, 1)
        setDetail(res)
        setExpectedVer(res.record.authVersion)
        setReasonDraft(res.record.reviewReason || '')
        if (!autoOpenLightbox) {
          setDetailOpen(true)
        }

        const r = res.record
        const docIds =
          r.authType === 'enterprise'
            ? r.businessLicenseDocId
              ? [r.businessLicenseDocId]
              : []
            : r.personalDocIds

        const loadedDocs: LightboxDocItem[] = []
        for (let i = 0; i < docIds.length; i += 1) {
          const docId = docIds[i]!
          const blob = await authKycAdminService.fetchDocumentBlob(r.id, docId)
          const objUrl = URL.createObjectURL(blob)
          blobUrlsRef.current.push(objUrl)
          loadedDocs.push({
            title:
              r.authType === 'enterprise'
                ? `${r.companyName || '企业'} · 营业执照副本扫描件`
                : `${r.personalName || '申请人'} · ${r.industry === 'lawyer' ? '律师执业证' : '医师执业证'} 第 ${i + 1} 页`,
            subtitle: `申请单 #${r.id} · 提交批次 #${r.authVersion}`,
            imageUrl: objUrl,
          })
        }
        setDocItems(loadedDocs)
        if (autoOpenLightbox && loadedDocs.length > 0) {
          setLightboxIdx(0)
          setLightboxOpen(true)
        }
      } catch (err) {
        notifyAdminError(err, '加载实名认证详情失败')
      }
    },
    [cleanupBlobUrls]
  )

  const handleReviewAction = async (action: 'approve' | 'reject') => {
    if (!detail) return
    if (action === 'reject' && !reasonDraft.trim()) {
      appMessage.warning('驳回申请必须填写具体整改原因')
      return
    }
    setSubmitting(true)
    try {
      await authKycAdminService.review(detail.record.id, {
        action,
        reason: reasonDraft.trim(),
        expectedVersion: expectedVer,
      })
      appMessage.success(
        action === 'approve' ? '实名认证已审核通过' : '已驳回该实名认证申请'
      )
      await Promise.all([loadList(), openDetail(detail.record.id)])
    } catch (err) {
      notifyAdminError(err, '实名审核提交未通过')
    } finally {
      setSubmitting(false)
    }
  }

  const handleReturnAction = async () => {
    if (!detail) return
    if (!reasonDraft.trim()) {
      appMessage.warning('退回重提必须填写补充材料说明')
      return
    }
    setSubmitting(true)
    try {
      await authKycAdminService.returnForResubmit(detail.record.id, {
        reason: reasonDraft.trim(),
        expectedVersion: expectedVer,
      })
      appMessage.success('已退回客户补充材料重新提交')
      await Promise.all([loadList(), openDetail(detail.record.id)])
    } catch (err) {
      notifyAdminError(err, '退回重提操作未通过')
    } finally {
      setSubmitting(false)
    }
  }

  const columns = useMemo<ColumnDef<DataTableFeatures, AdminAuthListItem>[]>(
    () => [
      {
        id: 'subjectEntity',
        accessorFn: (r) =>
          `${r.subjectName} ${r.creditCode || ''} ${r.username} ${r.basicCompanyName || ''}`,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='认证主体 / 证件号' />
        ),
        cell: ({ row }) => {
          const item = row.original
          const meta = resolveSubjectCategory(item)
          return (
            <div className='flex max-w-[270px] min-w-[210px] items-center gap-2.5'>
              <span className='grid size-8 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
                {meta.shortChar}
              </span>
              <div className='flex min-w-0 flex-col gap-0.5'>
                <button
                  type='button'
                  onClick={() => void openDetail(item.id)}
                  className='truncate text-start text-[14px] leading-5 font-medium text-foreground underline-offset-3 hover:text-primary hover:underline'
                >
                  {item.subjectName}
                </button>
                <div className='truncate font-mono text-xs text-[var(--foreground-muted)] tabular-nums'>
                  {item.creditCode || `执业资质 · 提交批次 #${item.authVersion}`}
                </div>
              </div>
            </div>
          )
        },
        enableHiding: false,
      },
      {
        id: 'typeCategory',
        accessorFn: (r) => resolveSubjectCategory(r).code,
        header: () => <span>认证类型</span>,
        cell: ({ row }) => {
          const item = row.original
          const meta = resolveSubjectCategory(item)
          return (
            <div className='inline-flex items-center gap-1.5 whitespace-nowrap'>
              <Badge variant={meta.variant}>{meta.badgeLabel}</Badge>
              {item.subjectMismatch && (
                <Badge variant='warning'>主体待核</Badge>
              )}
            </div>
          )
        },
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        accessorKey: 'username',
        header: () => <span>归属客户</span>,
        cell: ({ row }) => {
          const item = row.original
          const shortName = item.basicCompanyName
            ? item.basicCompanyName.replace(
                /(股份有限公司|有限责任公司|有限公司)$/,
                ''
              )
            : `@${item.username}`
          return (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className='cursor-default text-[13px] whitespace-nowrap text-[var(--foreground-secondary)]'>
                  {shortName}
                </span>
              </TooltipTrigger>
              <TooltipContent className='text-xs'>
                账号 @{item.username} · 登记名称：{item.basicCompanyName || '未填'}
              </TooltipContent>
            </Tooltip>
          )
        },
      },
      {
        id: 'docsCount',
        accessorFn: (r) => resolveSubjectCategory(r).docSummary,
        header: () => <span>资质附件</span>,
        cell: ({ row }) => {
          const meta = resolveSubjectCategory(row.original)
          return (
            <button
              type='button'
              onClick={() => void openDetail(row.original.id, true)}
              className='inline-flex items-center gap-1.5 border-b border-dashed border-[var(--foreground-muted)]/45 text-xs whitespace-nowrap text-[var(--foreground-secondary)] transition-colors hover:border-primary hover:text-primary'
            >
              <FileImage className='size-3.5 text-primary' />
              <span>{meta.docSummary}</span>
            </button>
          )
        },
      },
      {
        id: 'statusFilter',
        accessorFn: (r) =>
          r.status === 'returned' ? 'rejected' : r.status,
        header: () => <span>审核状态</span>,
        cell: ({ row }) => {
          const st = STATUS_MAP[row.original.status]
          return (
            <span className='whitespace-nowrap'>
              <StatusBadge tone={st.tone} label={st.label} />
            </span>
          )
        },
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        accessorKey: 'submittedAt',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='提交时间' />
        ),
        cell: ({ row }) => {
          const item = row.original
          return (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className='cursor-default text-[13px] whitespace-nowrap text-[var(--foreground-tertiary)]'>
                  {formatRelativeTime(item.submittedAt)}
                </span>
              </TooltipTrigger>
              <TooltipContent className='space-y-0.5 text-xs'>
                <div>提交时间：{formatDateTime(item.submittedAt)}</div>
                {item.reviewedAt && (
                  <div>
                    最近复核：{formatDateTime(item.reviewedAt)} (@
                    {item.reviewedByName})
                  </div>
                )}
              </TooltipContent>
            </Tooltip>
          )
        },
      },
      {
        id: 'riskTags',
        accessorFn: (r) => {
          const tags: string[] = []
          if (r.subjectMismatch) tags.push('mismatch')
          if (r.authVersion > 1 || r.status === 'returned') tags.push('resubmit')
          return tags.join(',')
        },
        header: () => <span>风险提示</span>,
        cell: ({ row }) => (
          <span className='text-xs whitespace-nowrap'>
            {row.original.subjectMismatch ? '主体不一致' : '正常'}
          </span>
        ),
        filterFn: (row, _id, value) => {
          if (!Array.isArray(value) || value.length === 0) return true
          const r = row.original
          return value.some(
            (v) =>
              (v === 'mismatch' && r.subjectMismatch) ||
              (v === 'resubmit' &&
                (r.authVersion > 1 || r.status === 'returned'))
          )
        },
      },
      {
        id: 'actions',
        header: () => <div className='text-end'>操作</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className='flex items-center justify-end gap-0.5 whitespace-nowrap'>
              <Button
                variant='ghost'
                size='xs'
                className='h-7 px-2 font-normal text-[var(--foreground-secondary)] hover:bg-primary/8 hover:text-primary'
                onClick={() => void openDetail(item.id)}
              >
                审核
              </Button>
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant='ghost'
                    size='icon-xs'
                    aria-label='更多核验操作'
                  >
                    <MoreHorizontal className='size-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-44'>
                  <DropdownMenuItem onClick={() => void openDetail(item.id)}>
                    <Eye className='size-3.5' />
                    打开完整审核抽屉
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => void openDetail(item.id, true)}
                  >
                    <FileImage className='size-3.5' />
                    预览证照高清画廊
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => void openDetail(item.id)}>
                    <History className='size-3.5' />
                    查看流转历史
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )
        },
        enableHiding: false,
      },
    ],
    [openDetail]
  )

  const table = useTable({
    features: dataTableFeatures,
    data: list,
    columns,
    initialState: {
      pagination: { pageIndex: 0, pageSize: 10 },
      columnVisibility: { riskTags: false },
    },
  })

  useEffect(() => {
    const col = table.getColumn('statusFilter')
    if (!col || !search.status) return
    const mapped = search.status === 'returned' ? 'rejected' : search.status
    col.setFilterValue([mapped])
  }, [search.status, table])

  const statusTabsOptions = useMemo(
    () => [
      { value: 'all', label: '全部', count: list.length },
      {
        value: 'pending',
        label: '待审核',
        count: list.filter((i) => i.status === 'pending').length,
        dotColor: 'var(--warning)',
      },
      {
        value: 'approved',
        label: '已通过',
        count: list.filter((i) => i.status === 'approved').length,
        dotColor: 'var(--success)',
      },
      {
        value: 'rejected',
        label: '已驳回',
        count: list.filter(
          (i) => i.status === 'rejected' || i.status === 'returned'
        ).length,
        dotColor: 'var(--danger)',
      },
    ],
    [list]
  )

  return (
    <>
      <TopBar
        section='客户与履约治理'
        title='实名认证审核'
        onRefresh={() => void loadList()}
      />

      <Main>
        <DataTableFilterCard
          table={table}
          searchKey='subjectEntity'
          searchPlaceholder='搜索主体名称、证件编号、@客户账号...'
          hasExtraFilter={Boolean(search.status || search.authType)}
          onResetExtra={() =>
            void navigate({ to: '/authentications', search: {}, replace: true })
          }
          extraLeft={
            <>
              <DataTableFacetedFilter
                column={table.getColumn('typeCategory')}
                title='认证类型'
                options={[
                  { label: '企业主体', value: 'enterprise' },
                  { label: '律师执业', value: 'lawyer' },
                  { label: '医师执业', value: 'doctor' },
                ]}
              />
              <DataTableFacetedFilter
                column={table.getColumn('riskTags')}
                title='风险提示'
                options={[
                  { label: '存在主体不一致预警', value: 'mismatch' },
                  { label: '多次驳回重提', value: 'resubmit' },
                ]}
              />
            </>
          }
          statusTabs={{
            columnId: 'statusFilter',
            allValue: 'all',
            options: statusTabsOptions,
          }}
        />

        <DataTablePanel
          table={table}
          entityLabel='条实名认证记录'
          onRefresh={() => void loadList()}
          columnLabels={{
            typeCategory: '认证类型',
            username: '归属客户',
            docsCount: '资质附件',
            statusFilter: '审核状态',
            submittedAt: '提交时间',
            riskTags: '风险提示',
          }}
        />
      </Main>

      {/* 720px 实名资质核验工作台抽屉 */}
      <Sheet open={detailOpen} onOpenChange={setDetailOpen}>
        <SheetContent size='lg'>
          <SheetHeader>
            <SheetTitle className='flex items-center gap-2'>
              <span>实名资质核验 · {detail?.subjectName}</span>
              {detail && (
                <StatusBadge
                  tone={STATUS_MAP[detail.record.status].tone}
                  label={STATUS_MAP[detail.record.status].label}
                />
              )}
            </SheetTitle>
            <SheetDescription>
              归属客户 @{detail?.customer.username} · 提交批次 #
              {detail?.record.authVersion}（核验批次 #{expectedVer}）
            </SheetDescription>
          </SheetHeader>

          {detail && (
            <div className='flex-1 space-y-4 overflow-y-auto p-5'>
              {detail.subjectMismatch && (
                <Alert variant='warning'>
                  <StatusIcon tone='warning' size={16} />
                  <div className='min-w-0 flex-1'>
                    <AlertTitle>企业主体名称与登记资料待核对</AlertTitle>
                    <AlertDescription className='text-xs'>
                      客户账户登记企业名为「{detail.customer.basicCompanyName}」，与本次证照提交主体「{detail.subjectName}」存在差异，请核对是否属于企业更名并查验准予变更通知书。
                    </AlertDescription>
                  </div>
                </Alert>
              )}

              {/* 受控证照缩略图画廊 */}
              <div className='space-y-2 rounded-[10px] border border-[var(--surface-border)] bg-[var(--surface-muted)] p-3.5'>
                <div className='flex items-center justify-between'>
                  <span className='text-xs font-medium text-[var(--foreground-strong)]'>
                    资质证照原件预览（点击打开带水印高清画廊）
                  </span>
                  <span className='font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                    共 {docItems.length} 份附件
                  </span>
                </div>
                <div className='grid grid-cols-1 gap-2.5 sm:grid-cols-2'>
                  {docItems.map((doc, idx) => (
                    <button
                      key={doc.title}
                      type='button'
                      onClick={() => {
                        setLightboxIdx(idx)
                        setLightboxOpen(true)
                      }}
                      className='group relative overflow-hidden rounded-[8px] border border-[var(--surface-border)] bg-[var(--surface)] p-2 text-start transition-colors hover:border-primary'
                    >
                      {doc.imageUrl ? (
                        <img
                          src={doc.imageUrl}
                          alt={doc.title}
                          className='h-32 w-full rounded-[4px] bg-slate-50 object-cover'
                        />
                      ) : (
                        <div className='grid h-32 place-items-center text-xs text-[var(--foreground-muted)]'>
                          <FileImage className='size-5' />
                        </div>
                      )}
                      <div className='mt-1.5 flex items-center justify-between text-xs'>
                        <span className='truncate font-medium text-foreground'>
                          {doc.title}
                        </span>
                        <span className='shrink-0 text-primary group-hover:underline'>
                          放大核验
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* 企业 11 项工商要素 OR 个人执业要素 */}
              {detail.record.authType === 'enterprise' ? (
                <div className='rounded-[10px] border border-[var(--surface-border)] p-4'>
                  <div className='mb-3 text-[13px] font-medium text-[var(--foreground-strong)]'>
                    企业工商登记 11 项核验信息
                  </div>
                  <dl className='grid grid-cols-1 gap-x-5 gap-y-3 text-xs sm:grid-cols-2'>
                    <div>
                      <dt className='text-[var(--foreground-tertiary)]'>1. 企业名称</dt>
                      <dd className='mt-0.5 font-medium text-foreground'>
                        {detail.record.companyName || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className='text-[var(--foreground-tertiary)]'>2. 统一社会信用代码</dt>
                      <dd className='mt-0.5 font-mono font-medium text-foreground tabular-nums'>
                        {detail.record.creditCode || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className='text-[var(--foreground-tertiary)]'>3. 法定代表人</dt>
                      <dd className='mt-0.5 text-foreground'>
                        {detail.record.legalRepresentative || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className='text-[var(--foreground-tertiary)]'>4. 主体类型</dt>
                      <dd className='mt-0.5 text-foreground'>
                        {detail.record.companyType || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className='text-[var(--foreground-tertiary)]'>5. 成立日期</dt>
                      <dd className='mt-0.5 font-mono text-foreground tabular-nums'>
                        {detail.record.establishDate || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className='text-[var(--foreground-tertiary)]'>6-7. 营业期限</dt>
                      <dd className='mt-0.5 font-mono text-foreground tabular-nums'>
                        {detail.record.businessTermStart || '—'} 至{' '}
                        {detail.record.businessTermEnd || '长期'}
                      </dd>
                    </div>
                    <div>
                      <dt className='text-[var(--foreground-tertiary)]'>8. 注册资本与币种</dt>
                      <dd className='mt-0.5 font-mono text-foreground tabular-nums'>
                        {detail.record.regCapital || '—'} 万 ({detail.record.regCapitalCurrency})
                      </dd>
                    </div>
                    <div>
                      <dt className='text-[var(--foreground-tertiary)]'>9. 登记机关</dt>
                      <dd className='mt-0.5 text-foreground'>
                        {detail.record.regAuthority || '—'}
                      </dd>
                    </div>
                    <div className='sm:col-span-2'>
                      <dt className='text-[var(--foreground-tertiary)]'>10. 注册住所地址</dt>
                      <dd className='mt-0.5 text-foreground'>
                        {detail.record.regAddress || '—'}
                      </dd>
                    </div>
                    <div className='sm:col-span-2'>
                      <dt className='text-[var(--foreground-tertiary)]'>11. 经营范围</dt>
                      <dd className='mt-0.5 leading-5 text-[var(--foreground-secondary)]'>
                        {detail.record.businessScope || '—'}
                      </dd>
                    </div>
                  </dl>
                </div>
              ) : (
                <div className='rounded-[10px] border border-[var(--surface-border)] p-4'>
                  <div className='mb-3 text-[13px] font-medium text-[var(--foreground-strong)]'>
                    特殊行业个人执业资质信息
                  </div>
                  <dl className='grid grid-cols-1 gap-x-5 gap-y-3 text-xs sm:grid-cols-2'>
                    <div>
                      <dt className='text-[var(--foreground-tertiary)]'>行业准入类别</dt>
                      <dd className='mt-0.5 font-medium text-foreground'>
                        {detail.record.industry === 'lawyer'
                          ? '执业律师（法律服务）'
                          : '执业医师（医疗健康）'}
                      </dd>
                    </div>
                    <div>
                      <dt className='text-[var(--foreground-tertiary)]'>持证人姓名</dt>
                      <dd className='mt-0.5 font-medium text-foreground'>
                        {detail.record.personalName || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className='text-[var(--foreground-tertiary)]'>执业证编号</dt>
                      <dd className='mt-0.5 font-mono font-medium text-foreground tabular-nums'>
                        {detail.record.licenseNumber || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className='text-[var(--foreground-tertiary)]'>所在执业机构</dt>
                      <dd className='mt-0.5 text-foreground'>
                        {detail.record.practiceOrganization || '—'}
                      </dd>
                    </div>
                  </dl>
                </div>
              )}

              {/* 审核意见区 */}
              <div className='space-y-2 rounded-[10px] border border-[var(--surface-border)] p-4'>
                <div className='flex items-center justify-between'>
                  <Label>审核结论与整改指引</Label>
                  <button
                    type='button'
                    onClick={() => {
                      setExpectedVer(Math.max(0, detail.record.authVersion - 1))
                      appMessage.warning(
                        '已模拟客户刚刚重新递交新批次资料，点击审核可验证并发防误审保护'
                      )
                    }}
                    className='inline-flex items-center gap-1 text-xs text-primary hover:underline'
                  >
                    <AlertTriangle className='size-3' />
                    验证客户重提防误审
                  </button>
                </div>
                <Textarea
                  rows={2}
                  value={reasonDraft}
                  onChange={(e) => setReasonDraft(e.target.value)}
                  placeholder='审核通过可留空（自动填入标准核验结论）；驳回或退回重提请写明需补充的材料...'
                />
              </div>

              {/* 流转历史时间轴卡片 */}
              <div className='rounded-[10px] border border-[var(--surface-border)] p-4'>
                <div className='mb-3 text-[13px] font-medium text-[var(--foreground-strong)]'>
                  流转与审核历史记录（共 {detail.history.total} 条）
                </div>
                {detail.history.list.length === 0 ? (
                  <div className='py-4 text-center text-xs text-[var(--foreground-tertiary)]'>
                    当前为首次提交待审批次，尚无历史复核记录
                  </div>
                ) : (
                  <div className='space-y-2.5'>
                    {detail.history.list.map((h) => (
                      <div
                        key={h.id}
                        className='rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-3 text-xs'
                      >
                        <div className='flex items-center justify-between gap-2'>
                          <div className='flex items-center gap-2'>
                            <Badge variant='neutral'>
                              提交批次 #{h.authVersion}
                            </Badge>
                            <span className='font-medium text-foreground'>
                              @{h.actorName}
                            </span>
                          </div>
                          <span className='font-mono text-[var(--foreground-muted)] tabular-nums'>
                            {h.createdAt}
                          </span>
                        </div>
                        <div className='mt-1.5 text-[var(--foreground-secondary)]'>
                          {h.reason || '资料状态流转更新'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <SheetFooter className='flex-wrap justify-between'>
            <div>
              {canReturn && detail && detail.record.status !== 'returned' && (
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  loading={submitting}
                  onClick={() => void handleReturnAction()}
                >
                  <RotateCcw className='size-3.5' />
                  退回补充材料
                </Button>
              )}
            </div>
            <div className='flex items-center gap-2'>
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={() => setDetailOpen(false)}
              >
                关闭
              </Button>
              {canReview && detail?.record.status === 'pending' && (
                <>
                  <Button
                    type='button'
                    variant='destructive'
                    size='sm'
                    loading={submitting}
                    onClick={() => void handleReviewAction('reject')}
                  >
                    <XCircle className='size-3.5' />
                    驳回申请
                  </Button>
                  <Button
                    type='button'
                    size='sm'
                    loading={submitting}
                    onClick={() => void handleReviewAction('approve')}
                  >
                    <CheckCircle2 className='size-3.5' />
                    审核通过
                  </Button>
                </>
              )}
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <ImageLightbox
        open={lightboxOpen}
        onOpenChange={setLightboxOpen}
        items={docItems}
        initialIndex={lightboxIdx}
        watermarkAdmin={session.username}
      />
    </>
  )
}
