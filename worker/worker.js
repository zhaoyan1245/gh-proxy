/**
 * gh-fast — Cloudflare Worker 边缘加速节点（零依赖）
 *
 * 独立于香港 VPS 主站，作为 CF 边缘转发节点，不承担主站反代：
 *  - GitHub: Release 资产、Raw、Archive、Gist、Clone、头像 / 图片
 *  - Docker Registry: Docker Hub / GHCR / GCR / Quay（V2 协议）
 *  - SourceForge 下载镜像
 *
 * 用法（把上游链接拼在路径后）：
 *   https://<worker>/https://github.com/owner/repo/archive/refs/heads/main.zip
 *   https://<worker>/raw.githubusercontent.com/owner/repo/main/README.md
 *   docker pull <worker-host>/owner/image        # Registry 走 /v2 前缀代理
 *
 * 隐私：仅做透明转发与边缘缓存；不记录 IP / UA / 仓库名。
 */

// ---------- 上游白名单 ----------
const ALLOW_HOSTS = new Set([
  'github.com', 'api.github.com', 'codeload.github.com',
  'raw.githubusercontent.com', 'raw.github.com',
  'gist.githubusercontent.com', 'gist.github.com',
  'objects.githubusercontent.com', 'release-assets.githubusercontent.com',
  'github-releases.githubusercontent.com', 'github-registry-files.githubusercontent.com',
  'avatars.githubusercontent.com', 'github.githubassets.com', 'opengraph.githubassets.com',
  'user-images.githubusercontent.com', 'private-user-images.githubusercontent.com',
  'media.githubusercontent.com', 'desktop.githubusercontent.com',
  'nightly.link', 'gh.io',
  // SourceForge 主站与下载镜像（*.dl.sourceforge.net 走后缀通配）
  'sourceforge.net', 'downloads.sourceforge.net',
]);

function hostAllowed(host) {
  host = String(host || '').toLowerCase()
  if (ALLOW_HOSTS.has(host)) return true
  if (host.endsWith('.dl.sourceforge.net')) return true
  return false
}

function statCategoryForHost(hostname) {
  const h = String(hostname || '').toLowerCase()
  if (h.includes('sourceforge.net')) return 'sourceforge'
  return 'github'
}

// ---------- Registry V2 上游 ----------
const REGISTRIES = {
  docker: { upstream: 'https://registry-1.docker.io', realm: 'https://auth.docker.io/token', service: 'registry.docker.io' },
  ghcr:   { upstream: 'https://ghcr.io',               realm: 'https://ghcr.io/token',   service: 'ghcr.io' },
  gcr:    { upstream: 'https://gcr.io',               realm: 'https://gcr.io/v2/token', service: 'gcr.io' },
  quay:   { upstream: 'https://quay.io',               realm: 'https://quay.io/v2/auth', service: 'quay.io' },
}

const REG_KEEP_RES = new Set([
  'content-type', 'content-length', 'docker-content-digest', 'etag', 'accept-ranges',
  'docker-distribution-api-version', 'cache-control', 'last-modified', 'location',
  'content-range', 'www-authenticate', 'oci-entrypoint',
])

// ---------- 头清洗 ----------
const DROP_REQ = new Set([
  'host', 'connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization',
  'te', 'trailer', 'transfer-encoding', 'upgrade', 'accept-encoding',
  'cf-connecting-ip', 'cf-ipcountry', 'cf-ray', 'cf-visitor',
  'x-forwarded-for', 'x-forwarded-proto', 'x-real-ip',
])

const DROP_RES = new Set([
  'set-cookie', 'set-cookie2', 'connection', 'keep-alive', 'transfer-encoding',
  'content-encoding', 'content-length',
  'content-security-policy', 'content-security-policy-report-only',
  'x-frame-options', 'strict-transport-security', 'alt-svc', 'report-to', 'nel',
  'cf-cache-status', 'cf-apo-via',
])

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET,HEAD,POST,OPTIONS',
  'access-control-allow-headers': '*',
  'access-control-expose-headers': '*',
  'access-control-max-age': '86400',
}

const CACHE_TTL = 300                       // 边缘缓存秒数
const MAX_CACHE_BYTES = 50 * 1024 * 1024    // 超过 50MB 不写缓存
const TOKEN_TTL = 5 * 60 * 1000             // 匿名令牌缓存（毫秒）

