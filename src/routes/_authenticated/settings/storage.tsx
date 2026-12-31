import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { CheckCircle2, Cloud } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { type StorageConfigState, useMockStore } from '@/mocks/mock-db'

const PROVIDERS: Array<{
  code: StorageConfigState['provider']
  name: string
  desc: string
}> = [
  {
    code: 'aliyun_oss',
    name: '阿里云对象存储 OSS',
    desc: '华东/华北多可用区与 CDN 边缘图片处理',
  },
  {
    code: 'tencent_cos',
    name: '腾讯云对象存储 COS',
    desc: '数据万象 WebP 自适应压缩与防盗链',
  },
  {
    code: 's3_compatible',
    name: 'S3 兼容协议 / 私有 MinIO',
    desc: '支持 Cloudflare R2 与政企内网私有部署',
  },
]

function StorageSettingsPage() {
  const storageConfig = useMockStore((s) => s.storageConfig)
  const saveStorageConfig = useMockStore((s) => s.saveStorageConfig)
  const [form, setForm] = useState(storageConfig)
  const [probed, setProbed] = useState(false)

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    saveStorageConfig(form)
    toast.success('全局对象存储与 CDN 分发域名配置已生效')
  }

  return (
    <form
      onSubmit={handleSave}
      className='flex w-full max-w-3xl flex-col gap-5 pb-10'
    >
      <div className='space-y-2'>
        <Label className='text-xs'>默认云存储驱动</Label>
        <div className='grid grid-cols-1 gap-2.5 sm:grid-cols-3'>
          {PROVIDERS.map((p) => {
            const active = form.provider === p.code
            return (
              <button
                key={p.code}
                type='button'
                onClick={() => setForm((prev) => ({ ...prev, provider: p.code }))}
                className={cn(
                  'flex flex-col items-start rounded-lg border p-3 text-start transition-colors',
                  active
                    ? 'border-foreground bg-muted/40'
                    : 'border-border/80 hover:bg-muted/20'
                )}
              >
                <div className='flex items-center gap-1.5 text-xs font-semibold'>
                  <Cloud className='size-3.5' />
                  <span>{p.name}</span>
                </div>
                <div className='mt-1 text-[11px] text-muted-foreground'>
                  {p.desc}
                </div>
              </button>
            )
          })}
        </div>
      </div>

      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
        <div className='space-y-1.5'>
          <Label className='text-xs'>Region 地域节点标识</Label>
          <Input
            value={form.region}
            onChange={(e) => setForm((p) => ({ ...p, region: e.target.value }))}
            className='h-8 font-mono text-xs'
          />
        </div>
        <div className='space-y-1.5'>
          <Label className='text-xs'>Bucket 存储桶名称</Label>
          <Input
            value={form.bucket}
            onChange={(e) => setForm((p) => ({ ...p, bucket: e.target.value }))}
            className='h-8 font-mono text-xs'
          />
        </div>
        <div className='space-y-1.5 sm:col-span-2'>
          <Label className='text-xs'>素材外链 CDN 加速域名</Label>
          <Input
            value={form.cdnDomain}
            onChange={(e) =>
              setForm((p) => ({ ...p, cdnDomain: e.target.value }))
            }
            className='h-8 font-mono text-xs'
          />
        </div>
        <div className='space-y-1.5'>
          <Label className='text-xs'>对象存储目录前缀</Label>
          <Input
            value={form.pathPrefix}
            onChange={(e) =>
              setForm((p) => ({ ...p, pathPrefix: e.target.value }))
            }
            className='h-8 font-mono text-xs'
          />
        </div>
        <div className='space-y-1.5'>
          <Label className='text-xs'>单张素材上传大小上限（MB）</Label>
          <Input
            type='number'
            min={1}
            max={100}
            value={form.maxFileMb}
            onChange={(e) =>
              setForm((p) => ({
                ...p,
                maxFileMb: Math.max(1, Number(e.target.value) || 10),
              }))
            }
            className='h-8 font-mono text-xs tabular-nums'
          />
        </div>
      </div>

      <div className='flex items-center justify-between rounded-lg border border-border/80 px-4 py-3'>
        <div>
          <div className='text-xs font-medium'>强制签发 HTTPS 安全素材外链</div>
          <div className='text-[11px] text-muted-foreground'>
            确保公众号、百家号及企业 CMS 抓取正文配图时不触发混合内容拦截
          </div>
        </div>
        <Switch
          checked={form.forceHttps}
          onCheckedChange={(checked) =>
            setForm((p) => ({ ...p, forceHttps: checked }))
          }
        />
      </div>

      {probed && (
        <div className='flex items-center gap-2 rounded-lg border border-border/80 bg-muted/25 px-3.5 py-2.5 text-xs'>
          <CheckCircle2 className='size-4 text-emerald-500' />
          <span>
            连通性探测通过：<code className='font-mono'>{form.cdnDomain}</code>{' '}
            写入与 HEAD 校验耗时 <strong className='font-mono'>26ms</strong>（TLS
            1.3 正常）
          </span>
        </div>
      )}

      <div className='flex justify-end gap-2'>
        <Button
          type='button'
          variant='outline'
          size='sm'
          onClick={() => {
            setProbed(true)
            toast.success('存储桶鉴权与 CDN 边缘回源探测成功')
          }}
        >
          连通性探测
        </Button>
        <Button type='submit' size='sm'>
          保存存储配置
        </Button>
      </div>
    </form>
  )
}

export const Route = createFileRoute('/_authenticated/settings/storage')({
  component: StorageSettingsPage,
})
