import {
  API_ERROR_CODE,
  type ApiEnvelope,
  type ApiErrorCode,
} from '@/contracts/admin-dto'
import { appNotify } from '@/lib/feedback'

export class AdminApiError extends Error {
  readonly httpStatus: number
  readonly code: ApiErrorCode | string
  readonly trackId: string

  constructor(opts: {
    httpStatus: number
    code: ApiErrorCode | string
    message: string
    trackId?: string
  }) {
    super(opts.message)
    this.name = 'AdminApiError'
    this.httpStatus = opts.httpStatus
    this.code = opts.code
    this.trackId =
      opts.trackId ||
      `trk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
  }
}

export function makeTrackId(): string {
  return `trk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
}

export function notifyAdminError(err: unknown, fallbackTitle = '请求执行未通过') {
  if (err instanceof AdminApiError) {
    appNotify.error(
      `${fallbackTitle} (${err.httpStatus})`,
      err.message,
      err.trackId
    )
    return err
  }
  const msg = err instanceof Error ? err.message : '服务响应异常，请稍后重试'
  const fallback = new AdminApiError({
    httpStatus: 500,
    code: API_ERROR_CODE.VALIDATION_FAILED,
    message: msg,
  })
  appNotify.error(fallbackTitle, fallback.message, fallback.trackId)
  return fallback
}

export const ADMIN_API_MODE: 'mock' | 'http' =
  import.meta.env.VITE_ADMIN_API_MODE === 'http' ? 'http' : 'mock'

const ADMIN_TOKEN_STORAGE_KEY = 'getfa_admin_v2_token'

export function getStoredAdminToken(): string | null {
  try {
    return window.localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function setStoredAdminToken(token: string | null) {
  try {
    if (token) window.localStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, token)
    else window.localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY)
  } catch {
    // ignore storage quota errors
  }
}

export async function simulateLatency(ms = 90): Promise<void> {
  if (ms <= 0) return
  await new Promise<void>((resolve) => window.setTimeout(resolve, ms))
}

/**
 * 生产联调直连 NestJS (/api) HTTP 通道（主仓 MySQL 5.7.26 后端零改动切换）
 */
export async function requestAdminHttp<T>(
  path: string,
  init?: RequestInit & { params?: Record<string, unknown> }
): Promise<T> {
  const baseUrl = (import.meta.env.VITE_ADMIN_API_BASE as string) || '/api'
  const url = new URL(`${baseUrl}${path}`, window.location.origin)
  if (init?.params) {
    for (const [k, v] of Object.entries(init.params)) {
      if (v !== undefined && v !== null && v !== '') {
        url.searchParams.set(k, String(v))
      }
    }
  }
  const token = getStoredAdminToken()
  const headers = new Headers(init?.headers)
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (init?.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const res = await fetch(url.toString(), { ...init, headers })
  const payload = (await res.json()) as ApiEnvelope<T>
  if (!res.ok || (typeof payload.code === 'number' && payload.code !== 0 && payload.code !== 200)) {
    throw new AdminApiError({
      httpStatus: res.status || 400,
      code: payload.errorCode || API_ERROR_CODE.VALIDATION_FAILED,
      message: payload.message || `HTTP ${res.status}`,
      trackId: payload.trackId,
    })
  }
  return payload.data
}
