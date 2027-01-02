import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  Download,
  Edit3,
  FileArchive,
  Plus,
  Upload,
  Webhook,
} from 'lucide-react'
import { type CmsAdapterItem, type CmsVendorItem } from '@/contracts/admin-dto'
import { appMessage } from '@/lib/feedback'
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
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

  const selectedCms = search.cms || 'all'

  // 新建 / 编辑版本元数据弹窗（严格对齐真实后端：无删除接口！）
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

  // 上传 ZIP 适配包弹窗
  const [uploadTarget, setUploadTarget] = useState<CmsAdapterItem | null>(null)

  const loadAll = useCallback(async () => {
    try {
      const [vList, aList] = await Promise.all([
        cmsAdaptersAdminService.listVendors(),
        cmsAdaptersAdminService.listAdapters(
          selectedCms === 'all' ? undefined : selectedCms
        ),
      ])
      setVendors(vList)
      setAdapters(aList)
    } catch (err) {
      notifyAdminError(err, '加载站点 API 适配器失败')
    }
  }, [selectedCms])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  const openEditor = (item?: CmsAdapterItem) => {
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
      setAdCms(selectedCms !== 'all' ? selectedCms : 'pbootcms')
      setAdVersionLabel('')
      setAdMinVer('')
      setAdMaxVer('')
      setAdGuide('')
      setAdNotes('')
      setAdSort(20)
    }
    setEditOpen(true)
  }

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
          : '已创建草稿版本，请继续上传签名 .zip 适配包后开启上架'
      )
      setEditOpen(false)
      await loadAll()
    } catch (err) {
      notifyAdminError(err, '保存适配器版本失败')
    } finally {
      setSaving(false)
    }
  }

  const handleDownload = async (item: CmsAdapterItem) => {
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
      appMessage.success(`已触发下载接口包 ${res.fileName}`)
    } catch (err) {
      notifyAdminError(err, '下载 ZIP 接口包失败')
    }
  }

  return (
    <>
      <TopBar
        section='基础设施与超管安全'
        title='站点 API 适配器'
        onRefresh={() => void loadAll()}
      />

      <Main>
        <div className='grid grid-cols-1 gap-3.5 lg:grid-cols-[296px_1fr]'>
          {/* 左卡：11 大 CMS 建站系统厂商导航与排序 */}
          <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] shadow-[var(--shadow-card)]'>
            <div className='flex items-center justify-between border-b border-[var(--row-border)] px-4 py-3'>
              <div className='flex items-center gap-1.5 text-[13px] font-medium text-[var(--foreground-strong)]'>
                <Webhook className='size-4 text-primary' />
                <span>CMS 建站系统字典 ({vendors.length})</span>
              </div>
            </div>

            <div className='divide-y divide-[var(--row-border)]'>
              <button
                type='button'
                onClick={() =>
                  void navigate({
                    to: '/cms-adapters',
                    search: {},
                    replace: true,
                  })
                }
                className={`flex w-full items-center justify-between px-4 py-2.5 text-start text-xs transition-colors ${
                  selectedCms === 'all'
                    ? 'bg-[var(--primary-subtle)] font-medium text-primary'
                    : 'text-foreground hover:bg-[var(--surface-hover)]'
                }`}
              >
                <span>全部 CMS 系统版本包</span>
                <span className='font-mono tabular-nums'>
                  {vendors.reduce((acc, v) => acc + v.adapterCount, 0)} 包
                </span>
              </button>

              {vendors.map((v) => {
                const active = selectedCms === v.cms
                return (
                  <div
                    key={v.cms}
                    className={`flex items-center justify-between gap-2 px-3.5 py-2 transition-colors ${
                      active
                        ? 'bg-[var(--primary-subtle)]'
                        : 'hover:bg-[var(--surface-hover)]'
                    }`}
                  >
                    <button
                      type='button'
                      onClick={() =>
                        void navigate({
                          to: '/cms-adapters',
                          search: { cms: v.cms },
                          replace: true,
                        })
                      }
                      className='min-w-0 flex-1 text-start'
                    >
                      <div
                        className={`truncate text-xs ${
                          active
                            ? 'font-medium text-primary'
                            : 'text-foreground'
                        }`}
                      >
                        {v.name}
                      </div>
                      <div className='font-mono text-[11px] text-[var(--foreground-muted)] tabular-nums'>
                        {v.cms} · 上架 {v.activeCount}/{v.adapterCount}
                      </div>
                    </button>

                    <NumberStepper
                      size='xs'
                      value={v.sort}
                      min={1}
                      max={999}
                      step={10}
                      disabled={!canUpdate}
                      inputWidthClassName='w-10'
                      ariaLabel={`${v.name} 排序`}
                      onChange={async (next) => {
                        await cmsAdaptersAdminService.updateVendorSort(
                          v.cms,
                          next
                        )
                        await loadAll()
                      }}
                    />
                  </div>
                )
              })}
            </div>
          </div>

          {/* 右卡：适配器版本包列表（packageReady 防呆校验 + ZIP 魔数上传下载，无虚构删除按钮） */}
          <div className='overflow-hidden rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] shadow-[var(--shadow-card)]'>
            <div className='flex flex-wrap items-center justify-between gap-2 border-b border-[var(--row-border)] px-4 py-3'>
              <div>
                <div className='text-[14px] font-medium text-[var(--foreground-strong)]'>
                  免登录直推接口适配包版本库
                </div>
                <div className='text-xs text-[var(--foreground-tertiary)]'>
                  必须先上传通过 <code className='font-mono'>0x50 0x4b</code> 魔数校验的 <code className='font-mono'>.zip</code> 压缩包（≤20MB），方可开启上架供终端客户下载安装
                </div>
              </div>
              {canUpdate && (
                <Button size='sm' onClick={() => openEditor()}>
                  <Plus className='size-3.5' />
                  发布新适配器版本
                </Button>
              )}
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>所属 CMS 与版本号</TableHead>
                  <TableHead>兼容站点版本区间</TableHead>
                  <TableHead>ZIP 接口包状态</TableHead>
                  <TableHead>上架分发开关</TableHead>
                  <TableHead className='text-end'>包上传与下载</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {adapters.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className='py-10 text-center text-xs text-[var(--foreground-tertiary)]'
                    >
                      该 CMS 厂商下尚未登记任何接口适配包版本
                    </TableCell>
                  </TableRow>
                ) : (
                  adapters.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div className='text-[13px] font-medium text-foreground'>
                          {item.versionLabel}
                        </div>
                        <div className='text-xs text-[var(--foreground-tertiary)]'>
                          {item.cmsName}
                        </div>
                      </TableCell>
                      <TableCell className='font-mono text-xs tabular-nums'>
                        {item.minVersion || '*'} ~ {item.maxVersion || '*'}
                      </TableCell>
                      <TableCell>
                        {item.packageReady && item.fileName ? (
                          <div>
                            <div className='flex items-center gap-1 font-mono text-xs text-foreground'>
                              <FileArchive className='size-3.5 text-primary' />
                              <span className='max-w-[190px] truncate'>
                                {item.fileName}
                              </span>
                            </div>
                            <div className='font-mono text-[11px] text-[var(--foreground-muted)] tabular-nums'>
                              {formatFileBytes(item.fileSize)} · 已就绪
                            </div>
                          </div>
                        ) : (
                          <Badge variant='warning'>
                            待上传 ZIP 包 (packageReady=false)
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className='flex items-center gap-2'>
                          <Switch
                            checked={item.status === 'active'}
                            disabled={!canUpdate}
                            onCheckedChange={async (checked) => {
                              try {
                                await cmsAdaptersAdminService.setStatus(
                                  item.id,
                                  checked ? 'active' : 'disabled'
                                )
                                appMessage.success(
                                  checked ? '适配包已上架开放下载' : '适配包已下架停用'
                                )
                                await loadAll()
                              } catch (err) {
                                notifyAdminError(err, '上架状态变更被防呆规则拦截')
                              }
                            }}
                          />
                          <StatusBadge
                            tone={
                              item.status === 'active' ? 'success' : 'neutral'
                            }
                            label={
                              item.status === 'active' ? '已上架' : '未上架'
                            }
                          />
                        </div>
                      </TableCell>
                      <TableCell className='text-end'>
                        <div className='flex items-center justify-end gap-1'>
                          {canUpload && (
                            <Button
                              variant='outline'
                              size='xs'
                              onClick={() => setUploadTarget(item)}
                            >
                              <Upload className='size-3.5' />
                              上传包
                            </Button>
                          )}
                          <Button
                            variant='ghost'
                            size='xs'
                            disabled={!item.packageReady}
                            onClick={() => void handleDownload(item)}
                          >
                            <Download className='size-3.5' />
                            下载
                          </Button>
                          {canUpdate && (
                            <Button
                              variant='ghost'
                              size='icon-xs'
                              aria-label='编辑版本说明'
                              onClick={() => openEditor(item)}
                            >
                              <Edit3 className='size-3.5' />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </Main>

      {/* 560px 新建 / 编辑适配器版本弹窗 */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>
              {editingItem ? '编辑适配器版本说明' : '登记新 CMS 适配器版本'}
            </DialogTitle>
            <DialogDescription>
              真实后端仅开放新增、更新、上传压缩包与上下架，不提供物理删除以免破坏存量站点升级指引。
            </DialogDescription>
          </DialogHeader>
          <div className='space-y-3.5'>
            <div className='grid grid-cols-2 gap-3'>
              <div className='space-y-1.5'>
                <Label>所属 CMS 厂商标识</Label>
                <Input
                  value={adCms}
                  disabled={Boolean(editingItem)}
                  onChange={(e) => setAdCms(e.target.value)}
                  className='font-mono'
                />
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
                <Label>最低兼容 CMS 版本</Label>
                <Input
                  value={adMinVer}
                  onChange={(e) => setAdMinVer(e.target.value)}
                  placeholder='3.0.0'
                  className='font-mono'
                />
              </div>
              <div className='space-y-1.5'>
                <Label>最高兼容 CMS 版本</Label>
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
              <Label>版本变更说明 (notes)</Label>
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

      {/* 560px 上传 .zip 适配包弹窗（集成 UploadDropzone 0x50 0x4b 魔数与 20MB 校验） */}
      <Dialog
        open={Boolean(uploadTarget)}
        onOpenChange={(op) => !op && setUploadTarget(null)}
      >
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>
              上传 ZIP 接口包 · {uploadTarget?.cmsName} ({uploadTarget?.versionLabel})
            </DialogTitle>
            <DialogDescription>
              POST /api/system/cms-adapters/{uploadTarget?.id}/package · 强制校验 .zip 扩展名、PK 魔数头（0x50 0x4b）与 20MB 上限。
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
    </>
  )
}
