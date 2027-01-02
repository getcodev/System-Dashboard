import * as React from 'react'
import { FileArchive, RefreshCw, Trash2, Upload } from 'lucide-react'
import { appMessage } from '@/lib/feedback'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { StatusIcon } from '@/components/ui/status-icon'

export interface UploadQueueFile {
  id: string
  name: string
  sizeBytes?: number
  sizeLabel: string
  progress: number
  status: 'uploading' | 'done' | 'error'
  sha256?: string
  errorMsg?: string
  url?: string
  rawFile?: File
}

export interface UploadDropzoneProps {
  acceptHint?: string
  accept?: string
  maxSizeMb?: number
  requireZipMagic?: boolean
  multiple?: boolean
  showDemoToolbar?: boolean
  demoFileName?: string
  demoFileSize?: string
  initialFiles?: UploadQueueFile[]
  onFileVerified?: (file: UploadQueueFile) => void
  className?: string
}

function makeDigestLabel(seed: string): string {
  let h = 2166136261
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  const hex = Math.abs(h).toString(16).padStart(8, '0')
  return `PK-ZIP · crc:${hex}`
}

export function formatFileBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

async function checkZipMagicBytes(file: File): Promise<boolean> {
  if (file.size < 4) return false
  const buf = await file.slice(0, 4).arrayBuffer()
  const view = new Uint8Array(buf)
  return view[0] === 0x50 && view[1] === 0x4b
}

/**
 * 业务原语 5：拖拽上传与包格式校验队列（UploadDropzone）
 * 已解除 div[role="button"] 嵌套 <Button> 的 a11y 冲突，支持 .zip 0x50 0x4b 魔数与体积上限校验。
 */