// ---------- KV 共享流量统计（跨 isolate 聚合，最终一致，不落磁盘） ----------
const STAT_KV_KEY = 'stat:v1'
const STAT_BUCKETS = 60

function emptyStat() {
  return {
    startedAt: Date.now(),
    total: 0, ok: 0, error: 0, bytes: 0,
    byCategory: { github: 0, registry: 0, speed: 0, sourceforge: 0 },
    byStatus: { '2xx': 0, '3xx': 0, '4xx': 0, '5xx': 0 },
    minute: {}
  }
}

async function loadStat(env) {
  const fallback = emptyStat()
  try {
    const raw = await env.STATS_KV.get(STAT_KV_KEY)
    if (!raw) return fallback
    const j = JSON.parse(raw)
    return { ...fallback, ...j, minute: j.minute && typeof j.minute === 'object' ? j.minute : {} }
  } catch {
    return fallback
  }
}

function mutateRequest(s, category, status) {
  const cat = s.byCategory[category] != null ? category : 'github'
  const code = Number(status) || 0
  s.total++
  s.byCategory[cat]++
  if (code < 400) s.ok++; else s.error++
  const bucket = `${Math.floor(code / 100)}xx`
  if (s.byStatus[bucket] != null) s.byStatus[bucket]++
  const key = String(Math.floor(Date.now() / 60000))
  s.minute[key] = (s.minute[key] || 0) + 1
  const cutoff = Number(key) - STAT_BUCKETS
  for (const k of Object.keys(s.minute)) if (Number(k) < cutoff) delete s.minute[k]
}

async function bumpRequest(env, category, status) {
  try {
    const s = await loadStat(env)
    mutateRequest(s, category, status)
    await env.STATS_KV.put(STAT_KV_KEY, JSON.stringify(s))
  } catch { /* 统计失败不影响代理 */ }
}

async function addBytes(env, bytes) {
  if (!bytes || bytes <= 0) return
  try {
    const s = await loadStat(env)
    s.bytes += bytes
    await env.STATS_KV.put(STAT_KV_KEY, JSON.stringify(s))
  } catch { /* ignore */ }
}

async function statsSnapshot(env) {
  const s = await loadStat(env)
  const now = Date.now()
  const cur = Math.floor(now / 60000)
  const series = []
  for (let i = STAT_BUCKETS - 1; i >= 0; i--) {
    const k = cur - i
    series.push({ t: k * 60000, count: s.minute[k] || 0 })
  }
  const startedAt = s.startedAt || now
  return {
    generatedAt: now,
    startedAt,
    uptime: now - startedAt,
    total: s.total, ok: s.ok, error: s.error,
    bytes: s.bytes,
    byCategory: { ...s.byCategory },
    byStatus: { ...s.byStatus },
    series
  }
}

// 包裹上游流，累计转发字节，结束时经 waitUntil 回写 KV（不重复计请求数）
function countedStream(body, env, ctx) {
  let n = 0
  const reader = body.getReader()
  return new ReadableStream({
    async pull(controller) {
      const { done, value } = await reader.read()
      if (done) {
        ctx.waitUntil(addBytes(env, n))
        controller.close()
        return
      }
      n += value.byteLength
      controller.enqueue(value)
    },
    cancel() { reader.cancel() }
  })
}

// 匿名令牌（模块级 Map，isolate 内短期有效，不落盘）
const tokenCache = new Map()

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...CORS },
  })
}

// ---------- 节点测速：边缘直接生成零字节流，不回源 ----------
const SPEED_DEFAULT_BYTES = 5 * 1024 * 1024
const SPEED_MAX_BYTES = 25 * 1024 * 1024
const SPEED_CHUNK = 64 * 1024

function speedBytes(url) {
  let bytes = Number(url.searchParams.get('bytes') || SPEED_DEFAULT_BYTES)
  if (!Number.isFinite(bytes) || bytes <= 0) bytes = SPEED_DEFAULT_BYTES
  return Math.min(Math.floor(bytes), SPEED_MAX_BYTES)
}

