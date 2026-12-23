/**
 * 外链 GO 跳转：/go/<base64url(目标 URL)>
 * 只接受 http(s) 绝对地址，拒绝带用户名密码的 URL，避免 javascript:/data: 等危险协议。
 * 无状态编码，不需要落盘映射，容器重启或备份恢复后已有链接依然有效。
 */
const MAX_URL_LENGTH = 2048
const TOKEN_RE = /^[A-Za-z0-9_-]{1,2048}$/

export function encodeGoToken(target) {
  const parsed = normalizeTarget(target)
  if (!parsed) return ''
  return Buffer.from(parsed, 'utf8').toString('base64url')
}

export function normalizeTarget(target) {
  const raw = String(target || '').trim()
  if (!raw || raw.length > MAX_URL_LENGTH) return null
  let parsed
  try { parsed = new URL(raw) } catch { return null }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null
  if (parsed.username || parsed.password) return null
  if (parsed.href.length > MAX_URL_LENGTH) return null
  return parsed.href
}

export function decodeGoToken(token) {
  const s = String(token || '')
  if (!TOKEN_RE.test(s)) return null
  try {
    const raw = Buffer.from(s, 'base64url').toString('utf8')
    if (!raw || raw.includes('\uFFFD')) return null
    return normalizeTarget(raw)
  } catch { return null }
}

function errorPage(res, status, message) {
  const body = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>跳转链接无效</title><style>html,body{height:100%;margin:0}body{display:flex;align-items:center;justify-content:center;background:#f4f7fb;color:#1f2937;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif}.box{max-width:420px;margin:20px;padding:28px 30px;border-radius:18px;background:#fff;border:1px solid #e5eaf2;text-align:center;box-shadow:0 12px 30px rgba(15,23,42,.06)}h1{margin:0 0 8px;font-size:19px}p{margin:0 0 18px;color:#64748b;font-size:13.5px;line-height:1.7}a{display:inline-block;padding:8px 18px;border-radius:999px;background:#2f80ed;color:#fff;text-decoration:none;font-size:13.5px}</style></head><body><div class="box"><h1>${message}</h1><p>该跳转链接无效或目标地址不被允许，请返回站点重新点击。</p><a href="/">返回首页</a></div></body></html>`
  res.writeHead(status, {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store',
    'x-robots-tag': 'noindex, nofollow, noarchive',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
  })
  res.end(body)
}

export function handleGo(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { allow: 'GET, HEAD', 'cache-control': 'no-store', 'content-type': 'text/plain; charset=utf-8' })
    return res.end('Method Not Allowed')
  }
  const m = /^\/go\/([A-Za-z0-9_-]{1,2048})\/?$/.exec(url.pathname)
  if (!m) return errorPage(res, 400, '跳转链接格式不正确')
  const target = decodeGoToken(m[1])
  if (!target) return errorPage(res, 400, '跳转链接无效')
  res.writeHead(302, {
    location: target,
    'cache-control': 'no-store, max-age=0',
    'referrer-policy': 'no-referrer',
    'x-robots-tag': 'noindex, nofollow, noarchive',
    'x-content-type-options': 'nosniff',
    'content-security-policy': "default-src 'none'",
  })
  if (req.method === 'HEAD') return res.end()
  res.end()
}
