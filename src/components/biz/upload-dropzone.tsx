import * as React from 'react'
import { FileArchive, RefreshCw, Trash2, Upload } from 'lucide-react'
import { appMessage } from '@/lib/feedback'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { StatusIcon } from '@/components/ui/status-icon'

export interface UploadQueueFile {
  id: string
  name: string
  sizeLabel: string
  progress: number
  status: 'uploading' | 'done' | 'error'
  sha256?: string
  errorMsg?: string
  url?: string
}

export interface UploadDropzoneProps {
  acceptHint?: string
  accept?: string
  demoFileName?: string
  demoFileSize?: string
  initialFiles?: UploadQueueFile[]
  onFileVerified?: (file: UploadQueueFile) => void
  className?: string
}

function makeFakeSha256(seed: string): string {
  let h = 2166136261
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  const hex = Math.abs(h).toString(16).padStart(8, '0')
  return `sha256:${hex}9f3c...e41b`
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

/**
 * 业务原语 5：拖拽上传与 SHA256 校验进度队列（UploadDropzone）
 * 支持真实文件选择/拖拽 + 点击演示模拟入队、平滑进度条、SHA256 验签绿勾、失败重试与移除。
 */
export function UploadDropzone({
  acceptHint = '支持 .zip / .json / .png / .webp · 单文件不超过 20 MB',
  accept = '.zip,.json,.png,.webp,.jpg',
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

  const startSimulatedUpload = React.useCallback(
    (name: string, sizeLabel: string, shouldFail = false) => {
      const id = `up_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
      const newItem: UploadQueueFile = {
        id,
        name,
        sizeLabel,
        progress: 14,
        status: 'uploading',
      }
      setFiles((prev) => [newItem, ...prev])

      let pct = 14
      const timer = window.setInterval(() => {
        pct += 26
        if (shouldFail && pct >= 65) {
          window.clearInterval(timer)
          setFiles((prev) =>
            prev.map((f) =>
              f.id === id
                ? {
                    ...f,
                    progress: 64,
                    status: 'error',
                    errorMsg: '包签名清单 manifest.json 摘要不匹配，请重试',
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
            sizeLabel,
            progress: 100,
            status: 'done',
            sha256: makeFakeSha256(name + id),
            url: `https://cdn.getfa.cn/uploads/${encodeURIComponent(name)}`,
          }
          setFiles((prev) => prev.map((f) => (f.id === id ? verified : f)))
          onFileVerified?.(verified)
          appMessage.success(`文件 ${name} 上传并通过 SHA256 验签`)
        } else {
          setFiles((prev) =>
            prev.map((f) => (f.id === id ? { ...f, progress: pct } : f))
          )
        }
      }, 220)
      timersRef.current.push(timer)
    },
    [onFileVerified]
  )

  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return
    Array.from(fileList).forEach((file) => {
      startSimulatedUpload(file.name, formatBytes(file.size), false)
    })
  }

  const handleRetry = (item: UploadQueueFile) => {
    setFiles((prev) => prev.filter((f) => f.id !== item.id))
    startSimulatedUpload(item.name, item.sizeLabel, false)
  }

  return (
    <div className={cn('space-y-2.5', className)}>
      <input
        ref={inputRef}
        type='file'
        accept={accept}
        multiple
        className='hidden'
        onChange={(e) => {
          handleFilesSelected(e.target.files)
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
            handleFilesSelected(e.dataTransfer.files)
          } else {
            startSimulatedUpload(demoFileName, demoFileSize, false)
          }
        }}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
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
          点击选择本地文件，或将包裹拖拽至此区域上传
        </div>
        <div className='text-xs text-[var(--foreground-muted)]'>
          {acceptHint}
        </div>
        <div className='mt-1 flex flex-wrap items-center justify-center gap-2'>
          <Button
            type='button'
            variant='soft'
            size='xs'
            onClick={(e) => {
              e.stopPropagation()
              startSimulatedUpload(demoFileName, demoFileSize, false)
            }}
          >
            一键模拟上传标准包
          </Button>
          <Button
            type='button'
            variant='outline'
            size='xs'
            onClick={(e) => {
              e.stopPropagation()
              startSimulatedUpload('broken-signature-pkg.zip', '612 KB', true)
            }}
          >
            模拟验签失败重传
          </Button>
        </div>
      </div>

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
                    <span className='text-[var(--success-fg)]'>校验通过</span>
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