function speedResponse(url, head = false) {
  const bytes = speedBytes(url)
  const headers = {
    ...CORS,
    'content-type': 'application/octet-stream',
    'content-length': String(bytes),
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  }
  if (head) return new Response(null, { headers })

  const chunk = new Uint8Array(SPEED_CHUNK)
  let sent = 0
  const body = new ReadableStream({
    pull(controller) {
      const n = Math.min(SPEED_CHUNK, bytes - sent)
      if (n > 0) controller.enqueue(n === SPEED_CHUNK ? chunk : chunk.subarray(0, n))
      sent += n
      if (sent >= bytes) controller.close()
    },
  })
  return new Response(body, { headers })
}

// ---------- 边缘防护：防盗链 + 单 isolate 令牌桶（纯内存；拦截不写 KV） ----------
// 说明：CF Worker 各 isolate 内存不共享，这里主要抑制单边缘实例内的突发与明确盗链；
// 分布式/平台级限流建议另配 Cloudflare Rate Limiting 规则。被拦截请求不做 KV 写，避免被刷时放大写入量。
const EDGE_EMBED_DEST = new Set([
  'image', 'media', 'audio', 'video', 'script', 'style', 'font',
  'object', 'embed', 'iframe', 'track',
])
const edgeBuckets = new Map()

function edgeClientIp(request) {
  return request.headers.get('cf-connecting-ip')
    || String(request.headers.get('x-forwarded-for') || '').split(',').pop().trim()
    || 'anon'
}

function edgeRateLimit(request, env, cls) {
  const envKey = 'RATE_' + cls.toUpperCase() + '_PER_MIN'
  const fallback = cls === 'registry' ? 240 : cls === 'download' ? 300 : cls === 'api' ? 120 : cls === 'speed' ? 20 : 600
  const perMin = Number((env && env[envKey]) || fallback)
  if (!perMin || perMin <= 0) return 0
  const cap = Math.max(1, Math.round(perMin * 1.5))
  const ratePerMs = perMin / 60000
  const key = edgeClientIp(request) + '|' + cls
  const now = Date.now()
  let b = edgeBuckets.get(key)
  if (!b) {
    b = { tokens: cap, last: now }
    edgeBuckets.set(key, b)
  } else {
    b.tokens = Math.min(cap, b.tokens + (now - b.last) * ratePerMs)
    b.last = now
  }
  if (edgeBuckets.size > 8000) edgeBuckets.delete(edgeBuckets.keys().next().value)
  if (b.tokens >= 1) { b.tokens -= 1; return 0 }
  return Math.max(1, Math.ceil((1 - b.tokens) / ratePerMs / 1000))
}

function edgeHotlinkBlocked(request, selfHost, allowList) {
  const ref = request.headers.get('referer')
  if (!ref) return false
  let refHost = ''
  try { refHost = new URL(ref).hostname.toLowerCase() } catch { return false }
  if (!refHost || refHost === selfHost) return false
  for (const d of allowList) {
    if (d.startsWith('.') ? (refHost.endsWith(d) || refHost === d.slice(1)) : refHost === d) return false
  }
  return EDGE_EMBED_DEST.has(String(request.headers.get('sec-fetch-dest') || '').toLowerCase())
}

function edgeReject(kind, retryAfter) {
  if (kind === 'hotlink') {
    return new Response('403 hotlink forbidden', {
      status: 403,
      headers: { 'content-type': 'text/plain; charset=utf-8', ...CORS, 'cache-control': 'no-store' },
    })
  }
  return new Response(JSON.stringify({ error: 'rate_limited', retry_after: retryAfter }), {
    status: 429,
    headers: {
      'content-type': 'application/json; charset=utf-8', ...CORS,
      'retry-after': String(retryAfter), 'cache-control': 'no-store',
    },
  })
}

// ---------- 域名 / 路径规范化 ----------
function normalizeTarget(u) {
  const h = u.hostname.toLowerCase()
  const path = decodeURIComponent(u.pathname)
  if (h === 'raw.github.com') {
    u.hostname = 'raw.githubusercontent.com'
    return u
  }
  if (h === 'gist.github.com') {
    const m = path.match(/^\/([\w.-]+)\/([\w]+)\/raw(\/.*)?$/)
    if (m) {
      u.hostname = 'gist.githubusercontent.com'
      u.pathname = `/${m[1]}/${m[2]}/raw${m[3] || ''}`
    }
    return u
  }
  if (h === 'github.com') {
    const m = path.match(/^\/([\w.-]+)\/([\w.-]+)\/blob\/([^/]+)\/(.+)$/)
    if (m) {
      u.hostname = 'raw.githubusercontent.com'
      u.pathname = `/${m[1]}/${m[2]}/${m[3]}/${m[4]}`
    }
  }
  return u
}

