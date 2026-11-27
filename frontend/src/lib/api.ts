/**
 * HTTP client terpusat ke REST API Laravel (satu-satunya tempat yang memanggil fetch).
 *
 * - Base URL dari `VITE_API_URL` (default http://127.0.0.1:8000/api).
 * - Autentikasi: header `Authorization: Bearer <token>`. Token (bukan data aplikasi) disimpan di localStorage
 *   agar sesi login bertahan setelah halaman dimuat ulang; seluruh data bisnis berasal dari MongoDB lewat API.
 * - Error dinormalisasi menjadi `ApiError` dengan pesan berbahasa Indonesia dari server.
 */

const BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? 'http://127.0.0.1:8000/api').replace(/\/+$/, '')
const TOKEN_KEY = 'meurasa-token'

export const tokenStore = {
  get(): string | null { try { return localStorage.getItem(TOKEN_KEY) } catch { return null } },
  set(t: string) { try { localStorage.setItem(TOKEN_KEY, t) } catch { /* penyimpanan diblokir: sesi hanya berlaku di tab ini */ } },
  clear() { try { localStorage.removeItem(TOKEN_KEY) } catch { /* abaikan */ } },
}

export interface ApiMeta { page: number; per_page: number; total: number; last_page: number }

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly errors?: Record<string, string[]>) { super(message); this.name = 'ApiError' }
}

export const errorMessage = (e: unknown) => (e instanceof ApiError ? e.message : e instanceof Error ? e.message : 'Terjadi kesalahan tak terduga.')

type Query = Record<string, string | number | boolean | undefined | null | (string | number)[]>

function qs(query?: Query) {
  if (!query) return ''
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null || v === '' || v === false) continue
    p.set(k, Array.isArray(v) ? v.join(',') : String(v))
  }
  const s = p.toString()
  return s ? `?${s}` : ''
}

let onUnauthorized: (() => void) | null = null
/** Dipanggil store agar sesi yang kedaluwarsa (HTTP 401 saat membawa token) ditangani di satu tempat. */
export const setUnauthorizedHandler = (fn: (() => void) | null) => { onUnauthorized = fn }

async function request<T>(method: string, path: string, opts: { body?: unknown; query?: Query; signal?: AbortSignal } = {}): Promise<{ data: T; meta?: ApiMeta }> {
  const token = tokenStore.get()
  let res: Response
  try {
    res = await fetch(`${BASE}${path}${qs(opts.query)}`, {
      method,
      signal: opts.signal,
      headers: { Accept: 'application/json', ...(opts.body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    })
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e
    throw new ApiError(`Tidak dapat terhubung ke server (${BASE}). Pastikan backend Laravel berjalan.`, 0)
  }
  let json: { success?: boolean; message?: string; data?: T; meta?: ApiMeta; errors?: Record<string, string[]> } | null = null
  try { json = await res.json() } catch { /* respons bukan JSON */ }
  if (!res.ok || json?.success === false) {
    if (res.status === 401 && token && path !== '/auth/login') onUnauthorized?.()
    throw new ApiError(json?.message || `Permintaan gagal (HTTP ${res.status}).`, res.status, json?.errors)
  }
  return { data: json?.data as T, meta: json?.meta }
}

export const api = {
  get: <T>(path: string, query?: Query, signal?: AbortSignal) => request<T>('GET', path, { query, signal }).then((r) => r.data),
  /** GET daftar berpaginasi: mengembalikan data + meta. */
  page: <T>(path: string, query?: Query, signal?: AbortSignal) => request<T[]>('GET', path, { query, signal }).then((r) => ({ items: r.data, meta: r.meta! })),
  post: <T = unknown>(path: string, body?: unknown) => request<T>('POST', path, { body: body ?? {} }).then((r) => r.data),
  put: <T = unknown>(path: string, body?: unknown) => request<T>('PUT', path, { body: body ?? {} }).then((r) => r.data),
  patch: <T = unknown>(path: string, body?: unknown) => request<T>('PATCH', path, { body: body ?? {} }).then((r) => r.data),
  delete: <T = unknown>(path: string) => request<T>('DELETE', path).then((r) => r.data),
}
