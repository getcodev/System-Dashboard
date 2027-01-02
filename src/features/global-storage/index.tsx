import { useCallback, useEffect, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  HardDrive,
  Save,
  Trash2,
  Zap,
} from 'lucide-react'
import {
  type PlatformStorageConfigItem,
  STORAGE_PROVIDER_OPTIONS,
  type StorageProviderCode,
} from '@/contracts/admin-dto'
import { appMessage } from '@/lib/feedback'
import {
  notifyAdminError,
  storageAdminService,
  useHasAdminPerm,
} from '@/services/admin'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { PasswordInput } from '@/components/password-input'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { StatusIcon } from '@/components/ui/status-icon'
import { Switch } from '@/components/ui/switch'

export function GlobalStorageConfig() {
  const canManage = useHasAdminPerm('system:platform-storage:manage')

  const [config, setConfig] = useState<PlatformStorageConfigItem | null>(null)
  const [provider, setProvider] = useState<StorageProviderCode>('aliyun')
  const [endpoint, setEndpoint] = useState(
    'https://oss-cn-hangzhou.aliyuncs.com'
  )
  const [region, setRegion] = useState('cn-hangzhou')
  const [bucket, setBucket] = useState('')
  const [accessKeyId, setAccessKeyId] = useState('')
  const [accessKeySecret, setAccessKeySecret] = useState('')
  const [publicBaseUrl, setPublicBaseUrl] = useState('')
  const [forcePathStyle, setForcePathStyle] = useState(false)
  const [enabled, setEnabled] = useState(true)
  const [localRevision, setLocalRevision] = useState(0)

  const [saving, setSaving] = useState(false)
  const [probing, setProbing] = useState(false)
  const [probeInfo, setProbeInfo] = useState<{
    latencyMs: number
    endpoint: string
    bucket: string
    checkedAt: string
  } | null>(null)

  const loadConfig = useCallback(async () => {
    try {
      const cfg = await storageAdminService.getConfig()
      setConfig(cfg)
      if (cfg) {
        setProvider(cfg.provider)
        setEndpoint(cfg.endpoint)
        setRegion(cfg.region)
        setBucket(cfg.bucket)
        setAccessKeyId(cfg.accessKeyId)
        setAccessKeySecret('')
        setPublicBaseUrl(cfg.publicBaseUrl)
        setForcePathStyle(cfg.forcePathStyle)
        setEnabled(cfg.enabled)
        setLocalRevision(cfg.revision)
      } else {
        setBucket('')
        setAccessKeyId('')
        setAccessKeySecret('')
        setPublicBaseUrl('')
        setLocalRevision(0)
      }
    } catch (err) {
      notifyAdminError(err, '读取全局对象存储配置失败')
    }
  }, [])

  useEffect(() => {
    void loadConfig()
  }, [loadConfig])

  const handleSave = async () => {
    if (!endpoint.trim() || !bucket.trim() || !accessKeyId.trim()) {
      appMessage.warning('请完整填写 Endpoint、Bucket 与 AccessKeyId')
      return
    }
    setSaving(true)
    try {
      const saved = await storageAdminService.upsert({
        provider,
        endpoint,
        region,
        bucket,
        accessKeyId,
        accessKeySecret: accessKeySecret.trim() || undefined,
        publicBaseUrl,
        forcePathStyle,
        enabled,
        revision: localRevision,
      })
      setConfig(saved)
      setLocalRevision(saved.revision)
      setAccessKeySecret('')
      appMessage.success(
        `全局对象存储凭据已加密落库（最新 revision=${saved.revision}）`
      )
    } catch (err) {
      notifyAdminError(err, '保存对象存储配置失败')
    } finally {
      setSaving(false)
    }
  }

  const handleProbe = async () => {
    setProbing(true)
    try {
      const res = await storageAdminService.testConnection()
      setProbeInfo({
        latencyMs: res.latencyMs,
        endpoint: res.endpoint,
        bucket: res.bucket,
        checkedAt: new Date().toTimeString().slice(0, 8),
      })
      appMessage.success(`读写探针校验通过（往返耗时 ${res.latencyMs}ms）`)
    } catch (err) {
      notifyAdminError(err, '对象存储连通性探测失败')
    } finally {
      setProbing(false)
    }
  }

  return (
    <>
      <TopBar
        section='基础设施与超管安全'
        title='全局对象存储'
        onRefresh={() => void loadConfig()}
      />

      <Main>
        <div className='grid grid-cols-1 gap-3.5 lg:grid-cols-[1.45fr_1fr]'>
          {/* 左卡：5 大云厂商配置表单（密钥单向写入不回传 + revision 乐观锁） */}
          <div className='space-y-4 rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]'>
            <div className='flex flex-wrap items-center justify-between gap-2 border-b border-[var(--row-border)] pb-3'>
              <div className='flex items-center gap-2'>
                <HardDrive className='size-4 text-primary' />
                <span className='text-[15px] font-medium text-[var(--foreground-strong)]'>
                  平台托管素材全局对象存储凭据
                </span>
              </div>
              <div className='flex items-center gap-2'>
                {config ? (
                  <>
                    <StatusBadge
                      tone={config.enabled ? 'success' : 'neutral'}
                      label={config.enabled ? '托管存储已启用' : '已停用'}
                    />
                    <Badge variant='neutral'>rev.{localRevision}</Badge>
                  </>
                ) : (
                  <Badge variant='warning'>尚未配置凭据</Badge>
                )}
              </div>
            </div>

            <Alert variant='info' className='py-2.5'>
              <StatusIcon tone='primary' size={16} />
              <div className='min-w-0 flex-1'>
                <AlertTitle className='flex flex-wrap items-center justify-between gap-2'>
                  <span>密钥单向加密保护 (select: false)</span>
                  {config && (
                    <button
                      type='button'
                      onClick={() => {
                        setLocalRevision(Math.max(0, localRevision - 1))
                        appMessage.warning(
                          '已模拟旧版本号 revision，点击保存可实测 409 乐观锁冲突保护'
                        )
                      }}
                      className='inline-flex items-center gap-1 text-xs text-primary hover:underline'
                    >
                      <AlertTriangle className='size-3' />
                      模拟并发 409
                    </button>
                  )}
                </AlertTitle>
                <AlertDescription className='text-xs'>
                  服务端使用 AES-256-GCM 加密存储 <code className='font-mono'>AccessKeySecret</code> 且永不向前端回传明文；编辑其他字段时将密钥框留空即自动保留原密钥。
                </AlertDescription>
              </div>
            </Alert>

            <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2'>
              <div className='space-y-1.5'>
                <Label>云存储服务商 (5 家官方适配)</Label>
                <Select
                  value={provider}
                  onValueChange={(v) => setProvider(v as StorageProviderCode)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STORAGE_PROVIDER_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className='space-y-1.5'>
                <Label>所属地域 (Region)</Label>
                <Input
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  placeholder='cn-hangzhou / ap-guangzhou / auto'
                  className='font-mono'
                />
              </div>

              <div className='space-y-1.5 sm:col-span-2'>
                <Label>S3 / OSS API Endpoint</Label>
                <Input
                  value={endpoint}
                  onChange={(e) => setEndpoint(e.target.value)}
                  placeholder='https://oss-cn-hangzhou.aliyuncs.com'
                  className='font-mono'
                />
              </div>

              <div className='space-y-1.5'>
                <Label>存储桶名称 (Bucket)</Label>
                <Input
                  value={bucket}
                  onChange={(e) => setBucket(e.target.value)}
                  placeholder='getfa-prod-assets'
                  className='font-mono'
                />
              </div>

              <div className='space-y-1.5'>
                <Label>外网 CDN 公开访问加速域名</Label>
                <Input
                  value={publicBaseUrl}
                  onChange={(e) => setPublicBaseUrl(e.target.value)}
                  placeholder='https://cdn-assets.getfa.cn'
                  className='font-mono'
                />
              </div>

              <div className='space-y-1.5'>
                <Label>AccessKey ID</Label>
                <Input
                  value={accessKeyId}
                  onChange={(e) => setAccessKeyId(e.target.value)}
                  className='font-mono'
                />
              </div>

              <div className='space-y-1.5'>
                <Label>AccessKey Secret（留空不改）</Label>
                <PasswordInput
                  value={accessKeySecret}
                  onChange={(e) => setAccessKeySecret(e.target.value)}
                  placeholder={
                    config
                      ? `已存密钥：${config.accessKeySecretMasked}`
                      : '首次配置必填密钥'
                  }
                />
              </div>
            </div>

            <div className='grid grid-cols-1 gap-2.5 rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-3 text-xs sm:grid-cols-2'>
              <label className='flex items-center justify-between'>
                <span>强制 Path-Style 寻址（MinIO 私有化必开）</span>
                <Switch
                  checked={forcePathStyle}
                  onCheckedChange={setForcePathStyle}
                />
              </label>
              <label className='flex items-center justify-between'>
                <span className='font-medium text-foreground'>
                  启用全局托管存储池
                </span>
                <Switch checked={enabled} onCheckedChange={setEnabled} />
              </label>
            </div>

            {canManage && (
              <div className='flex flex-wrap items-center justify-between gap-2 pt-1'>
                {config ? (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant='destructive' size='sm'>
                        <Trash2 className='size-3.5' />
                        清除存储凭据
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          确认清除平台全局对象存储配置？
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          清除后，未配置私有 OSS 的终端客户将无法上传新配图素材（触发 PLATFORM_STORAGE_UNAVAILABLE 门禁）。
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>取消</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={async () => {
                            await storageAdminService.clear()
                            setProbeInfo(null)
                            appMessage.success('已清除全局对象存储配置')
                            await loadConfig()
                          }}
                        >
                          确认清除
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                ) : (
                  <span />
                )}

                <Button
                  size='sm'
                  loading={saving}
                  onClick={() => void handleSave()}
                >
                  <Save className='size-3.5' />
                  保存加密配置
                </Button>
              </div>
            )}
          </div>

          {/* 右卡：POST /api/system/platform-storage/test 连通性读写探针 */}
          <div className='flex flex-col justify-between rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]'>
            <div className='space-y-3'>
              <div className='text-[15px] font-medium text-[var(--foreground-strong)]'>
                服务端连通性与临时对象读写探针
              </div>
              <p className='text-xs leading-5 text-[var(--foreground-secondary)]'>
                调用 <code className='font-mono'>POST /api/system/platform-storage/test</code> 由后端使用已落库的加密凭据向目标 Bucket 写入并立即清理极小探测对象，验证签名权限、TLS 握手与 SSRF 安全白名单。
              </p>

              {probeInfo ? (
                <div className='space-y-2 rounded-[10px] border border-[var(--success-border)] bg-[var(--success-bg)] p-4 text-xs'>
                  <div className='flex items-center gap-1.5 font-medium text-[var(--success-fg)]'>
                    <CheckCircle2 className='size-4' />
                    <span>存储桶 PUT / HEAD / DELETE 闭环探测通过</span>
                  </div>
                  <div className='space-y-1 font-mono text-[var(--foreground-secondary)] tabular-nums'>
                    <div>Endpoint: {probeInfo.endpoint}</div>
                    <div>Bucket: {probeInfo.bucket}</div>
                    <div>
                      往返延迟: {probeInfo.latencyMs} ms · 检测于{' '}
                      {probeInfo.checkedAt}
                    </div>
                  </div>
                </div>
              ) : (
                <div className='rounded-[10px] border border-dashed border-[var(--surface-border)] bg-[var(--surface-muted)] p-6 text-center text-xs text-[var(--foreground-tertiary)]'>
                  保存凭据后点击下方按钮发起实时读写验证
                </div>
              )}
            </div>

            <Button
              variant='outline'
              size='sm'
              loading={probing}
              disabled={!config}
              onClick={() => void handleProbe()}
              className='mt-4 w-full'
            >
              <Zap className='size-3.5 text-primary' />
              发起线上存储桶读写探测
            </Button>
          </div>
        </div>
      </Main>
    </>
  )
}
