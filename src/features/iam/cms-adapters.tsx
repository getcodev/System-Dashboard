import { useMemo, useState } from 'react'
import {
  type ColumnDef,
  type PaginationState,
  type SortingState,
  useTable,
} from '@tanstack/react-table'
import { Code2, PackageOpen } from 'lucide-react'
import { appMessage } from '@/lib/feedback'
import {
  type CmsVendorAdapterItem,
  useMockStore,
} from '@/mocks/mock-db'
import {
  CodeViewer,
  NumberStepper,
  UploadDropzone,
} from '@/components/biz'
import {
  type DataTableFeatures,
  dataTableFeatures,
  DataTableFilterCard,
  DataTablePanel,
} from '@/components/data-table'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { SecretCopy } from '@/components/secret-copy'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'

export function CmsAdaptersCenter() {
  const vendors = useMockStore((s) => s.cmsAdapters)
  const updateSort = useMockStore((s) => s.updateCmsVendorSort)
  const togglePublish = useMockStore((s) => s.toggleCmsVersionPublish)
  const addPackageVersion = useMockStore((s) => s.addCmsPackageVersion)

  const [sorting, setSorting] = useState<SortingState>([])
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const [globalFilter, setGlobalFilter] = useState('')

  const [activeVendorId, setActiveVendorId] = useState<string | null>(null)
  const [mappingJson, setMappingJson] = useState<{
    title: string
    json: string
  } | null>(null)

  const activeVendor = useMemo(
    () => vendors.find((v) => v.id === activeVendorId) || null,
    [activeVendorId, vendors]
  )

  const columns = useMemo<
    ColumnDef<DataTableFeatures, CmsVendorAdapterItem>[]
  >(
    () => [
      {
        accessorKey: 'name',
        header: () => <span>建站 CMS 厂商 / 协议标识</span>,
        cell: ({ row }) => {
          const v = row.original
          return (
            <div className='max-w-[340px]'>
              <div className='flex items-center gap-2'>
                <span className='font-medium text-[var(--foreground-strong)]'>
                  {v.name}
                </span>
                <Badge variant='info' className='font-mono'>
                  {v.cms}
                </Badge>
              </div>
              <div className='mt-0.5 truncate text-xs text-[var(--foreground-tertiary)]'>
                {v.description}
              </div>
            </div>
          )
        },
      },
      {
        id: 'versionsCount',
        header: () => (
          <span className='block text-end'>已上架可用 / 历史总版本</span>
        ),
        meta: { className: 'text-end font-mono tabular-nums' },
        cell: ({ row }) => {
          const v = row.original
          const pub = v.versions.filter((x) => x.published).length
          return (
            <span className='font-mono tabular-nums'>
              <b className='font-medium text-[var(--success-fg)]'>{pub}</b> /{' '}
              {v.versions.length} 版
            </span>
          )
        },
      },
      {
        accessorKey: 'sort',
        header: () => <span>展示排序</span>,
        meta: { className: 'ps-6' },
        cell: ({ row }) => (
          <NumberStepper
            size='xs'
            value={row.original.sort}
            min={1}
            max={999}
            step={10}
            onChange={(val) => {
              updateSort(row.original.id, val)
              appMessage.info(`已更新「${row.original.name}」排序`)
            }}
          />
        ),
      },
      {
        id: 'actions',
        header: () => <span className='block text-end'>版本与接口包</span>,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <Button
            type='button'
            variant='soft'
            size='xs'
            onClick={() => setActiveVendorId(row.original.id)}
          >
            <PackageOpen className='size-3.5' />
            版本与插件包管理
          </Button>
        ),
      },
    ],
    [updateSort]
  )

  const table = useTable({
    features: dataTableFeatures,
    data: vendors,
    columns,
    state: { sorting, pagination, globalFilter },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    onGlobalFilterChange: setGlobalFilter,
  })

  return (
    <>
      <TopBar section='权限与超管治理' title='站点 API · CMS 适配器' />
      <Main>
        <DataTableFilterCard
          table={table}
          searchPlaceholder='搜索 CMS 厂商名称（如 PBootCMS、WordPress）...'
        />
        <DataTablePanel table={table} entityLabel='类 CMS 建站适配器' />
      </Main>

      {/* 720px 版本与插件包管理抽屉（顶部集成 UploadDropzone .zip + SHA256 入库） */}
      <Sheet
        open={Boolean(activeVendor)}
        onOpenChange={(o) => !o && setActiveVendorId(null)}
      >
        <SheetContent size='lg' className='flex flex-col'>
          {activeVendor && (
            <>
              <SheetHeader>
                <SheetTitle>
                  插件包版本管理 · {activeVendor.name} ({activeVendor.cms})
                </SheetTitle>
              </SheetHeader>

              <div className='flex-1 space-y-5 overflow-y-auto p-5'>
                <div className='space-y-2'>
                  <div className='text-sm font-medium text-foreground'>
                    上传新版本 .zip 建站发布接口包（自动校验 SHA256 并入库）
                  </div>
                  <UploadDropzone
                    accept='.zip'
                    acceptHint='仅允许 .zip 签名插件包 · 上传验签通过后自动生成新版本条目'
                    demoFileName={`${activeVendor.cms}-getfa-connector-v2.5.0.zip`}
                    demoFileSize='1.92 MB'
                    onFileVerified={(f) => {
                      const verNum = `v2.5.${activeVendor.versions.length}`
                      addPackageVersion(activeVendor.id, {
                        version: verNum,
                        compatRange: `${activeVendor.name} 最新主线兼容`,
                        sha256: f.sha256 || 'sha256:9e41c2...f10a',
                        sizeLabel: f.sizeLabel,
                      })
                    }}
                  />
                </div>

                <div className='space-y-2.5'>
                  <div className='text-sm font-medium text-foreground'>
                    已入库适配器版本清单 ({activeVendor.versions.length})
                  </div>
                  {activeVendor.versions.map((ver) => (
                    <Card key={ver.id} className='space-y-3 p-4'>
                      <div className='flex flex-wrap items-center justify-between gap-2'>
                        <div className='flex items-center gap-2'>
                          <span className='font-mono text-sm font-medium text-[var(--foreground-strong)]'>
                            {ver.version}
                          </span>
                          <Badge variant='neutral'>{ver.signMethod}</Badge>
                          <StatusBadge
                            tone={ver.published ? 'success' : 'neutral'}
                            label={ver.published ? '已上架开放下载' : '已下架'}
                          />
                        </div>

                        <div className='flex items-center gap-2.5'>
                          <Button
                            type='button'
                            variant='outline'
                            size='xs'
                            onClick={() =>
                              setMappingJson({
                                title: `${activeVendor.cms} ${ver.version} · 字段映射契约`,
                                json: ver.fieldMappingJson,
                              })
                            }
                          >
                            <Code2 className='size-3' />
                            字段映射
                          </Button>
                          <Switch
                            checked={ver.published}
                            onCheckedChange={() => {
                              togglePublish(activeVendor.id, ver.id)
                              appMessage.info(
                                `版本 ${ver.version} 已${ver.published ? '下架' : '上架'}`
                              )
                            }}
                          />
                        </div>
                      </div>

                      <div className='flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--foreground-tertiary)]'>
                        <span>兼容范围：{ver.compatRange}</span>
                        <span className='font-mono tabular-nums'>
                          {ver.packageSize} · {ver.packageSha256}
                        </span>
                      </div>

                      <div className='flex items-center gap-2 text-xs'>
                        <span className='text-[var(--foreground-tertiary)]'>
                          Webhook 验签密钥模板（D-02 脱敏）：
                        </span>
                        <SecretCopy
                          value={ver.webhookSecretRaw}
                          maskedValue={ver.webhookSecretMasked}
                        />
                      </div>
                    </Card>
                  ))}
                </div>
              </div>

              <SheetFooter>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => setActiveVendorId(null)}
                >
                  关闭抽屉
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>

      <Dialog
        open={Boolean(mappingJson)}
        onOpenChange={(o) => !o && setMappingJson(null)}
      >
        <DialogContent size='sm'>
          {mappingJson && (
            <>
              <DialogHeader>
                <DialogTitle>{mappingJson.title}</DialogTitle>
              </DialogHeader>
              <CodeViewer
                title='field-mapping.json'
                statusBadge='SCHEMA v2'
                code={mappingJson.json}
              />
              <DialogFooter>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => setMappingJson(null)}
                >
                  关闭
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
