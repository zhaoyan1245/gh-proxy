import { SITE_URL } from '../config'

const encoder = new TextEncoder()

/**
 * 把外部 http(s) 链接转换为站内 GO 跳转地址：https://gh.gpt6666.org/go/<base64url>
 * 站内相对路径、锚点、mailto/tel 等保持原样。
 */
export function toGoUrl(url, base = SITE_URL) {
  if (!url) return ''
  const s = String(url).trim()
  if (!s) return ''
  if (s.startsWith('/') && !s.startsWith('//')) return s
  if (s.startsWith('#') || /^(mailto|tel|javascript|data):/i.test(s)) return s
  let parsed
  try { parsed = new URL(s, base) } catch { return s }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return s
  let baseOrigin = SITE_URL
  try { baseOrigin = new URL(base).origin } catch { /* ignore */ }
  if (parsed.origin === baseOrigin) return parsed.pathname + parsed.search + parsed.hash
  const bytes = encoder.encode(parsed.href)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
  const token = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
  return `${SITE_URL}/go/${token}`
}

export function isGoUrl(url) {
  return /^https?:\/\/[^/]+\/go\/[A-Za-z0-9_-]+/i.test(String(url || ''))
}
