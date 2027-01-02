import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { type ColumnDef, useTable } from '@tanstack/react-table'
import {
  Download,
  Edit3,
  FileArchive,
  MoreHorizontal,
  Plus,
  SlidersHorizontal,
  Upload,
} from 'lucide-react'
import { type CmsAdapterItem, type CmsVendorItem } from '@/contracts/admin-dto'
import { appMessage } from '@/lib/feedback'
import { extractAvatarChar } from '@/lib/formatters'
import {
  cmsAdaptersAdminService,
  notifyAdminError,
  useHasAdminPerm,
} from '@/services/admin'
import {
  formatFileBytes,
  NumberStepper,
  UploadDropzone,
} from '@/components/biz'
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
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'

export function CmsAdaptersConfig() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/cms-adapters/' })

  const canUpdate = useHasAdminPerm([
    'system:cms-adapter:update',
    'system:cms-adapter:upload',
  ])
  const canUpload = useHasAdminPerm('system:cms-adapter:upload')

  const [vendors, setVendors] = useState<CmsVendorItem[]>([])
  const [adapters, setAdapters] = useState<CmsAdapterItem[]>([])

  // 新建 / 编辑版本元数据弹窗
  const [editOpen, setEditOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<CmsAdapterItem | null>(null)
  const [adCms, setAdCms] = useState('pbootcms')
  const [adVersionLabel, setAdVersionLabel] = useState('')
  const [adMinVer, setAdMinVer] = useState('')
  const [adMaxVer, setAdMaxVer] = useState('')
  const [adGuide, setAdGuide] = useState('')
  const [adNotes, setAdNotes] = useState('')
  const [adSort, setAdSort] = useState(20)
  const [saving, setSaving] = useState(false)

  // 上传 ZIP 适配包弹窗 & 厂商排序弹窗
  const [uploadTarget, setUploadTarget] = useState<CmsAdapterItem | null>(null)
  const [vendorSortOpen, setVendorSortOpen] = useState(false)

  const loadAll = useCallback(async () => {
    try {
      const [vList, aList] = await Promise.all([
        cmsAdaptersAdminService.listVendors(),
        cmsAdaptersAdminService.listAdapters(),
      ])
      setVendors(vList)
      setAdapters(aList)
    } catch (err) {
      notifyAdminError(err, '加载站点 API 适配器失败')
    }
  }, [])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  const openEditor = useCallback(
    (item?: CmsAdapterItem) => {
      if (item) {
        setEditingItem(item)
        setAdCms(item.cms)
        setAdVersionLabel(item.versionLabel)
        setAdMinVer(item.minVersion)
        setAdMaxVer(item.maxVersion)
        setAdGuide(item.installGuide)
        setAdNotes(item.notes)
        setAdSort(item.sort)
      } else {
        setEditingItem(null)
        setAdCms(search.cms || 'pbootcms')
        setAdVersionLabel('')
        setAdMinVer('')
        setAdMaxVer('')
        setAdGuide('')
        setAdNotes('')
        setAdSort(20)
      }
      setEditOpen(true)
    },
    [search.cms]
  )

  const handleSaveAdapter = async () => {
    if (!adVersionLabel.trim()) {
      appMessage.warning('请填写适配器版本号标签')
      return
    }
    setSaving(true)
    try {
      await cmsAdaptersAdminService.saveAdapter(
        {
          cms: adCms,
          versionLabel: adVersionLabel,
          minVersion: adMinVer,
          maxVersion: adMaxVer,
          installGuide: adGuide,
          notes: adNotes,
          sort: adSort,
        },
        editingItem?.id
      )
      appMessage.success(
        editingItem
          ? '适配器版本说明已更新'
          : '已登记新版本，请上传 ZIP 适配包后开启上架'
      )
      setEditOpen(false)
      await loadAll()
    } catch (err) {
      notifyAdminError(err, '保存适配器版本失败')
    } finally {
      setSaving(false)
    }
  }

  const handleDownload = useCallback(async (item: CmsAdapterItem) => {
    try {
      const res = await cmsAdaptersAdminService.downloadPackage(item.id)
      const url = URL.createObjectURL(res.blob)
      const a = document.createElement('a')
      a.href = url
      a.download = res.fileName
      document.body.appendChild(a)
      a.click()
      a.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      appMessage.success(`已触发下载适配包 ${res.fileName}`)
    } catch (err) {
      notifyAdminError(err, '下载适配包失败')
    }
  }, [])

  /* ==================== 6 列单行化标准表格 ==================== */
  const columns = useMemo<ColumnDef<DataTableFeatures, CmsAdapterItem>[]>(
    () => [
      {
        id: 'adapterEntity',
        accessorFn: (r) => `${r.cmsName} ${r.cms} ${r.versionLabel} ${r.notes}`,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='CMS 平台与适配器名' />
        ),
        cell: ({ row }) => {
          const it = row.original
          return (
            <div className='flex max-w-[268px] min-w-[210px] items-center gap-2.5'>
              <span className='grid size-8 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
                {extractAvatarChar(it.cmsName, '站')}
              </span>
              <div className='flex min-w-0 flex-col gap-0.5'>
                <button
                  type='button'
                  onClick={() => openEditor(it)}
                  className='truncate text-start text-[14px] leading-5 font-medium text-foreground underline-offset-3 hover:text-primary hover:underline'
                >
                  {it.cmsName} 直推接口包
                </button>
                <div className='truncate font-mono text-xs text-[var(--foreground-muted)]'>
                  {it.cms} · {it.notes || '官方标准免登录发布插件'}
                </div>
              </div>
            </div>
          )
        },
        enableHiding: false,
      },
      {
        accessorKey: 'versionLabel',
        header: () => <span>版本号</span>,
        cell: ({ row }) => (
          <Badge variant='info' className='font-mono whitespace-nowrap'>
            {row.original.versionLabel}
          </Badge>
        ),
      },
      {
        id: 'compatRange',
        accessorFn: (r) => `${r.minVersion || '*'} ~ ${r.maxVersion || '*'}`,
        header: () => <span>兼容站点区间</span>,
        cell: ({ row }) => (
          <span className='font-mono text-[13px] whitespace-nowrap text-[var(--foreground-secondary)] tabular-nums'>
            {row.original.minVersion || '*'} ~ {row.original.maxVersion || '*'}
          </span>
        ),
      },
      {
        id: 'pkgState',
        accessorFn: (r) => (r.packageReady ? 'ready' : 'pending'),
        header: () => <span>ZIP 分发包状态</span>,
        cell: ({ row }) => {
          const it = row.original
          if (it.packageReady && it.fileName) {
            return (
              <div className='inline-flex items-center gap-1.5 font-mono text-xs whitespace-nowrap text-foreground tabular-nums'>
                <FileArchive className='size-3.5 shrink-0 text-primary' />
                <span className='max-w-[170px] truncate'>{it.fileName}</span>
                <span className='text-[var(--foreground-muted)]'>
                  ({formatFileBytes(it.fileSize)})
                </span>
              </div>
            )
          }
          return (
            <Badge variant='warning' className='whitespace-nowrap'>
              待上传分发包
            </Badge>
          )
        },
      },
      {
        accessorKey: 'status',
        header: () => <span>上架状态</span>,
        cell: ({ row }) => {
          const it = row.original
          return (
            <div className='inline-flex items-center gap-2 whitespace-nowrap'>
              <Switch
                checked={it.status === 'active'}
                disabled={!canUpdate}
                onCheckedChange={async (checked) => {
                  try {
                    await cmsAdaptersAdminService.setStatus(
                      it.id,
                      checked ? 'active' : 'disabled'
                    )
                    appMessage.success(
                      checked ? '适配包已上架开放下载' : '适配包已下架停用'
                    )
                    await loadAll()
                  } catch (err) {
                    notifyAdminError(err, '请先上传有效 ZIP 包后再开启上架')
                  }
                }}
              />
              <StatusBadge
                tone={it.status === 'active' ? 'success' : 'neutral'}
                label={it.status === 'active' ? '已上架' : '未上架'}
              />
            </div>
          )
        },
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        id: 'cmsFilter',
        accessorKey: 'cms',
        header: () => <span>CMS 平台</span>,
        cell: ({ row }) => (
          <span className='text-xs whitespace-nowrap'>
            {row.original.cmsName}
          </span>
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        id: 'actions',
        header: () => <div className='text-end'>操作</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className='flex items-center justify-end gap-0.5 whitespace-nowrap'>
              {canUpload && (
                <Button
                  variant='ghost'
                  size='xs'
                  className='h-7 px-2 font-normal text-[var(--foreground-secondary)] hover:bg-primary/8 hover:text-primary'
                  onClick={() => setUploadTarget(item)}
                >
                  上传包
                </Button>
              )}
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant='ghost'
                    size='icon-xs'
                    aria-label='更多适配器操作'
                  >
                    <MoreHorizontal className='size-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-44'>
                  <DropdownMenuItem
                    disabled={!item.packageReady}
                    onClick={() => void handleDownload(item)}
                  >
                    <Download className='size-3.5' />
                    下载 ZIP 分发包
                  </DropdownMenuItem>
                  {canUpdate && (
                    <DropdownMenuItem onClick={() => openEditor(item)}>
                      <Edit3 className='size-3.5' />
                      编辑版本与安装说明
                    </DropdownMenuItem>
                  )}
                  {canUpload && (
                    <DropdownMenuItem onClick={() => setUploadTarget(item)}>
                      <Upload className='size-3.5' />
                      重新上传 ZIP 包
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )
        },
        enableHiding: false,
      },
    ],
    [canUpdate, canUpload, handleDownload, loadAll, openEditor]
  )

  const table = useTable({
    features: dataTableFeatures,
    data: adapters,
    columns,
    initialState: {
      pagination: { pageIndex: 0, pageSize: 10 },
      columnVisibility: { cmsFilter: false },
    },
  })

  useEffect(() => {
    const col = table.getColumn('cmsFilter')
    if (!col) return
    col.setFilterValue(search.cms ? [search.cms] : undefined)
  }, [search.cms, table])

  const cmsFacetOptions = useMemo(
    () => vendors.map((v) => ({ label: v.name, value: v.cms })),
    [vendors]
  )

  return (
    <>
      <TopBar
        section='基础设施与超管安全'
        title='站点 API 适配器'
        onRefresh={() => void loadAll()}
      />

      <Main>
        <DataTableFilterCard
          table={table}
          searchKey='adapterEntity'
          searchPlaceholder='搜索 CMS 平台名称、版本号或说明...'
          hasExtraFilter={Boolean(search.cms)}
          onResetExtra={() =>
            void navigate({ to: '/cms-adapters', search: {}, replace: true })
          }
          extraLeft={
            <DataTableFacetedFilter
              column={table.getColumn('cmsFilter')}
              title='CMS 平台'
              options={cmsFacetOptions}
            />
          }
          statusTabs={{
            columnId: 'status',
            allValue: 'all',
            options: [
              { value: 'all', label: '全部', count: adapters.length },
              {
                value: 'active',
                label: '已上架',
                count: adapters.filter((a) => a.status === 'active').length,
                dotColor: 'var(--success)',
              },
              {
                value: 'disabled',
                label: '未上架',
                count: adapters.filter((a) => a.status !== 'active').length,
                dotColor: 'var(--g-400)',
              },
            ],
          }}
        />

        <DataTablePanel
          table={table}
          entityLabel='个站点适配器版本'
          onRefresh={() => void loadAll()}
          columnLabels={{
            versionLabel: '版本号',
            compatRange: '兼容站点区间',
            pkgState: 'ZIP 分发包状态',
            status: '上架状态',
            cmsFilter: 'CMS 平台',
          }}
          actions={
            <>
              {canUpdate && (
                <Button size='sm' onClick={() => openEditor()}>
                  <Plus className='size-3.5' />
                  发布新适配器版本
                </Button>
              )}
              <Button
                variant='outline'
                size='sm'
                onClick={() => setVendorSortOpen(true)}
              >
                <SlidersHorizontal className='size-3.5' />
                CMS 平台排序 ({vendors.length})
              </Button>
            </>
          }
        />
      </Main>

      {/* 新建 / 编辑适配器版本弹窗 */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>
              {editingItem ? '编辑适配器版本说明' : '发布新站点适配器版本'}
            </DialogTitle>
            <DialogDescription>
              维护客户端免登录直推插件的兼容版本区间与站点部署指引，历史归档版本仅做下架保留以确保升级连续性。
            </DialogDescription>
          </DialogHeader>
          <div className='space-y-3.5'>
            <div className='grid grid-cols-2 gap-3'>
              <div className='space-y-1.5'>
                <Label>所属 CMS 平台</Label>
                <Select
                  value={adCms}
                  disabled={Boolean(editingItem)}
                  onValueChange={setAdCms}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {vendors.map((v) => (
                      <SelectItem key={v.cms} value={v.cms}>
                        {v.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className='space-y-1.5'>
                <Label>版本号标签</Label>
                <Input
                  value={adVersionLabel}
                  onChange={(e) => setAdVersionLabel(e.target.value)}
                  placeholder='v2.5.1 正式版'
                />
              </div>
              <div className='space-y-1.5'>
                <Label>最低兼容站点版本</Label>
                <Input
                  value={adMinVer}
                  onChange={(e) => setAdMinVer(e.target.value)}
                  placeholder='3.0.0'
                  className='font-mono'
                />
              </div>
              <div className='space-y-1.5'>
                <Label>最高兼容站点版本</Label>
                <Input
                  value={adMaxVer}
                  onChange={(e) => setAdMaxVer(e.target.value)}
                  placeholder='3.3.x'
                  className='font-mono'
                />
              </div>
            </div>
            <div className='space-y-1.5'>
              <Label>客户端部署与安装指引</Label>
              <Textarea
                rows={3}
                value={adGuide}
                onChange={(e) => setAdGuide(e.target.value)}
                placeholder='填写解压目录路径与站点通信密钥配置步骤...'
              />
            </div>
            <div className='space-y-1.5'>
              <Label>版本更新摘要</Label>
              <Input
                value={adNotes}
                onChange={(e) => setAdNotes(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setEditOpen(false)}
            >
              取消
            </Button>
            <Button
              size='sm'
              loading={saving}
              onClick={() => void handleSaveAdapter()}
            >
              保存版本信息
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 上传 .zip 适配包弹窗 */}
      <Dialog
        open={Boolean(uploadTarget)}
        onOpenChange={(op) => !op && setUploadTarget(null)}
      >
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>
              上传 ZIP 分发包 · {uploadTarget?.cmsName} (
              {uploadTarget?.versionLabel})
            </DialogTitle>
            <DialogDescription>
              自动核验标准 .zip 压缩包文件头签名与 20MB 体积上限，验证通过后即可上架开放客户端下载。
            </DialogDescription>
          </DialogHeader>

          {uploadTarget && (
            <UploadDropzone
              accept='.zip'
              maxSizeMb={20}
              requireZipMagic
              demoFileName={`${uploadTarget.cms}-getfa-adapter-${uploadTarget.id}.zip`}
              demoFileSize='1.62 MB'
              onFileVerified={async (verified) => {
                try {
                  await cmsAdaptersAdminService.uploadPackage(
                    uploadTarget.id,
                    verified.name,
                    verified.sizeBytes || 1_700_000,
                    verified.rawFile
                  )
                  await loadAll()
                } catch (err) {
                  notifyAdminError(err, '写入适配器压缩包失败')
                }
              }}
            />
          )}

          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>

      {/* CMS 厂商展示排序管理弹窗 */}
      <Dialog open={vendorSortOpen} onOpenChange={setVendorSortOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>CMS 建站平台展示顺序管理</DialogTitle>
            <DialogDescription>
              调整终端客户工作台「新建网站绑定」页面的建站系统优先排列顺序。
            </DialogDescription>
          </DialogHeader>
          <div className='max-h-[360px] divide-y divide-[var(--row-border)] overflow-y-auto rounded-[8px] border border-[var(--surface-border)]'>
            {vendors.map((v) => (
              <div
                key={v.cms}
                className='flex items-center justify-between px-3.5 py-2.5 text-xs'
              >
                <div>
                  <div className='font-medium text-foreground'>{v.name}</div>
                  <div className='font-mono text-[11px] text-[var(--foreground-muted)]'>
                    {v.cms} · 已上架 {v.activeCount}/{v.adapterCount} 个版本
                  </div>
                </div>
                <NumberStepper
                  size='xs'
                  value={v.sort}
                  min={1}
                  max={999}
                  step={10}
                  disabled={!canUpdate}
                  inputWidthClassName='w-12'
                  onChange={async (next) => {
                    await cmsAdaptersAdminService.updateVendorSort(v.cms, next)
                    await loadAll()
                  }}
                />
              </div>
            ))}
          </div>
          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>
    </>
  )
}
