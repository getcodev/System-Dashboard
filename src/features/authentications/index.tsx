import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { type ColumnDef, useTable } from '@tanstack/react-table'
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  FileImage,
  RotateCcw,
  XCircle,
} from 'lucide-react'
import {
  type AdminAuthDetailResponse,
  type AdminAuthListItem,
  type AdminAuthSummary,
} from '@/contracts/admin-dto'
import { appMessage } from '@/lib/feedback'
import {
  authKycAdminService,
  notifyAdminError,
  useAdminSession,
  useHasAdminPerm,
} from '@/services/admin'
import { ImageLightbox, type LightboxDocItem } from '@/components/biz'
import {
  DataTableColumnHeader,
  type DataTableFeatures,
  dataTableFeatures,
  DataTableFilterCard,
  DataTablePanel,
  DataTableStatusTabs,
} from '@/components/data-table'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { StatusIcon } from '@/components/ui/status-icon'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'

const STATUS_MAP: Record<
  AdminAuthListItem['status'],
  { label: string; tone: 'warning' | 'success' | 'danger' | 'neutral' }
> = {
  pending: { label: '待审核', tone: 'warning' },
  approved: { label: '已通过', tone: 'success' },
  rejected: { label: '已驳回', tone: 'danger' },
  returned: { label: '已退回重提', tone: 'neutral' },
}