/** 从请求路径解析上游 URL；不合法 / 不在白名单返回 null */
function parseTarget(reqUrl) {
  let p = reqUrl.pathname.replace(/^\/+/, '')
  if (!p) return null
  if (!/^https?:\/\//i.test(p)) p = 'https://' + p
  let u
  try {
    u = new URL(p)
  } catch {
    return null
  }
  if (!hostAllowed(u.hostname)) return null
  if (!/^https?:$/.test(u.protocol)) return null
  u.search = reqUrl.search // 保留 ?raw=1 之类查询串
  return normalizeTarget(u)
}

// ---------- 头构造 ----------
function buildReqHeaders(request, target, env) {
  const headers = new Headers()
  for (const [k, v] of request.headers) {
    if (!DROP_REQ.has(k.toLowerCase())) headers.set(k, v)
  }
  if (!headers.has('user-agent')) headers.set('user-agent', 'gh-fast-edge/1.0')
  // 可选：给 api.github.com 兜个 token，避免匿名 60 次/小时限制
  if (env.GH_TOKEN && target.hostname === 'api.github.com' && !headers.has('authorization')) {
    headers.set('authorization', 'token ' + env.GH_TOKEN)
  }
  return headers
}

function cleanResHeaders(upstream) {
  const out = new Headers()
  for (const [k, v] of upstream.headers) {
    if (!DROP_RES.has(k.toLowerCase())) out.set(k, v)
  }
  for (const [k, v] of Object.entries(CORS)) out.set(k, v)
  return out
}

// ---------- 通用 GitHub / SourceForge 转发 ----------
async function handleProxy(request, target, env, ctx) {
  const method = request.method
  if (method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })

  const reqHeaders = buildReqHeaders(request, target, env)
  const hasRange = reqHeaders.has('range')
  const hasAuth = reqHeaders.has('authorization')
  const cacheable = method === 'GET' && !hasRange && !hasAuth

  const cache = caches.default
  const cacheKey = new Request(target.toString(), { method: 'GET' })
  const category = statCategoryForHost(target.hostname)

  if (cacheable) {
    const hit = await cache.match(cacheKey)
    if (hit) {
      await bumpRequest(env, category, 200)
      const r = new Response(countedStream(hit.body, env, ctx), hit)
      r.headers.set('x-proxy-cache', 'HIT')
      for (const [k, v] of Object.entries(CORS)) r.headers.set(k, v)
      return r
    }
  }

  let upstream
  try {
    upstream = await fetch(target.toString(), {
      method,
      headers: reqHeaders,
      body: method === 'GET' || method === 'HEAD' ? undefined : request.body,
      redirect: 'follow', // Release 资产 302 到 objects.githubusercontent.com，边缘跟随
    })
  } catch (e) {
    return json({ error: 'upstream_fetch_failed', detail: String((e && e.message) || e) }, 502)
  }

  const resHeaders = cleanResHeaders(upstream)
  resHeaders.set('x-proxy-by', 'gh-fast')
  resHeaders.set('x-proxy-cache', 'MISS')

  // 异步写缓存：只缓存完整 200 且体积可控的 GET
  if (cacheable && upstream.status === 200) {
    const len = Number(resHeaders.get('content-length') || 0)
    if (!len || len <= MAX_CACHE_BYTES) {
      const storeHeaders = new Headers(resHeaders)
      storeHeaders.set('cache-control', `public, max-age=${CACHE_TTL}`)
      const copy = upstream.clone()
      ctx.waitUntil(
        cache.put(cacheKey, new Response(copy.body, { status: 200, headers: storeHeaders })).catch(() => {})
      )
    }
  }

  await bumpRequest(env, category, upstream.status)
  return new Response(countedStream(upstream.body, env, ctx), {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: resHeaders,
  })
}