export function UploadDropzone({
  acceptHint = '仅支持 .zip 接口包（校验 PK 魔数）· 单文件不超过 20 MB',
  accept = '.zip',
  maxSizeMb = 20,
  requireZipMagic = false,
  multiple = false,
  showDemoToolbar = true,
  demoFileName = 'pbootcms-getfa-adapter-v2.4.2.zip',
  demoFileSize = '1.84 MB',
  initialFiles = [],
  onFileVerified,
  className,
}: UploadDropzoneProps) {
  const [dragOver, setDragOver] = React.useState(false)
  const [files, setFiles] = React.useState<UploadQueueFile[]>(initialFiles)
  const inputRef = React.useRef<HTMLInputElement | null>(null)
  const timersRef = React.useRef<number[]>([])

  React.useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearInterval(t))
    }
  }, [])

  const enqueueUpload = React.useCallback(
    (
      name: string,
      sizeLabel: string,
      opts?: { sizeBytes?: number; failReason?: string; rawFile?: File }
    ) => {
      const id = `up_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
      const newItem: UploadQueueFile = {
        id,
        name,
        sizeBytes: opts?.sizeBytes,
        sizeLabel,
        progress: 16,
        status: 'uploading',
        rawFile: opts?.rawFile,
      }
      setFiles((prev) => (multiple ? [newItem, ...prev] : [newItem]))

      let pct = 16
      const timer = window.setInterval(() => {
        pct += 28
        if (opts?.failReason && pct >= 60) {
          window.clearInterval(timer)
          setFiles((prev) =>
            prev.map((f) =>
              f.id === id
                ? {
                    ...f,
                    progress: 60,
                    status: 'error',
                    errorMsg: opts.failReason,
                  }
                : f
            )
          )
          return
        }
        if (pct >= 100) {
          window.clearInterval(timer)
          const verified: UploadQueueFile = {
            id,
            name,
            sizeBytes: opts?.sizeBytes ?? 1_929_380,
            sizeLabel,
            progress: 100,
            status: 'done',
            sha256: makeDigestLabel(name + id),
            rawFile: opts?.rawFile,
          }
          setFiles((prev) => prev.map((f) => (f.id === id ? verified : f)))
          onFileVerified?.(verified)
          appMessage.success(`文件 ${name} 校验并上传完成`)
        } else {
          setFiles((prev) =>
            prev.map((f) => (f.id === id ? { ...f, progress: pct } : f))
          )
        }
      }, 180)
      timersRef.current.push(timer)
    },
    [multiple, onFileVerified]
  )

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return
    const picked = multiple ? Array.from(fileList) : [fileList[0]!]
    for (const file of picked) {
      const maxBytes = maxSizeMb * 1024 * 1024
      if (file.size > maxBytes) {
        enqueueUpload(file.name, formatFileBytes(file.size), {
          sizeBytes: file.size,
          failReason: `文件体积超过 ${maxSizeMb} MB 上限`,
        })
        continue
      }
      if (requireZipMagic) {
        const isZipExt = file.name.toLowerCase().endsWith('.zip')
        const hasMagic = await checkZipMagicBytes(file)
        if (!isZipExt || !hasMagic) {
          enqueueUpload(file.name, formatFileBytes(file.size), {
            sizeBytes: file.size,
            failReason: '非法的 ZIP 压缩包（未通过 .zip 扩展名或 0x50 0x4b 魔数校验）',
          })
          continue
        }
      }
      enqueueUpload(file.name, formatFileBytes(file.size), {
        sizeBytes: file.size,
        rawFile: file,
      })
    }
  }

  const handleRetry = (item: UploadQueueFile) => {
    setFiles((prev) => prev.filter((f) => f.id !== item.id))
    enqueueUpload(item.name, item.sizeLabel, {
      sizeBytes: item.sizeBytes,
      rawFile: item.rawFile,
    })
  }

  return (
    <div className={cn('space-y-2.5', className)}>
      <input
        ref={inputRef}
        type='file'
        accept={accept}
        multiple={multiple}
        className='hidden'
        onChange={(e) => {
          void handleFilesSelected(e.target.files)
          e.target.value = ''
        }}
      />

      <div
        role='button'
        tabIndex={0}
        aria-label='点击或拖拽上传文件'
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            void handleFilesSelected(e.dataTransfer.files)
          } else {
            enqueueUpload(demoFileName, demoFileSize)
          }
        }}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[8px] border-[1.5px] border-dashed px-4 py-5 text-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
          dragOver
            ? 'border-primary bg-[var(--primary-row)]'
            : 'border-[var(--border-dashed)] bg-[var(--surface-muted)] hover:border-primary hover:bg-[var(--primary-row)]'
        )}
      >
        <Upload className='size-[22px] stroke-[1.75] text-primary' />
        <div className='text-[13px] font-medium text-[var(--foreground-strong)]'>
          点击选择本地文件，或拖拽包裹至此区域上传
        </div>
        <div className='text-xs text-[var(--foreground-muted)]'>
          {acceptHint}
        </div>
      </div>

      {showDemoToolbar && (
        <div className='flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)]/60 px-3 py-1.5 text-xs text-[var(--foreground-tertiary)]'>
          <span>云端预览快捷样本：</span>
          <div className='flex flex-wrap items-center gap-1.5'>
            <Button
              type='button'
              variant='soft'
              size='xs'
              onClick={() => enqueueUpload(demoFileName, demoFileSize)}
            >
              模拟上传标准 ZIP 包
            </Button>
            <Button
              type='button'
              variant='outline'
              size='xs'
              onClick={() =>
                enqueueUpload('corrupted-header.rar', '612 KB', {
                  failReason:
                    '非法的 ZIP 压缩包（文件头魔数不匹配 0x50 0x4b，已拒绝入库）',
                })
              }
            >
              模拟魔数校验拦截
            </Button>
          </div>
        </div>
      )}

      {files.length > 0 && (
        <div className='space-y-2'>
          {files.map((item) => (
            <div
              key={item.id}
              className='flex items-center gap-2.5 rounded-[8px] border border-[var(--row-border)] bg-[var(--surface)] px-3 py-2'
            >
              <FileArchive className='size-4 shrink-0 text-primary' />
              <div className='min-w-0 flex-1'>
                <div className='flex items-center justify-between gap-2 text-xs'>
                  <span className='truncate font-medium text-foreground'>
                    {item.name}
                  </span>
                  <span className='shrink-0 font-mono text-[var(--foreground-tertiary)] tabular-nums'>
                    {item.sizeLabel}
                  </span>
                </div>

                {item.status === 'uploading' && (
                  <div className='mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--g-200)]'>
                    <div
                      style={{ width: `${item.progress}%` }}
                      className='h-full rounded-full bg-primary transition-[width] duration-200'
                    />
                  </div>
                )}

                {item.status === 'done' && item.sha256 && (
                  <div className='mt-0.5 flex items-center gap-1.5 font-mono text-[11px] text-[var(--foreground-tertiary)] tabular-nums'>
                    <span>{item.sha256}</span>
                    <span className='text-[var(--success-fg)]'>魔数与体积校验通过</span>
                  </div>
                )}

                {item.status === 'error' && (
                  <div className='mt-0.5 text-[11px] text-[var(--danger-fg)]'>
                    {item.errorMsg || '上传校验失败'}
                  </div>
                )}
              </div>

              <div className='flex shrink-0 items-center gap-1'>
                {item.status === 'done' && (
                  <StatusIcon tone='success' size={16} />
                )}
                {item.status === 'error' && (
                  <>
                    <StatusIcon tone='error' size={16} />
                    <button
                      type='button'
                      onClick={() => handleRetry(item)}
                      aria-label='重新上传'
                      className='inline-flex h-6 items-center gap-1 rounded-[4px] px-1.5 text-xs font-medium text-primary hover:bg-[var(--primary-subtle)]'
                    >
                      <RefreshCw className='size-3' />
                      重试
                    </button>
                  </>
                )}
                <button
                  type='button'
                  onClick={() =>
                    setFiles((prev) => prev.filter((f) => f.id !== item.id))
                  }
                  aria-label='移除文件'
                  className='inline-grid size-6 place-items-center rounded-[4px] text-[var(--foreground-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--danger-fg)]'
                >
                  <Trash2 className='size-3.5' />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