export function AuthenticationsAudit() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/authentications/' })
  const session = useAdminSession()
  const canReview = useHasAdminPerm('system:authentication:review')
  const canReturn = useHasAdminPerm('system:authentication:return')

  const [summary, setSummary] = useState<AdminAuthSummary>({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    returned: 0,
  })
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
      const [sumRes, pageRes] = await Promise.all([
        authKycAdminService.getSummary(),
        authKycAdminService.list({
          page: 1,
          pageSize: 100,
          status: search.status,
          authType: search.authType,
        }),
      ])
      setSummary(sumRes)
      setList(pageRes.list)
    } catch (err) {
      notifyAdminError(err, '加载实名认证队列失败')
    }
  }, [search.authType, search.status])

  useEffect(() => {
    void loadList()
  }, [loadList])

  const openDetail = useCallback(
    async (id: number) => {
      cleanupBlobUrls()
      setDocItems([])
      try {
        const res = await authKycAdminService.getDetail(id, 1)
        setDetail(res)
        setExpectedVer(res.record.authVersion)
        setReasonDraft(res.record.reviewReason || '')
        setDetailOpen(true)

        // 拉取受控证照图片 Blob 流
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
                : `${r.personalName || '个人'} · ${r.industry === 'lawyer' ? '律师执业证' : '医师执业证'} 第 ${i + 1} 页`,
            subtitle: `单号 #${r.id} · v${r.authVersion} · 附件 ${docId}`,
            imageUrl: objUrl,
          })
        }
        setDocItems(loadedDocs)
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
      appMessage.warning('退回重提必须填写退回原因说明')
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
        accessorKey: 'subjectName',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='认证主体名称 / 信用代码' />
        ),
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className='min-w-[220px]'>
              <div className='flex flex-wrap items-center gap-1.5'>
                <button
                  type='button'
                  onClick={() => void openDetail(item.id)}
                  className='text-start text-[13px] font-medium text-primary hover:underline'
                >
                  {item.subjectName}
                </button>
                {item.subjectMismatch && (
                  <Badge variant='warning'>主体与资料不一致</Badge>
                )}
              </div>
              <div className='mt-0.5 font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                {item.creditCode || `版本 v${item.authVersion}`}
              </div>
            </div>
          )
        },
      },
      {
        accessorKey: 'authType',
        header: '认证类型 / 行业资质',
        cell: ({ row }) => {
          const item = row.original
          return item.authType === 'enterprise' ? (
            <Badge variant='primary'>企业营业执照</Badge>
          ) : (
            <Badge variant='info'>
              个人执业资质 · {item.industry === 'lawyer' ? '律师' : '医师'}
            </Badge>
          )
        },
      },
      {
        accessorKey: 'username',
        header: '提交客户账号',
        cell: ({ row }) => (
          <div>
            <div className='font-mono text-xs font-medium text-foreground'>
              @{row.original.username}
            </div>
            <div className='truncate text-xs text-[var(--foreground-tertiary)]'>
              资料名：{row.original.basicCompanyName || '-'}
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'status',
        header: '审核状态',
        cell: ({ row }) => {
          const st = STATUS_MAP[row.original.status]
          return <StatusBadge tone={st.tone} label={st.label} />
        },
      },
      {
        accessorKey: 'submittedAt',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='提交与复核时间' />
        ),
        cell: ({ row }) => (
          <div className='font-mono text-xs tabular-nums'>
            <div>提：{row.original.submittedAt || '-'}</div>
            {row.original.reviewedAt && (
              <div className='text-[var(--foreground-muted)]'>
                审：{row.original.reviewedAt} (@{row.original.reviewedByName})
              </div>
            )}
          </div>
        ),
      },
      {
        id: 'actions',
        header: () => <div className='text-end'>操作</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <Button
            variant={row.original.status === 'pending' ? 'default' : 'outline'}
            size='xs'
            onClick={() => void openDetail(row.original.id)}
          >
            <Eye className='size-3.5' />
            {row.original.status === 'pending' ? '立即复核' : '核验详情'}
          </Button>
        ),
      },
    ],
    [openDetail]
  )

  const table = useTable({
    features: dataTableFeatures,
    data: list,
    columns,
    initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
  })

  const activeStatus = search.status || 'all'
  const activeType = search.authType || 'all'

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
          searchPlaceholder='搜索主体名称、统一社会信用代码、@客户账号...'
          hasExtraFilter={activeStatus !== 'all' || activeType !== 'all'}
          onResetExtra={() =>
            void navigate({ to: '/authentications', search: {}, replace: true })
          }
          extraLeft={
            <Select
              value={activeType}
              onValueChange={(v) =>
                void navigate({
                  to: '/authentications',
                  search: {
                    ...search,
                    authType:
                      v === 'all' ? undefined : (v as 'enterprise' | 'personal'),
                  },
                  replace: true,
                })
              }
            >
              <SelectTrigger size='sm' className='w-[152px]'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='all'>全部认证主体</SelectItem>
                <SelectItem value='enterprise'>企业营业执照</SelectItem>
                <SelectItem value='personal'>律师 / 医师执业证</SelectItem>
              </SelectContent>
            </Select>
          }
          extraRight={
            <DataTableStatusTabs
              value={activeStatus}
              onChange={(val) =>
                void navigate({
                  to: '/authentications',
                  search: {
                    ...search,
                    status:
                      val === 'all'
                        ? undefined
                        : (val as
                            | 'pending'
                            | 'approved'
                            | 'rejected'
                            | 'returned'),
                  },
                  replace: true,
                })
              }
              options={[
                { value: 'all', label: '全部', count: summary.total },
                {
                  value: 'pending',
                  label: '待审核',
                  count: summary.pending,
                  dotColor: 'var(--warning)',
                },
                {
                  value: 'approved',
                  label: '已通过',
                  count: summary.approved,
                  dotColor: 'var(--success)',
                },
                {
                  value: 'rejected',
                  label: '已驳回',
                  count: summary.rejected,
                  dotColor: 'var(--danger)',
                },
                {
                  value: 'returned',
                  label: '已退回',
                  count: summary.returned,
                },
              ]}
            />
          }
        />

        <DataTablePanel
          table={table}
          entityLabel='条实名认证记录'
          onRefresh={() => void loadList()}
        />
      </Main>

      {/* 720px 实名核验抽屉（企业工商 11 项 / 个人执业证 + Blob 灯箱 + authVersion 乐观锁） */}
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
              客户账号 @{detail?.customer.username} · 乐观锁版本 authVersion=v
              {detail?.record.authVersion}（预期提交 v{expectedVer}）
            </SheetDescription>
          </SheetHeader>

          {detail && (
            <div className='flex-1 space-y-4 overflow-y-auto p-5'>
              {detail.subjectMismatch && (
                <Alert variant='warning'>
                  <StatusIcon tone='warning' size={16} />
                  <div className='min-w-0 flex-1'>
                    <AlertTitle>企业主体不一致风险提示 (subjectMismatch)</AlertTitle>
                    <AlertDescription className='text-xs'>
                      客户基础资料登记企业名为「{detail.customer.basicCompanyName}」，与本次实名提交主体「{detail.subjectName}」不一致，请重点核对是否为工商更名并提供准予变更通知书。
                    </AlertDescription>
                  </div>
                </Alert>
              )}

              {/* 受控证照图片流缩略预览区 */}
              <div className='space-y-2 rounded-[10px] border border-[var(--surface-border)] bg-[var(--surface-muted)] p-3.5'>
                <div className='flex items-center justify-between'>
                  <span className='text-xs font-medium text-[var(--foreground-strong)]'>
                    受控证照图像流（GET /documents/:docId → Blob · 点击打开防截屏水印灯箱）
                  </span>
                  <span className='font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                    共 {docItems.length} 页附件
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
                          高清核验
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* 企业 11 项工商要素 OR 个人律师/医生执业要素 */}
              {detail.record.authType === 'enterprise' ? (
                <div className='rounded-[10px] border border-[var(--surface-border)] p-4'>
                  <div className='mb-3 text-[13px] font-medium text-[var(--foreground-strong)]'>
                    企业工商登记 11 项核验要素
                  </div>
                  <dl className='grid grid-cols-1 gap-x-5 gap-y-3 text-xs sm:grid-cols-2'>
                    <div>
                      <dt className='text-[var(--foreground-tertiary)]'>1. 企业名称</dt>
                      <dd className='mt-0.5 font-medium text-foreground'>
                        {detail.record.companyName || '-'}
                      </dd>
                    </div>
                    <div>
                      <dt className='text-[var(--foreground-tertiary)]'>2. 统一社会信用代码</dt>
                      <dd className='mt-0.5 font-mono font-medium text-foreground tabular-nums'>
                        {detail.record.creditCode || '-'}
                      </dd>
                    </div>
                    <div>
                      <dt className='text-[var(--foreground-tertiary)]'>3. 法定代表人</dt>
                      <dd className='mt-0.5 text-foreground'>
                        {detail.record.legalRepresentative || '-'}
                      </dd>
                    </div>
                    <div>
                      <dt className='text-[var(--foreground-tertiary)]'>4. 主体类型</dt>
                      <dd className='mt-0.5 text-foreground'>
                        {detail.record.companyType || '-'}
                      </dd>
                    </div>
                    <div>
                      <dt className='text-[var(--foreground-tertiary)]'>5. 成立日期</dt>
                      <dd className='mt-0.5 font-mono text-foreground tabular-nums'>
                        {detail.record.establishDate || '-'}
                      </dd>
                    </div>
                    <div>
                      <dt className='text-[var(--foreground-tertiary)]'>6-7. 营业期限</dt>
                      <dd className='mt-0.5 font-mono text-foreground tabular-nums'>
                        {detail.record.businessTermStart || '-'} 至{' '}
                        {detail.record.businessTermEnd || '长期'}
                      </dd>
                    </div>
                    <div>
                      <dt className='text-[var(--foreground-tertiary)]'>8. 注册资本与币种</dt>
                      <dd className='mt-0.5 font-mono text-foreground tabular-nums'>
                        {detail.record.regCapital || '-'} 万 ({detail.record.regCapitalCurrency})
                      </dd>
                    </div>
                    <div>
                      <dt className='text-[var(--foreground-tertiary)]'>9. 登记机关</dt>
                      <dd className='mt-0.5 text-foreground'>
                        {detail.record.regAuthority || '-'}
                      </dd>
                    </div>
                    <div className='sm:col-span-2'>
                      <dt className='text-[var(--foreground-tertiary)]'>10. 注册住所地址</dt>
                      <dd className='mt-0.5 text-foreground'>
                        {detail.record.regAddress || '-'}
                      </dd>
                    </div>
                    <div className='sm:col-span-2'>
                      <dt className='text-[var(--foreground-tertiary)]'>11. 经营范围</dt>
                      <dd className='mt-0.5 leading-5 text-[var(--foreground-secondary)]'>
                        {detail.record.businessScope || '-'}
                      </dd>
                    </div>
                  </dl>
                </div>
              ) : (
                <div className='rounded-[10px] border border-[var(--surface-border)] p-4'>
                  <div className='mb-3 text-[13px] font-medium text-[var(--foreground-strong)]'>
                    特殊行业个人执业资质要素
                  </div>
                  <dl className='grid grid-cols-1 gap-x-5 gap-y-3 text-xs sm:grid-cols-2'>
                    <div>
                      <dt className='text-[var(--foreground-tertiary)]'>行业分类</dt>
                      <dd className='mt-0.5 font-medium text-foreground'>
                        {detail.record.industry === 'lawyer'
                          ? '执业律师（法律服务）'
                          : '执业医师（医疗健康）'}
                      </dd>
                    </div>
                    <div>
                      <dt className='text-[var(--foreground-tertiary)]'>持证人真实姓名</dt>
                      <dd className='mt-0.5 font-medium text-foreground'>
                        {detail.record.personalName || '-'}
                      </dd>
                    </div>
                    <div>
                      <dt className='text-[var(--foreground-tertiary)]'>执业证编号</dt>
                      <dd className='mt-0.5 font-mono font-medium text-foreground tabular-nums'>
                        {detail.record.licenseNumber || '-'}
                      </dd>
                    </div>
                    <div>
                      <dt className='text-[var(--foreground-tertiary)]'>所在执业机构</dt>
                      <dd className='mt-0.5 text-foreground'>
                        {detail.record.practiceOrganization || '-'}
                      </dd>
                    </div>
                  </dl>
                </div>
              )}

              {/* 审核意见与乐观锁演示 */}
              <div className='space-y-2 rounded-[10px] border border-[var(--surface-border)] p-4'>
                <div className='flex items-center justify-between'>
                  <Label>审核意见 / 驳回或退回说明</Label>
                  <button
                    type='button'
                    onClick={() => {
                      setExpectedVer(Math.max(0, detail.record.authVersion - 1))
                      appMessage.warning(
                        '已设置过期 expectedVersion，点击审核按钮可实测 409 并发冲突保护'
                      )
                    }}
                    className='inline-flex items-center gap-1 text-xs text-primary hover:underline'
                  >
                    <AlertTriangle className='size-3' />
                    模拟客户并发重提 (409)
                  </button>
                </div>
                <Textarea
                  rows={2}
                  value={reasonDraft}
                  onChange={(e) => setReasonDraft(e.target.value)}
                  placeholder='通过可留空（自动填充标准意见）；驳回或退回重提必须填写具体整改原因...'
                />
              </div>

              {/* 历史版本快照轨迹 */}
              <div className='overflow-hidden rounded-[8px] border border-[var(--surface-border)]'>
                <div className='border-b border-[var(--row-border)] bg-[var(--surface-muted)] px-3.5 py-2 text-xs font-medium text-[var(--foreground-strong)]'>
                  历史提交与审核版本轨迹（共 {detail.history.total} 条）
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>版本 / 时间</TableHead>
                      <TableHead>动作 / 操作人</TableHead>
                      <TableHead>状态流转与意见</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {detail.history.list.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={3}
                          className='py-6 text-center text-xs text-[var(--foreground-tertiary)]'
                        >
                          首次提交待审，暂无历史审核流水
                        </TableCell>
                      </TableRow>
                    ) : (
                      detail.history.list.map((h) => (
                        <TableRow key={h.id}>
                          <TableCell className='font-mono text-xs tabular-nums'>
                            <div>v{h.authVersion}</div>
                            <div className='text-[var(--foreground-muted)]'>
                              {h.createdAt}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant='neutral'>{h.action}</Badge>
                            <div className='mt-0.5 font-mono text-xs'>
                              @{h.actorName}
                            </div>
                          </TableCell>
                          <TableCell className='text-xs'>
                            <div className='font-mono text-[var(--foreground-tertiary)]'>
                              {h.before?.status || 'init'} → {h.after?.status}
                            </div>
                            <div className='mt-0.5 text-foreground'>
                              {h.reason}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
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
                  退回重提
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

      {/* 纯净受控图片流高清灯箱（带当前登录管理员水印） */}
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