// ---------- Registry V2 ----------
function parseRegistryPath(pathname) {
  const m = pathname.match(/^\/v2(?:\/(.*))?$/)
  if (!m) return null
  const rest = m[1] || ''
  if (!rest) return { kind: 'ping', reg: 'docker', repo: null, ref: '' }
  const parts = rest.split('/')
  let reg = parts[0]
  if (REGISTRIES[reg]) parts.shift()
  else reg = 'docker'
  const actIdx = parts.findIndex((p) => p === 'manifests' || p === 'blobs' || p === 'tags')
  if (actIdx === -1) return { kind: 'unknown', reg, repo: null, ref: rest }
  let repo = parts.slice(0, actIdx).join('/')
  const action = parts[actIdx]
  const ref = parts.slice(actIdx + 1).join('/')
  if (!repo) return { kind: 'unknown', reg, repo: null, ref: rest }
  // Docker Hub 官方镜像无命名空间，registry API 需 library/ 前缀
  if (reg === 'docker' && !repo.includes('/')) repo = 'library/' + repo
  return { kind: action, reg, repo, ref }
}

async function fetchRegistryToken(reg, repo) {
  const cfg = REGISTRIES[reg] || REGISTRIES.docker
  const scope = `repository:${repo}:pull`
  const cacheKey = `${reg}:${scope}`
  const hit = tokenCache.get(cacheKey)
  if (hit && hit.exp > Date.now()) return hit.token

  const u = new URL(cfg.realm)
  u.searchParams.set('scope', scope)
  u.searchParams.set('service', cfg.service)
  const r = await fetch(u, { headers: { 'User-Agent': 'gh-fast-edge/1.0' } })
  if (!r.ok) throw new Error('token_' + r.status)
  const j = await r.json()
  const token = j.token || j.access_token
  tokenCache.set(cacheKey, { token, exp: Date.now() + TOKEN_TTL })
  return token
}

function pickRegistryHeaders(upstream) {
  const out = {}
  for (const [k, v] of upstream.headers) {
    if (REG_KEEP_RES.has(k.toLowerCase())) out[k] = v
  }
  return out
}

async function handleRegistry(request, url, env, ctx) {
  const p = parseRegistryPath(url.pathname)
  if (!p || p.kind === 'unknown') {
    await bumpRequest(env, 'registry', 404)
    return json({ errors: [{ code: 'NOT_FOUND', message: 'unknown registry route' }] }, 404)
  }

  const cfg = REGISTRIES[p.reg] || REGISTRIES.docker
  const upstreamPath = p.kind === 'ping' ? '/v2/' : `/v2/${p.repo}/${p.kind}/${p.ref}`
  const target = new URL(cfg.upstream + upstreamPath)
  target.search = url.search

  const headers = new Headers()
  for (const [k, v] of request.headers) {
    if (DROP_REQ.has(k.toLowerCase())) continue
    headers.set(k, v)
  }
  // 二进制层必须原样透传：禁止上游压缩，避免解压破坏层字节
  headers.set('accept-encoding', 'identity')
  if (!headers.has('user-agent')) headers.set('user-agent', 'gh-fast-edge/1.0')

  const clientAuth = headers.get('authorization') || ''
  const useAnon = !!p.repo && !clientAuth
  let token = null
  if (useAnon) {
    try { token = await fetchRegistryToken(p.reg, p.repo) } catch { token = null }
  }
  if (token) headers.set('authorization', 'Bearer ' + token)

  const cacheable = request.method === 'GET' && !!p.repo && (p.kind === 'manifests' || p.kind === 'tags')
  // Cache API 键必须是完整 URL；区分信息放进查询串，避免不同镜像/引用/Accept 互相串缓存
  const ckUrl = new URL(target.toString())
  ckUrl.searchParams.set('r', `${p.reg}:${p.kind}:${p.repo}:${p.ref}:${headers.get('accept') || ''}`)
  const cacheKey = new Request(ckUrl.toString(), { method: 'GET' })

  if (cacheable) {
    const hit = await caches.default.match(cacheKey)
    if (hit) { await bumpRequest(env, 'registry', 200); return new Response(countedStream(hit.body, env, ctx), hit) }
  }

  let upstream
  try {
    upstream = await fetch(target, { method: request.method, headers, redirect: 'follow' })
  } catch (e) {
    await bumpRequest(env, 'registry', 502)
    return json({ error: 'registry_upstream_failed', detail: String((e && e.message) || e) }, 502)
  }

  // 401 兜底：匿名令牌失效 / scope 不足时，清缓存重新取令牌重试一次
  if (upstream.status === 401 && useAnon) {
    tokenCache.delete(`${p.reg}:repository:${p.repo}:pull`)
    try {
      const t2 = await fetchRegistryToken(p.reg, p.repo)
      if (t2) {
        headers.set('authorization', 'Bearer ' + t2)
        upstream = await fetch(target, { method: request.method, headers, redirect: 'follow' })
      }
    } catch { /* 保留原 401 响应 */ }
  }

  const outHeaders = pickRegistryHeaders(upstream)
  Object.assign(outHeaders, CORS, { 'x-proxy-by': 'gh-fast' })

  // manifest / tag：JSON 体积小，读入内存后写边缘缓存；blob 层流式不落地
  if (cacheable && upstream.ok) {
    const body = await upstream.arrayBuffer()
    await bumpRequest(env, 'registry', upstream.status)
    await addBytes(env, body.byteLength)
    const storeHeaders = { ...outHeaders, 'cache-control': `public, max-age=${CACHE_TTL}` }
    ctx.waitUntil(
      caches.default.put(cacheKey, new Response(body, { status: 200, headers: storeHeaders })).catch(() => {})
    )
    return new Response(body, { status: upstream.status, headers: outHeaders })
  }

  await bumpRequest(env, 'registry', upstream.status)
  return new Response(countedStream(upstream.body, env, ctx), {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: outHeaders,
  })
}

