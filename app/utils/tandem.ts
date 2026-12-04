import { refreshSession } from './logto'
import { ensureFreshToken } from './session'

function buildHeaders(init?: HeadersInit) {
  const headers = new Headers(init)
  const token = localStorage.getItem('token')?.trim()
  if (token) headers.set('Authorization', token.startsWith('Bearer ') ? token : `Bearer ${token}`)
  return headers
}

let notInstalledRedirected = false

function redirectIfNotInstalled(headers: Headers) {
  const slug = headers.get('x-mb-not-installed')
  const page = headers.get('x-mb-install-page')
  if (notInstalledRedirected || !slug || !page?.startsWith('/')) return
  notInstalledRedirected = true
  const target = `${page}?app=${encodeURIComponent(slug)}&return=${encodeURIComponent(location.href)}`
  try {
    ;(window.top ?? window).location.assign(target)
  } catch {
    location.assign(target)
  }
}

async function request(url: string, init: RequestInit, responseType?: 'blob') {
  await ensureFreshToken().catch(() => undefined)
  const send = () =>
    $fetch.raw<unknown>(`/tandem${url}`, {
      method: init.method as 'GET',
      body: init.body as BodyInit | undefined,
      headers: buildHeaders(init.headers),
      signal: init.signal ?? undefined,
      ignoreResponseError: true,
      responseType,
    })
  let response = await send()
  if (response.status === 401) {
    if (await refreshSession().catch(() => false)) response = await send()
    else window.dispatchEvent(new Event('auth-expired'))
  }
  if (response.status === 403) redirectIfNotInstalled(response.headers)
  if (!response.ok) {
    const info: unknown = response._data instanceof Blob ? await response._data.text().then(JSON.parse).catch(() => undefined) : response._data
    throw Object.assign(new Error(response.statusText), { status: response.status, info })
  }
  return response
}

export async function tandem<T>(url: string, init: RequestInit): Promise<T> {
  return (await request(url, init))._data as T
}

export async function file(url: string) {
  const response = await request(url, { method: 'GET' }, 'blob')
  return { name: /filename="?([^";]+)"?/.exec(response.headers.get('content-disposition') ?? '')?.[1] ?? 'export.csv', content: response._data as Blob }
}
