// Thin client for the Al Najah CMS API (same origin, cookie session + CSRF header)

export type Role = 'admin' | 'editor'
export interface User { id: number; email: string; name: string; role: Role; totpEnabled: boolean }
export interface DocSummary { key: string; updatedAt: string; publishedAt: string | null; hasUnpublished: boolean }
export interface Doc extends DocSummary { rev?: string; draft: unknown; published: unknown }
export interface Media { id: number; url: string; name: string; width: number; height: number; bytes: number; kind?: 'image' | 'video'; altEn: string; altAr: string; createdAt: string }
export type InboxKind = 'case' | 'newsletter'
export interface InboxItem { id: number; kind: InboxKind; name: string; email: string; phone: string; summary: string; fields: Record<string, string>; fileName: string | null; status: 'new' | 'done'; emailSent: boolean; createdAt: string }
export type InboxCounts = Record<InboxKind, number>
export interface Integrity { at: string; available: boolean; checked: number; issues: { type: 'changed' | 'missing' | 'added'; file: string; approvable?: boolean }[] }
export interface Revision { id: number; note: string; createdAt: string; by: string }

const BASE = '/cms/api'
let csrf = ''
export function setCsrf(token: string) { csrf = token }

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

let onUnauthorized: () => void = () => {}
export function setUnauthorizedHandler(fn: () => void) { onUnauthorized = fn }

async function request<T>(method: string, path: string, body?: unknown, isForm = false): Promise<T> {
  const headers: Record<string, string> = {}
  if (method !== 'GET') headers['X-CSRF-Token'] = csrf
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'
  const res = await fetch(BASE + path, {
    method,
    headers,
    credentials: 'same-origin',
    body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
  })
  let data: any = null
  try { data = await res.json() } catch { /* empty */ }
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth/')) onUnauthorized()
    throw new ApiError(res.status, data?.error || `Request failed (${res.status})`)
  }
  return data as T
}

export const api = {
  me: () => request<{ user: User; csrf: string }>('GET', '/auth/me'),
  login: (email: string, password: string) =>
    request<{ needs2fa: boolean; csrf: string; user: User | null }>('POST', '/auth/login', { email, password }),
  verify2fa: (code: string) => request<{ csrf: string; user: User }>('POST', '/auth/2fa', { code }),
  logout: () => request('POST', '/auth/logout'),
  setup: (token: string, password: string) => request('POST', '/auth/setup', { token, password }),
  changePassword: (current: string, password: string) => request('POST', '/auth/password', { current, password }),
  enroll2fa: () => request<{ secret: string; uri: string }>('POST', '/auth/2fa/enroll'),
  confirm2fa: (code: string) => request<{ recoveryCodes: string[] }>('POST', '/auth/2fa/confirm', { code }),
  newRecoveryCodes: (code: string) => request<{ recoveryCodes: string[] }>('POST', '/auth/2fa/recovery', { code }),

  docs: () => request<{ docs: DocSummary[] }>('GET', '/docs'),
  doc: (key: string) => request<{ doc: Doc | null }>('GET', '/docs/' + encodeURIComponent(key)),
  saveDraft: (key: string, data: unknown, rev?: string) => request<{ doc: Doc }>('PUT', '/docs/' + encodeURIComponent(key), { data, rev }),
  publish: (keys?: string[], note = '') => request<{ published: string[] }>('POST', '/publish', keys ? { keys, note } : { note }),
  revisions: (key: string) => request<{ revisions: Revision[] }>('GET', '/revisions/' + encodeURIComponent(key)),
  restore: (id: number) => request<{ restored: string }>('POST', `/revisions/${id}/restore`),

  media: () => request<{ media: Media[] }>('GET', '/media'),
  upload: (file: File) => { const f = new FormData(); f.append('file', file); return request<{ media: Media }>('POST', '/media', f, true) },
  updateMedia: (id: number, altEn: string, altAr: string) => request<{ media: Media }>('PATCH', `/media/${id}`, { altEn, altAr }),
  deleteMedia: (id: number) => request('DELETE', `/media/${id}`),

  users: () => request<{ users: any[] }>('GET', '/users'),
  invite: (email: string, name: string, role: Role) => request<{ id: number; setupLink: string }>('POST', '/users', { email, name, role }),
  updateUser: (id: number, patch: Record<string, unknown>) => request<{ ok: boolean; setupLink?: string }>('PATCH', `/users/${id}`, patch),
  deleteUser: (id: number) => request('DELETE', `/users/${id}`),
  inbox: (kind?: InboxKind) => request<{ items: InboxItem[]; counts: InboxCounts }>('GET', '/inbox' + (kind ? `?kind=${kind}` : '')),
  inboxCounts: () => request<{ counts: InboxCounts | null }>('GET', '/inbox/counts'),
  inboxStatus: (id: number, status: 'new' | 'done') => request('PATCH', `/inbox/${id}`, { status }),
  inboxDelete: (id: number) => request('DELETE', `/inbox/${id}`),
  inboxFileUrl: (id: number) => `${BASE}/inbox/${id}/file`,
  integrity: () => request<Integrity>('GET', '/integrity'),
  integrityScan: () => request<Integrity>('POST', '/integrity/scan'),
  integrityApprove: () => request<Integrity>('POST', '/integrity/approve'),
  audit: () => request<{ entries: any[] }>('GET', '/audit'),
}
