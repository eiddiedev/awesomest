import { gameMentions } from './accounts.ts'
import type { writerRequest } from './replies'
import type { Copy } from './types'

type Request = ReturnType<typeof writerRequest>

function validText(value: unknown, limit: number): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= limit
}

// The server can supply prose only. Identities, threads, stats and rewards stay in the simulation.
export function parseCopy(value: unknown, lang: 'zh' | 'en'): Copy | null {
  if (!value || typeof value !== 'object' || !('body' in value) || !validText(value.body, 280))
    return null
  const body = gameMentions(value.body.trim())
  if (body.length > 280) return null
  const han = /\p{Script=Han}/u
  if (lang === 'zh') return han.test(body) ? { body } : null
  if (
    han.test(body) ||
    !/[a-z]/i.test(body) ||
    !('zh' in value) ||
    !validText(value.zh, 420) ||
    !han.test(value.zh)
  )
    return null
  const zh = gameMentions(value.zh.trim())
  return zh.length <= 420 ? { body, zh } : null
}

// Optional same-origin adapter. No network requests in the offline build.
export async function writeCopy(
  request: Request,
  signal: AbortSignal,
  endpoint: string | undefined = import.meta.env.VITE_SOCIAL_ENDPOINT,
): Promise<Copy | null> {
  if (!endpoint?.startsWith('/') || endpoint.startsWith('//') || endpoint.includes('\\'))
    return null
  try {
    const result = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      mode: 'same-origin',
      redirect: 'error',
      body: JSON.stringify(request),
      signal: AbortSignal.any([signal, AbortSignal.timeout(22_000)]),
    })
    if (!result.ok || result.status === 204) return null
    return parseCopy(await result.json(), request.persona.lang)
  } catch {
    return null
  }
}
