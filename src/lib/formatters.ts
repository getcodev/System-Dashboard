import { appNotify } from './feedback'

export const INDUSTRY_LABEL_MAP: Record<string, string> = {
  ind_machinery: '智能制造',
  ind_legal: '法律服务',
  ind_medical: '医疗健康',
  ind_chemical: '环保包装',
  ind_software: '工业物联',
  ind_catering: '餐饮供应链',
  ind_ecommerce: '跨境电商',
  ind_finance: '企服财税',
}

export function resolveIndustryLabel(id: string | null | undefined): string {
  if (!id) return '通用企服'
  return INDUSTRY_LABEL_MAP[id] || id
}

export function extractAvatarChar(
  text: string | null | undefined,
  fallback = '企'
): string {
  const clean = (text || '').trim().replace(/^[#@\s]+/, '')
  if (!clean) return fallback
  return clean.slice(0, 1).toUpperCase()
}

export function formatShortDate(raw: string | null | undefined): string {
  if (!raw) return '—'
  const clean = raw.trim()
  if (clean.length >= 10) return clean.slice(0, 10)
  return clean
}

export function formatDateTime(raw: string | null | undefined): string {
  if (!raw) return '—'
  return raw.replace('T', ' ').replace(/\.\d+Z$/, '')
}

export function formatRelativeTime(raw: string | null | undefined): string {
  if (!raw) return '从未活跃'
  const normalized = raw.includes('T') ? raw : raw.replace(' ', 'T')
  const parsed = Date.parse(normalized)
  if (Number.isNaN(parsed)) return raw.slice(0, 10)

  const refNow = Math.max(
    Date.now(),
    Date.parse('2027-01-02T21:00:00+08:00')
  )
  const diffSec = Math.floor((refNow - parsed) / 1000)

  if (diffSec < 90) return '刚刚'
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} 分钟前`

  const dTarget = new Date(parsed)
  const dNow = new Date(refNow)
  const pad = (n: number) => String(n).padStart(2, '0')
  const hm = `${pad(dTarget.getHours())}:${pad(dTarget.getMinutes())}`

  const sameDay =
    dTarget.getFullYear() === dNow.getFullYear() &&
    dTarget.getMonth() === dNow.getMonth() &&
    dTarget.getDate() === dNow.getDate()
  if (sameDay) return `今天 ${hm}`

  const diffDays = Math.floor(diffSec / 86400)
  if (diffDays === 1) return `昨天 ${hm}`
  if (diffDays < 30) return `${diffDays} 天前`
  return `${dTarget.getFullYear()}-${pad(dTarget.getMonth() + 1)}-${pad(dTarget.getDate())}`
}

export function formatPlanShortBadge(planName: string | null | undefined): {
  shortLabel: string
  variant: 'primary' | 'info' | 'warning' | 'neutral' | 'success'
} {
  const name = planName || ''
  if (!name) return { shortLabel: '未订阅', variant: 'neutral' }
  if (name.includes('旗舰')) return { shortLabel: '旗舰版', variant: 'primary' }
  if (name.includes('专业')) return { shortLabel: '专业版', variant: 'info' }
  if (name.includes('矩阵') || name.includes('官网')) {
    return { shortLabel: '矩阵专享', variant: 'success' }
  }
  if (name.includes('试用') || name.includes('体验')) {
    return { shortLabel: '试用版', variant: 'warning' }
  }
  return { shortLabel: name.split('·')[0]!.trim(), variant: 'neutral' }
}

export function exportRowsToCsv(
  filenamePrefix: string,
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>,
  summaryText?: string
): void {
  const escapeCell = (val: string | number | null | undefined) => {
    const str = val === null || val === undefined ? '' : String(val)
    const safe = /^[=+\-@]/.test(str) ? `'${str}` : str
    return `"${safe.replace(/"/g, '""')}"`
  }

  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ]
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], {
    type: 'text/csv;charset=utf-8;',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${filenamePrefix}-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
  appNotify.success(
    summaryText || `已导出 ${rows.length} 条记录 CSV`,
    '已附加 UTF-8 编码头与表格公式安全转义'
  )
}