// ---------- 入口 ----------
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)

    if (url.pathname === '/health') return new Response('ok', { headers: CORS })
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })

    const isRegistry = url.pathname === '/v2' || url.pathname.startsWith('/v2/')
    const isStats = url.pathname === '/stats'
    const isSpeed = url.pathname === '/speedtest'
    const target = (!isRegistry && !isStats && !isSpeed) ? parseTarget(url) : null
    const cls = isRegistry ? 'registry' : isStats ? 'api' : isSpeed ? 'speed' : target ? 'download' : 'static'

    // 边缘速率兜底（可经 SECURITY_ENABLED=0 关闭）
    if (!env || env.SECURITY_ENABLED !== '0') {
      const retry = edgeRateLimit(request, env, cls)
      if (retry) return edgeReject('rate', retry)
    }

    if (isStats) return json(await statsSnapshot(env), 200)

    // 节点测速：不回源、不缓存，仅计数请求
    if (isSpeed) {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return json({ error: 'method_not_allowed' }, 405)
      }
      ctx.waitUntil(bumpRequest(env, 'speed', 200))
      return speedResponse(url, request.method === 'HEAD')
    }

    // Registry V2 代理
    if (isRegistry) {
      return handleRegistry(request, url, env, ctx)
    }

    // 防盗链：仅拦截外站明确的嵌入子资源；空 Referer / 导航 / 命令行放行
    if (target && (!env || env.HOTLINK_ENABLED !== '0')) {
      const allowList = String((env && env.HOTLINK_ALLOW) || '')
        .split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
      if (edgeHotlinkBlocked(request, url.hostname.toLowerCase(), allowList)) {
        return edgeReject('hotlink')
      }
    }

    if (target) return handleProxy(request, target, env, ctx)

    // 看起来想代理但域名不在白名单
    const raw = decodeURIComponent(url.pathname).replace(/^\/+/, '')
    if (/^https?:\/\//i.test(raw)) {
      return json({ error: 'host_not_allowed', hint: '仅允许 GitHub / Registry / SourceForge 相关域名' }, 403)
    }

    // 根路径：节点说明
    return json({
      name: 'gh-fast',
      kind: 'cloudflare-worker-edge-node',
      upstreams: ['github', 'docker-hub', 'ghcr', 'gcr', 'quay', 'sourceforge'],
      usage: '拼上游链接到路径后，如 /https://github.com/owner/repo/archive/refs/heads/main.zip',
    })
  },
}
