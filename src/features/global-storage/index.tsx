import { useCallback, useEffect, useState } from 'react'
import {
  CheckCircle2,
  HardDrive,
  Save,
  ShieldCheck,
  Trash2,
  Zap,
} from 'lucide-react'
import {
  type PlatformStorageConfigItem,
  STORAGE_PROVIDER_OPTIONS,
  type StorageProviderCode,
} from '@/contracts/admin-dto'
import { appMessage } from '@/lib/feedback'
import { cn } from '@/lib/utils'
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
      appMessage.warning('请完整填写接入地址、存储桶名称与访问密钥标识')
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
      appMessage.success('全局对象存储配置已加密保存')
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
      appMessage.success(`对象存储读写连通性自检通过（往返耗时 ${res.latencyMs}ms）`)
    } catch (err) {
      notifyAdminError(err, '对象存储连通性自检未通过')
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
        <div className='mx-auto w-full max-w-[980px] space-y-4'>
          {/* 主配置白卡：驱动胶囊切换 + 脱敏密钥按需重填 + 右上角 [连通性自检] + [保存配置] */}
          <div className='space-y-5 rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]'>
            <div className='flex flex-wrap items-center justify-between gap-3 border-b border-[var(--row-border)] pb-4'>
              <div className='flex items-center gap-2.5'>
                <span className='grid size-9 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-primary'>
                  <HardDrive className='size-4' />
                </span>
                <div>
                  <div className='flex items-center gap-2'>
                    <span className='text-[15px] font-medium text-[var(--foreground-strong)]'>
                      平台托管素材全局对象存储
                    </span>
                    {config ? (
                      <StatusBadge
                        tone={config.enabled ? 'success' : 'neutral'}
                        label={config.enabled ? '托管服务运行中' : '已停用'}
                      />
                    ) : (
                      <Badge variant='warning'>待初始化</Badge>
                    )}
                  </div>
                  <div className='mt-0.5 text-xs text-[var(--foreground-tertiary)]'>
                    为全平台企业客户文章配图、资质附件与分发适配包提供统一高可用云存储服务
                  </div>
                </div>
              </div>

              <div className='flex items-center gap-2'>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  loading={probing}
                  disabled={!config}
                  onClick={() => void handleProbe()}
                >
                  <Zap className='size-3.5 text-primary' />
                  连通性自检
                </Button>
                {canManage && (
                  <Button
                    type='button'
                    size='sm'
                    loading={saving}
                    onClick={() => void handleSave()}
                  >
                    <Save className='size-3.5' />
                    保存配置
                  </Button>
                )}
              </div>
            </div>

            {/* 云存储驱动快速切换胶囊 */}
            <div className='space-y-2'>
              <Label>云存储驱动厂商</Label>
              <div className='grid grid-cols-2 gap-2 sm:grid-cols-5'>
                {STORAGE_PROVIDER_OPTIONS.map((opt) => {
                  const active = provider === opt.value
                  return (
                    <button
                      key={opt.value}
                      type='button'
                      onClick={() => setProvider(opt.value)}
                      className={cn(
                        'flex h-9 items-center justify-center rounded-[8px] border px-3 text-[13px] transition-colors',
                        active
                          ? 'border-primary bg-[var(--primary-subtle)] font-medium text-primary'
                          : 'border-[var(--surface-border)] bg-[var(--surface)] text-[var(--foreground-secondary)] hover:bg-[var(--surface-hover)]'
                      )}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* 分组表单字段 */}
            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
              <div className='space-y-1.5 sm:col-span-2'>
                <Label>服务接入域名 (Endpoint)</Label>
                <Input
                  value={endpoint}
                  onChange={(e) => setEndpoint(e.target.value)}
                  placeholder='https://oss-cn-hangzhou.aliyuncs.com'
                  className='font-mono'
                />
              </div>

              <div className='space-y-1.5'>
                <Label>所属地域标识 (Region)</Label>
                <Input
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  placeholder='cn-hangzhou / ap-guangzhou / auto'
                  className='font-mono'
                />
              </div>

              <div className='space-y-1.5'>
                <Label>存储空间名称 (Bucket)</Label>
                <Input
                  value={bucket}
                  onChange={(e) => setBucket(e.target.value)}
                  placeholder='getfa-prod-assets'
                  className='font-mono'
                />
              </div>

              <div className='space-y-1.5'>
                <Label>访问密钥 ID (AccessKey ID)</Label>
                <Input
                  value={accessKeyId}
                  onChange={(e) => setAccessKeyId(e.target.value)}
                  className='font-mono'
                />
              </div>

              <div className='space-y-1.5'>
                <Label>访问密钥密文（留空保持已存密钥不变）</Label>
                <PasswordInput
                  value={accessKeySecret}
                  onChange={(e) => setAccessKeySecret(e.target.value)}
                  placeholder={
                    config
                      ? `已加密存储：${config.accessKeySecretMasked}`
                      : '首次配置请填入密钥'
                  }
                />
              </div>

              <div className='space-y-1.5 sm:col-span-2'>
                <Label>公网 CDN 分发加速域名</Label>
                <Input
                  value={publicBaseUrl}
                  onChange={(e) => setPublicBaseUrl(e.target.value)}
                  placeholder='https://cdn-assets.getfa.cn'
                  className='font-mono'
                />
              </div>
            </div>

            <div className='grid grid-cols-1 gap-3 rounded-[10px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-3.5 text-xs sm:grid-cols-2'>
              <label className='flex items-center justify-between'>
                <span>启用路径寻址兼容模式（私有化兼容存储开启）</span>
                <Switch
                  checked={forcePathStyle}
                  onCheckedChange={setForcePathStyle}
                />
              </label>
              <label className='flex items-center justify-between'>
                <span className='font-medium text-foreground'>
                  启用全局托管对象存储服务
                </span>
                <Switch checked={enabled} onCheckedChange={setEnabled} />
              </label>
            </div>

            {probeInfo && (
              <div className='flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--success-border)] bg-[var(--success-bg)] px-4 py-3 text-xs'>
                <div className='flex items-center gap-2 font-medium text-[var(--success-fg)]'>
                  <CheckCircle2 className='size-4' />
                  <span>存储空间读写与临时对象清理自检通过</span>
                </div>
                <span className='font-mono text-[var(--foreground-secondary)] tabular-nums'>
                  {probeInfo.bucket} · 往返延迟 {probeInfo.latencyMs}ms · 检测于{' '}
                  {probeInfo.checkedAt}
                </span>
              </div>
            )}

            <Alert variant='info' className='py-2.5'>
              <StatusIcon tone='primary' size={16} />
              <div className='min-w-0 flex-1'>
                <AlertTitle className='flex items-center gap-1.5 text-xs'>
                  <ShieldCheck className='size-3.5 text-primary' />
                  <span>密钥单向高强度加密保护</span>
                </AlertTitle>
                <AlertDescription className='flex flex-wrap items-center justify-between gap-2 text-xs'>
                  <span>
                    存储密钥经服务端对称加密持久化保存且不回传明文；日常调整域名或地域时将密钥框留空即可。
                  </span>
                  {canManage && config && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <button
                          type='button'
                          className='inline-flex items-center gap-1 text-xs text-[var(--danger-fg)] hover:underline'
                        >
                          <Trash2 className='size-3' />
                          清空当前存储凭据
                        </button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            确认清空平台全局对象存储凭据？
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            清空后，未配置自有存储的企业客户将暂时无法上传新的文章配图与附件。
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>取消</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={async () => {
                              await storageAdminService.clear()
                              setProbeInfo(null)
                              appMessage.success('已清空全局对象存储配置')
                              await loadConfig()
                            }}
                          >
                            确认清空
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </AlertDescription>
              </div>
            </Alert>
          </div>
        </div>
      </Main>
    </>
  )
}
