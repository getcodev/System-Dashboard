import { useState } from 'react'
import { Copy, HardDrive, Loader2, Play } from 'lucide-react'
import { appMessage, copyToClipboard } from '@/lib/feedback'
import { useMockStore } from '@/mocks/mock-db'
import { NumberStepper, UploadDropzone } from '@/components/biz'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { SecretCopy } from '@/components/secret-copy'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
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

export function GlobalStorageConfig() {
  const storage = useMockStore((s) => s.globalStorage)
  const saveGlobalStorage = useMockStore((s) => s.saveGlobalStorage)

  const [provider, setProvider] = useState(storage.provider)
  const [endpoint, setEndpoint] = useState(storage.endpoint)
  const [region, setRegion] = useState(storage.region)
  const [bucket, setBucket] = useState(storage.bucket)
  const [accessKeyId, setAccessKeyId] = useState(storage.accessKeyId)
  const [cdnDomain, setCdnDomain] = useState(storage.cdnDomain)
  const [pathPrefix, setPathPrefix] = useState(storage.pathPrefix)
  const [forcePathStyle, setForcePathStyle] = useState(storage.forcePathStyle)
  const [forceHttps, setForceHttps] = useState(storage.forceHttps)
  const [maxFileMb, setMaxFileMb] = useState(storage.maxFileMb)

  const [probing, setProbing] = useState(false)
  const [probeLatency, setProbeLatency] = useState(38)
  const [lastUploadedUrl, setLastUploadedUrl] = useState(
    `${storage.cdnDomain}/materials/2027/sample-probe.webp`
  )

  const handleProbe = () => {
    setProbing(true)
    window.setTimeout(() => {
      setProbing(false)
      setProbeLatency(34 + Math.floor(Math.random() * 14))
      appMessage.success('对象存储网关读写与 CORS 预检全部通过')
    }, 1100)
  }

  return (
    <>
      <TopBar section='系统内容与资源' title='全局对象存储' />
      <Main>
        <div className='grid grid-cols-1 gap-3.5 lg:grid-cols-12'>
          {/* 左栏：S3 / OSS / COS 兼容存储配置主卡 */}
          <Card className='space-y-4 p-5 lg:col-span-7'>
            <div className='flex flex-wrap items-center justify-between gap-2 border-b border-[var(--row-border)] pb-3.5'>
              <div className='flex items-center gap-2'>
                <HardDrive className='size-4 text-primary' />
                <h2 className='text-card-title text-[var(--foreground-strong)]'>
                  全局对象存储网关配置
                </h2>
              </div>
              <div className='flex items-center gap-2'>
                <Badge variant='neutral' className='font-mono tabular-nums'>
                  乐观锁 revision #{storage.revision}
                </Badge>
                <span className='font-mono text-xs text-[var(--foreground-muted)]'>
                  {storage.updatedAt}
                </span>
              </div>
            </div>

            <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2'>
              <div className='space-y-1.5'>
                <Label className='text-xs'>云存储协议厂商</Label>
                <Select
                  value={provider}
                  onValueChange={(v) => setProvider(v as typeof provider)}
                >
                  <SelectTrigger className='w-full'>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='aliyun_oss'>
                      阿里云 OSS 对象存储
                    </SelectItem>
                    <SelectItem value='tencent_cos'>
                      腾讯云 COS 对象存储
                    </SelectItem>
                    <SelectItem value='s3_compatible'>
                      AWS S3 / MinIO / R2 兼容协议
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className='space-y-1.5'>
                <Label className='text-xs'>所属地域 (Region)</Label>
                <Input
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className='font-mono'
                />
              </div>

              <div className='space-y-1.5'>
                <Label className='text-xs'>存储桶名称 (Bucket)</Label>
                <Input
                  value={bucket}
                  onChange={(e) => setBucket(e.target.value)}
                  className='font-mono'
                />
              </div>

              <div className='space-y-1.5'>
                <Label className='text-xs'>内网/公网 Endpoint</Label>
                <Input
                  value={endpoint}
                  onChange={(e) => setEndpoint(e.target.value)}
                  className='font-mono'
                />
              </div>

              <div className='space-y-1.5'>
                <Label className='text-xs'>AccessKeyId</Label>
                <Input
                  value={accessKeyId}
                  onChange={(e) => setAccessKeyId(e.target.value)}
                  className='font-mono'
                />
              </div>

              <div className='space-y-1.5'>
                <Label className='text-xs'>
                  AccessKeySecret（D-02 密钥脱敏保护）
                </Label>
                <div className='pt-0.5'>
                  <SecretCopy
                    value={storage.accessKeySecretRaw}
                    maskedValue={storage.accessKeySecretMasked}
                  />
                </div>
              </div>

              <div className='space-y-1.5'>
                <Label className='text-xs'>CDN 公开加速域名</Label>
                <Input
                  value={cdnDomain}
                  onChange={(e) => setCdnDomain(e.target.value)}
                  className='font-mono'
                />
              </div>

              <div className='space-y-1.5'>
                <Label className='text-xs'>对象归档目录前缀</Label>
                <Input
                  value={pathPrefix}
                  onChange={(e) => setPathPrefix(e.target.value)}
                  className='font-mono'
                />
              </div>
            </div>

            <div className='divide-y divide-[var(--row-border)] rounded-[8px] border border-[var(--row-border)]'>
              <div className='flex items-center justify-between px-3.5 py-2.5 text-[13px]'>
                <span>启用 S3 Path-Style 路径寻址 (forcePathStyle)</span>
                <Switch
                  checked={forcePathStyle}
                  onCheckedChange={setForcePathStyle}
                />
              </div>
              <div className='flex items-center justify-between px-3.5 py-2.5 text-[13px]'>
                <span>强制改写外链图片为 HTTPS 分发链接</span>
                <Switch checked={forceHttps} onCheckedChange={setForceHttps} />
              </div>
              <div className='flex items-center justify-between px-3.5 py-2.5 text-[13px]'>
                <span>单张素材图片转存体积上限 (MB)</span>
                <NumberStepper
                  size='xs'
                  value={maxFileMb}
                  min={2}
                  max={100}
                  onChange={setMaxFileMb}
                />
              </div>
            </div>

            <div className='flex justify-end'>
              <Button
                type='button'
                size='sm'
                onClick={() => {
                  saveGlobalStorage({
                    provider,
                    endpoint,
                    region,
                    bucket,
                    accessKeyId,
                    cdnDomain,
                    pathPrefix,
                    forcePathStyle,
                    forceHttps,
                    maxFileMb,
                  })
                  appMessage.success(
                    `对象存储配置已保存（revision #${storage.revision + 1}）`
                  )
                }}
              >
                保存全局存储配置
              </Button>
            </div>
          </Card>

          {/* 右栏：连通性探测（局部毛玻璃遮罩）与上传转存沙盒 */}
          <Card className='relative space-y-4 overflow-hidden p-5 lg:col-span-5'>
            <div className='flex items-center justify-between gap-2'>
              <h2 className='text-card-title text-[var(--foreground-strong)]'>
                连通性探测与上传转存沙盒
              </h2>
              <Button
                type='button'
                variant='outline'
                size='xs'
                onClick={handleProbe}
              >
                <Play className='size-3' />
                探测网关连通性
              </Button>
            </div>

            <dl className='grid grid-cols-2 gap-3 rounded-[8px] bg-[var(--surface-muted)] p-3.5 text-xs'>
              <div>
                <dt className='text-[var(--foreground-tertiary)]'>
                  PUT / HEAD 读写延迟
                </dt>
                <dd className='mt-0.5 font-mono text-sm font-medium text-[var(--success-fg)] tabular-nums'>
                  {probeLatency} ms
                </dd>
              </div>
              <div>
                <dt className='text-[var(--foreground-tertiary)]'>
                  TLS 证书与签名
                </dt>
                <dd className='mt-0.5'>
                  <StatusBadge tone='success' label='TLS 1.3 · V4 签名正常' />
                </dd>
              </div>
              <div className='col-span-2'>
                <dt className='text-[var(--foreground-tertiary)]'>
                  CORS 跨域白名单检测
                </dt>
                <dd className='mt-0.5 font-mono text-foreground'>
                  Allow-Origin: https://*.getfa.cn (200 OK)
                </dd>
              </div>
            </dl>

            <div className='space-y-2'>
              <div className='text-xs font-medium text-foreground'>
                静态资源拖拽转存演练
              </div>
              <UploadDropzone
                demoFileName='article-hero-banner-2027.webp'
                demoFileSize='428 KB'
                onFileVerified={(f) => {
                  setLastUploadedUrl(
                    `${cdnDomain.replace(/\/+$/, '')}/${pathPrefix}${encodeURIComponent(f.name)}`
                  )
                }}
              />
            </div>

            <div className='flex items-center justify-between gap-2 rounded-[8px] border border-[var(--row-border)] px-3 py-2 text-xs'>
              <span className='truncate font-mono text-[var(--foreground-secondary)]'>
                {lastUploadedUrl}
              </span>
              <button
                type='button'
                onClick={() =>
                  void copyToClipboard(lastUploadedUrl, '已复制 CDN 资源链接')
                }
                className='inline-flex shrink-0 items-center gap-1 font-medium text-primary hover:underline'
              >
                <Copy className='size-3' />
                复制 URL
              </button>
            </div>

            {probing && (
              <div className='absolute inset-0 z-[10] flex flex-col items-center justify-center gap-2 bg-[color-mix(in_srgb,var(--surface)_78%,transparent)] text-[13px] text-[var(--foreground-secondary)] backdrop-blur-[2px]'>
                <Loader2 className='size-5 animate-spin text-primary' />
                <span>正在执行 PUT / GET 签名握手与 CDN 回源探测...</span>
              </div>
            )}
          </Card>
        </div>
      </Main>
    </>
  )
}
