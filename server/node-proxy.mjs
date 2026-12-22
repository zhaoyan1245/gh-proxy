/**
 * gh-proxy-site — VPS 版流式反代（Node 18+/22，零依赖）
 *
 * 启动： PORT=8080 node server/node-proxy.mjs
 * 静态站点目录： SITE_DIR（默认 ../dist，即 Vue SPA 构建产物）
 *
 * 建议：外面套一层 1Panel/OpenResty 反代，禁用代理缓冲。
 */
import http from 'node:http'
import { Readable } from 'node:stream'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const PORT = Number(process.env.PORT || 8080)
const SITE_DIR = process.env.SITE_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist')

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
])

function hostAllowed(host) {
  host = String(host || '').toLowerCase()
  if (ALLOW_HOSTS.has(host)) return true
  if (host.endsWith('.dl.sourceforge.net')) return true
  return false
}

// 历史域名 / 网页链接规范化：省去一次 301 跳转，并把 /blob/ 浏览链接转为 raw 下载路径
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

const DROP_REQ = new Set([
  'host', 'connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization',
  'te', 'trailer', 'transfer-encoding', 'upgrade', 'accept-encoding',
  'x-forwarded-for', 'x-forwarded-proto', 'x-real-ip',
])

const DROP_RES = new Set([
  'set-cookie', 'connection', 'keep-alive', 'transfer-encoding',
  // fetch/undici 已自动解压上游响应体，body 为明文；保留这两个头会让浏览器按 gzip 解明文（解码失败），
  // 且压缩态 content-length 与解压后长度不符，需一并丢弃，由 Node 管道分块传输。
  'content-encoding', 'content-length',
  'content-security-policy', 'strict-transport-security', 'x-frame-options',
  'alt-svc', 'report-to', 'nel',
])

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET,HEAD,POST,OPTIONS',
  'access-control-allow-headers': '*',
  'access-control-expose-headers': '*',
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]))

function detectLang(req, reqUrl) {
  const q = reqUrl.searchParams.get('lang')
  if (q === 'en' || q === 'zh') return q
  const accept = String(req.headers['accept-language'] || '')
  return /^en\b/i.test(accept) ? 'en' : 'zh'
}

function noticePage(target, lang, upstreamStatus) {
  const original = target.href
  const host = esc(target.hostname)
  const statusNote = lang === 'zh'
    ? upstreamStatus && upstreamStatus !== 200 ? `（GitHub 返回状态 ${upstreamStatus}）` : ''
    : upstreamStatus && upstreamStatus !== 200 ? ` (GitHub status ${upstreamStatus})` : ''

  const supportedZh = [
    ['Release 资产', '…/releases/download/版本/文件'],
    ['Raw 文件', 'raw.githubusercontent.com/…'],
    ['源码压缩包', '…/archive/refs/…zip'],
    ['Gist 原始文件', 'gist.githubusercontent.com/…'],
    ['Git Clone / 子模块', 'git clone …'],
  ]
  const supportedEn = [
    ['Release assets', '…/releases/download/version/file'],
    ['Raw files', 'raw.githubusercontent.com/…'],
    ['Source archives', '…/archive/refs/…zip'],
    ['Gist raw files', 'gist.githubusercontent.com/…'],
    ['Git clone / submodules', 'git clone …'],
  ]
  const list = (lang === 'zh' ? supportedZh : supportedEn)
    .map(([a, b]) => `<li><strong>${esc(a)}</strong><code>${esc(b)}</code></li>`)
    .join('')

  const copy = lang === 'zh' ? {
    title: '网页无法通过本站加速',
    h1: '这是 GitHub 网页，本站不代理',
    body: `你打开的是 GitHub 的发布说明或仓库页面（HTML 网页）。本站只加速<strong>可下载的文件</strong>，不代理网页浏览，因此这里不会显示完整页面${statusNote}。`,
    support: '本服务支持以下类型的下载：',
    open: '前往 GitHub 查看原始页面：',
    back: '返回首页生成下载加速链接',
  } : {
    title: 'This page is not accelerated',
    h1: 'This is a GitHub web page, not a download',
    body: `You opened a GitHub release or repository page (HTML). This service only proxies <strong>downloadable files</strong>, not web pages, so the full page cannot render here${statusNote}.`,
    support: 'Supported download types:',
    open: 'Open the original page on GitHub:',
    back: 'Back to home to build a download link',
  }

  return `<!doctype html>
<html lang="${lang === 'zh' ? 'zh-CN' : 'en'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(copy.title)}</title>
<style>
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
    background: #f5f6f8; color: #1f2328; padding: 24px; }
  @media (prefers-color-scheme: dark) { body { background: #0d1117; color: #e6edf3; } }
  .card { max-width: 620px; width: 100%; background: #fff; border: 1px solid #e6e8eb; border-radius: 16px; padding: 32px; box-shadow: 0 8px 24px rgba(0,0,0,.08); }
  @media (prefers-color-scheme: dark) { .card { background: #161b22; border-color: #30363d; } }
  .tag { display: inline-block; font-size: 12px; letter-spacing: .04em; text-transform: uppercase; color: #57606a; margin-bottom: 12px; }
  @media (prefers-color-scheme: dark) { .tag { color: #8b949e; } }
  h1 { font-size: 22px; margin: 0 0 12px; }
  p { line-height: 1.7; margin: 0 0 16px; }
  ul { padding-left: 20px; line-height: 1.9; margin: 0 0 20px; }
  code { background: rgba(128,128,128,.12); padding: 1px 6px; border-radius: 6px; font-size: 13px; }
  a { color: #0969da; text-decoration: none; }
  @media (prefers-color-scheme: dark) { a { color: #58a6ff; } }
  a:hover { text-decoration: underline; }
  .actions { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin-top: 8px; }
  .btn { display: inline-block; padding: 10px 16px; border-radius: 10px; background: #0969da; color: #fff !important; }
  @media (prefers-color-scheme: dark) { .btn { background: #1f6feb; } }
  .btn:hover { filter: brightness(1.08); text-decoration: none; }
  .muted { color: #57606a; font-size: 13px; word-break: break-all; }
  @media (prefers-color-scheme: dark) { .muted { color: #8b949e; } }
</style>
</head>
<body>
  <div class="card">
    <div class="tag">${host}</div>
    <h1>${esc(copy.h1)}</h1>
    <p>${copy.body}</p>
    <p>${esc(copy.support)}</p>
    <ul>${list}</ul>
    <p>${esc(copy.open)}<br><span class="muted">${esc(original)}</span></p>
    <div class="actions">
      <a class="btn" href="${esc(original)}" rel="nofollow noopener">GitHub ↗</a>
      <a href="/">${esc(copy.back)}</a>
    </div>
  </div>
</body>
</html>`
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
}

function parseTarget(reqUrl) {
  const u = new URL(reqUrl, 'http://placeholder')
  let p = u.pathname.replace(/^\/+/, '')
  if (!p) return null
  if (!/^https?:\/\//i.test(p)) p = 'https://' + p
  let t
  try { t = new URL(p) } catch { return null }
  if (!hostAllowed(t.hostname)) return null
  normalizeTarget(t)
  if (!hostAllowed(t.hostname)) return null
  t.search = u.search
  return t
}

// ---------- GitHub API 聚合（供前端仓库解析组件使用） ----------
const SLUG_RE = /^[\w.-]+\/[\w.-]+$/
const apiCache = new Map()
const CACHE_TTL = { releases: 10 * 60e3, branches: 30 * 60e3, readme: 30 * 60e3 }

// ---------- Registry Mirror（manifest/token 内存缓存，blob 层不落盘） ----------
// 路径前缀：/v2/<reg>/<repo>/... ；reg 缺省为 docker（兼容旧 Docker Hub 路径）
const REGISTRIES = {
  docker: { upstream: 'https://registry-1.docker.io', realm: 'https://auth.docker.io/token', service: 'registry.docker.io' },
  ghcr:   { upstream: 'https://ghcr.io',             realm: 'https://ghcr.io/token',   service: 'ghcr.io' },
  gcr:    { upstream: 'https://gcr.io',               realm: 'https://gcr.io/v2/token', service: 'gcr.io' },
  quay:   { upstream: 'https://quay.io',             realm: 'https://quay.io/v2/auth', service: 'quay.io' },
}
const tokenCache = new Map()          // 匿名令牌（按 registry + scope），短 TTL，不落盘
const manifestCache = new Map()        // manifest/tag 元数据，长一点 TTL，不落盘
const TOKEN_TTL = 5 * 60e3
const MANIFEST_TTL = 5 * 60e3
const REG_CACHE_MAX = 200

// ---------- 内存流量统计（仅聚合计数，不落盘，重启清零；不记录 IP / UA / 仓库名） ----------
const STAT_BUCKETS = 60
const stats = {
  startedAt: Date.now(),
  total: 0, ok: 0, error: 0, bytes: 0,
  byCategory: { github: 0, registry: 0, sourceforge: 0, sheet: 0 },
  byStatus: { '2xx': 0, '3xx': 0, '4xx': 0, '5xx': 0 },
  minute: new Map() // 分钟键 -> 计数，仅保留最近 60 桶
}

function statCategoryFor(hostname) {
  const h = String(hostname || '').toLowerCase()
  if (h.includes('sourceforge.net')) return 'sourceforge'
  return 'github'
}

function recordStat(category, status, bytes = 0) {
  const cat = stats.byCategory[category] != null ? category : 'github'
  const code = Number(status) || 0
  stats.total++
  stats.byCategory[cat]++
  if (code < 400) stats.ok++; else stats.error++
  if (bytes > 0) stats.bytes += bytes
  const bucket = `${Math.floor(code / 100)}xx`
  if (stats.byStatus[bucket] != null) stats.byStatus[bucket]++
  const key = Math.floor(Date.now() / 60000)
  stats.minute.set(key, (stats.minute.get(key) || 0) + 1)
  if (stats.minute.size > STAT_BUCKETS + 5) {
    const cutoff = key - STAT_BUCKETS
    for (const k of stats.minute.keys()) if (Number(k) < cutoff) stats.minute.delete(k)
  }
}

function pipeCounted(res, upstream, outHeaders, category) {
  res.writeHead(upstream.status, outHeaders)
  if (!upstream.body) { recordStat(category, upstream.status, 0); return res.end() }
  const stream = Readable.fromWeb(upstream.body)
  let n = 0
  stream.on('data', c => { n += c.length })
  stream.on('end', () => recordStat(category, upstream.status, n))
  stream.pipe(res)
}

function statsSnapshot() {
  const now = Date.now()
  const cur = Math.floor(now / 60000)
  const series = []
  for (let i = STAT_BUCKETS - 1; i >= 0; i--) {
    const k = cur - i
    series.push({ t: k * 60000, count: stats.minute.get(k) || 0 })
  }
  return {
    generatedAt: now,
    startedAt: stats.startedAt,
    uptime: now - stats.startedAt,
    total: stats.total, ok: stats.ok, error: stats.error,
    bytes: stats.bytes,
    byCategory: { ...stats.byCategory },
    byStatus: { ...stats.byStatus },
    series
  }
}

// Registry 响应头白名单：docker 客户端依赖 digest/content-type/content-length/etag/accept-ranges
const REG_KEEP_RES = new Set([
  'content-type', 'content-length', 'docker-content-digest', 'etag', 'accept-ranges',
  'docker-distribution-api-version', 'cache-control', 'last-modified', 'location',
  'content-range', 'www-authenticate', 'oci-entrypoint',
])

function cacheGet(key) {
  const hit = apiCache.get(key)
  return hit && hit.exp > Date.now() ? hit.value : undefined
}
function cacheSet(key, value, ttl) {
  apiCache.set(key, { exp: Date.now() + ttl, value })
  if (apiCache.size > 200) apiCache.delete(apiCache.keys().next().value)
}

function json(res, status, obj) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8', ...CORS,
    'cache-control': 'no-store', 'x-proxy-by': 'gh-proxy-site',
  })
  res.end(JSON.stringify(obj))
}

async function ghFetch(slug, path, accept = 'application/vnd.github+json') {
  const headers = { Accept: accept, 'User-Agent': 'gh-proxy-site' }
  if (process.env.GH_TOKEN) headers.authorization = 'token ' + process.env.GH_TOKEN
  const r = await fetch(`https://api.github.com/repos/${slug}${path}`, { headers })
  if (r.status === 403 || r.status === 429) { const e = new Error('rate_limited'); e.status = 429; throw e }
  if (r.status === 404) { const e = new Error('not_found'); e.status = 404; throw e }
  if (!r.ok) { const e = new Error('github_' + r.status); e.status = r.status; throw e }
  return r
}

async function repoMeta(slug) {
  const r = await ghFetch(slug, '')
  const m = await r.json()
  return {
    full_name: m.full_name || slug,
    default_branch: m.default_branch || 'main',
    archived: !!m.archived,
    description: m.description || '',
  }
}

async function apiReleases(slug) {
  const cached = cacheGet('releases:' + slug)
  if (cached) return cached
  const [meta, latestRes, listRes] = await Promise.all([
    repoMeta(slug),
    ghFetch(slug, '/releases/latest').catch((e) => (e.status === 404 ? null : Promise.reject(e))),
    ghFetch(slug, '/releases?per_page=10'),
  ])
  const latest = latestRes ? await latestRes.json() : null
  const latestTag = latest && latest.tag_name
  const list = await listRes.json()
  const releases = (Array.isArray(list) ? list : [])
    .filter((x) => !x.draft)
    .map((x) => ({
      tag_name: x.tag_name,
      name: x.name || x.tag_name,
      published_at: x.published_at || '',
      prerelease: !!x.prerelease,
      latest: latestTag ? x.tag_name === latestTag : false,
      body: x.body || '',
      assets: (x.assets || []).map((a) => ({
        name: a.name,
        size: a.size || 0,
        download_count: a.download_count || 0,
        url: a.browser_download_url || '',
      })),
    }))
  const payload = { repo: meta, latest_tag: latestTag, releases }
  cacheSet('releases:' + slug, payload, CACHE_TTL.releases)
  return payload
}

async function apiBranches(slug) {
  const cached = cacheGet('branches:' + slug)
  if (cached) return cached
  const [meta, r] = await Promise.all([repoMeta(slug), ghFetch(slug, '/branches?per_page=100')])
  const list = await r.json()
  const branches = (Array.isArray(list) ? list : []).map((b) => ({
    name: b.name,
    default: b.name === meta.default_branch,
  }))
  const payload = { repo: meta, branches }
  cacheSet('branches:' + slug, payload, CACHE_TTL.branches)
  return payload
}

async function apiReadme(slug) {
  const cached = cacheGet('readme:' + slug)
  if (cached) return cached
  const [meta, r] = await Promise.all([
    repoMeta(slug),
    ghFetch(slug, '/readme', 'application/vnd.github.raw').catch((e) => (e.status === 404 ? null : Promise.reject(e))),
  ])
  let content = ''
  if (r) content = await r.text()
  const payload = { repo: meta, branch: meta.default_branch, readme: content || null }
  cacheSet('readme:' + slug, payload, CACHE_TTL.readme)
  return payload
}

// ---------- SourceForge 项目文件解析（抓 files 目录页，内存缓存兜底） ----------
const SF_CACHE_TTL = 10 * 60e3

function parseSfTarget(raw) {
  let s = String(raw || '').trim()
  if (!s) return null
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s
  let u
  try { u = new URL(s) } catch { return null }
  const h = u.hostname.toLowerCase()
  let slug = '', path = ''
  if (h === 'sourceforge.net') {
    const m = u.pathname.match(/^\/projects\/([^/]+)(?:\/files(\/.*)?)?/)
    if (!m) return null
    slug = m[1]; path = (m[2] || '').replace(/^\/+|\/+$/g, '')
  } else if (h === 'downloads.sourceforge.net' || h.endsWith('.dl.sourceforge.net')) {
    const m = u.pathname.match(/^\/project\/([^/]+)(\/.*)?/)
    if (!m) return null
    slug = m[1]; path = (m[2] || '').replace(/^\/+|\/+$/g, '')
  } else {
    const m = s.replace(/^https?:\/\//i, '').match(/^([^/]+)(\/.*)?/)
    if (!m) return null
    slug = decodeURIComponent(m[1]); path = (m[2] || '').replace(/^\/+|\/+$/g, '')
  }
  if (!/^[\w.-]+$/.test(slug)) return null
  // 下载链接形如 <dir>/<file>.exe/download：去掉尾部 download 与文件名段，定位到所在目录
  let segs = path.split('/').filter(Boolean)
  if (segs.length && segs[segs.length - 1] === 'download') segs.pop()
  if (segs.length && /\.[A-Za-z0-9]{1,6}$/.test(segs[segs.length - 1])) segs.pop()
  path = segs.join('/')
  return { slug, path }
}

function extractSfJson(html) {
  const m = String(html || '').match(/net\.sf\.files\s*=\s*(\{[\s\S]*?\})\s*;/)
  if (!m) return null
  try { return JSON.parse(m[1]) } catch { return null }
}

function parseSfHtml(html) {
  // 表格行：名称 -> { href, dirHref, date, sizeText, downloads, type }
  // 注意：内嵌 JSON 不含大小/日期，这两列以表格行为准；href 目录行为站内相对、文件行为完整下载页。
  const rowMap = new Map()
  const rows = html.match(/<tr\b[\s\S]*?<\/tr>/g) || []
  for (const row of rows) {
    const nameM = row.match(/<span class="name">([\s\S]*?)<\/span>/)
    if (!nameM) continue
    const name = nameM[1].replace(/<[^>]+>/g, '').trim()
    const hrefM = row.match(/href="([^"]+)"/)
    let href = hrefM ? hrefM[1] : ''
    if (href.startsWith('/projects/')) href = 'https://sourceforge.net' + href
    const dateM = row.match(/<abbr title="([^"]+)"/)
    const sizeM = row.match(/headers="files_size_h"[^>]*>([^<]*)</)
    const cntM = row.match(/<span class="count">([\d,]+)<\/span>/)
    const isDir = /folder/.test(row)
    rowMap.set(name, {
      href,
      dirHref: href.replace(/\/download$/, '/'),
      date: dateM ? dateM[1] : '',
      sizeText: (sizeM && sizeM[1] || '').trim(),
      downloads: cntM ? Number(cntM[1].replace(/,/g, '')) : 0,
      type: isDir ? 'dir' : 'file',
    })
  }

  const items = []
  const json = extractSfJson(html)
  if (json && typeof json === 'object') {
    for (const [key, e] of Object.entries(json)) {
      if (!e || typeof e !== 'object') continue
      const name = e.name || key
      const row = rowMap.get(name)
      const type = e.type === 'f' ? 'file' : 'dir'
      const dirHref = e.url ? 'https://sourceforge.net' + e.url : (row ? row.dirHref : '')
      const href = type === 'file'
        ? (e.download_url || (row && row.href) || '')
        : dirHref
      items.push({
        name, type, fullPath: e.full_path || name, href, dirHref,
        size: 0,
        sizeText: (row && row.sizeText) || '',
        date: (row && row.date) || '',
        downloads: Number(e.downloads) || (row ? row.downloads : 0),
        hash: { sha1: e.sha1 || '', md5: e.md5 || '', sha256: e.sha256 || '' },
      })
    }
  } else {
    for (const [name, row] of rowMap) {
      items.push({
        name, type: row.type, fullPath: name, href: row.href, dirHref: row.dirHref,
        size: 0, sizeText: row.sizeText, date: row.date, downloads: row.downloads,
        hash: { sha1: '', md5: '', sha256: '' },
      })
    }
  }
  // 目录在前、文件在后；各自按名称排序
  items.sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'dir' ? -1 : 1))
  return items
}

function isSfBlocked(status, text) {
  return status !== 200 || /Just a moment|challenge-platform|Enable JavaScript and cookies/i.test(String(text || ''))
}

function fmtSfBytes(n) {
  const b = Number(n) || 0
  if (!b) return ''
  if (b < 1024) return b + ' B'
  if (b < 1024 * 1024) return (b / 1024).toFixed(1) + ' KB'
  return (b / 1024 / 1024).toFixed(2) + ' MB'
}

function fmtSfDate(raw) {
  const d = new Date(String(raw || '').trim())
  return isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 16).replace('T', ' ')
}

function pickRssTag(tag, block) {
  const re = new RegExp(`<${tag}[^>]*>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`)
  const m = block.match(re)
  return m ? m[1].trim() : ''
}

// 解析项目发布 RSS：纯 XML，多数出口不被 CF 挑战；仅含最近发布的安装包（无下载量/历史版本/目录层级）
function parseSfRss(xml) {
  const items = []
  const blocks = String(xml || '').match(/<item>[\s\S]*?<\/item>/g) || []
  for (const block of blocks) {
    const title = pickRssTag('title', block)
    const link = pickRssTag('link', block)
    if (!title || !link) continue
    const segs = title.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean)
    const name = segs.pop() || title
    const version = segs.length ? segs[segs.length - 1] : ''
    const sizeM = block.match(/filesize="(\d+)"/)
    const md5M = block.match(/<media:hash algo="md5">([0-9a-fA-F]+)<\/media:hash>/)
    items.push({
      name,
      type: 'file',
      fullPath: title,
      href: link,
      dirHref: '',
      size: sizeM ? Number(sizeM[1]) : 0,
      sizeText: sizeM ? fmtSfBytes(sizeM[1]) : '',
      date: fmtSfDate(pickRssTag('pubDate', block)),
      downloads: 0,
      version,
      hash: { sha1: '', md5: md5M ? md5M[1].toLowerCase() : '', sha256: '' },
    })
  }
  return { items }
}

async function sfFetch(url, accept) {
  const r = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36', Accept: accept }
  })
  return { status: r.status, text: await r.text() }
}

async function handleSf(req, res, url) {
  const raw = url.searchParams.get('url') || [url.searchParams.get('project') || '', url.searchParams.get('path') || ''].filter(Boolean).join('/')
  const target = parseSfTarget(raw)
  if (!target) { recordStat('sourceforge', 400); return json(res, 400, { error: 'invalid_sf_url' }) }
  const { slug, path } = target

  // 根目录优先走 RSS（最新发布安装包列表，纯 XML，多数出口不被挑战）；RSS 不可用再回落 HTML 目录页
  if (!path) {
    const rssKey = `sf:rss:${slug}`
    const cachedRss = cacheGet(rssKey)
    if (cachedRss) { recordStat('sourceforge', 200, JSON.stringify(cachedRss).length); return json(res, 200, cachedRss) }
    let rssItems = null
    try {
      const { status, text } = await sfFetch(`https://sourceforge.net/projects/${slug}/rss`, 'application/rss+xml, text/xml')
      if (!isSfBlocked(status, text)) {
        const parsed = parseSfRss(text)
        if (parsed.items.length) rssItems = parsed.items
      }
    } catch { rssItems = null }
    if (rssItems) {
      const payload = { project: slug, path: '', crumbs: [{ name: slug, path: '' }], items: rssItems, source: 'rss', upstream: 'ok' }
      cacheSet(rssKey, payload, SF_CACHE_TTL)
      recordStat('sourceforge', 200, JSON.stringify(payload).length)
      return json(res, 200, payload)
    }
  }

  const cacheKey = `sf:${slug}:${path}`
  const cached = cacheGet(cacheKey)
  if (cached) { recordStat('sourceforge', 200, JSON.stringify(cached).length); return json(res, 200, cached) }

  const upstream = `https://sourceforge.net/projects/${slug}/files/${path ? path + '/' : ''}`
  let html = '', status = 0
  try {
    const r = await sfFetch(upstream, 'text/html')
    status = r.status
    html = r.text
  } catch {
    recordStat('sourceforge', 502)
    return json(res, 502, { error: 'sf_upstream_failed' })
  }
  if (isSfBlocked(status, html)) {
    recordStat('sourceforge', 502)
    return json(res, 502, { error: 'sf_upstream_blocked', status })
  }

  const items = parseSfHtml(html)
  const segs = path ? path.split('/').filter(Boolean) : []
  const crumbs = [{ name: slug, path: '' }]
  segs.forEach((seg, i) => crumbs.push({ name: decodeURIComponent(seg), path: segs.slice(0, i + 1).join('/') }))
  const payload = { project: slug, path, crumbs, items, source: 'html', upstream: 'ok' }
  cacheSet(cacheKey, payload, SF_CACHE_TTL)
  recordStat('sourceforge', 200, JSON.stringify(payload).length)
  return json(res, 200, payload)
}

// ---------- OpenSheet：公开 Google Sheets → JSON ----------
function extractGviz(text) {
  const m = String(text || '').match(/setResponse\(([\s\S]*)\)\s*;?\s*$/)
  if (!m) return null
  try { return JSON.parse(m[1]) } catch { return null }
}

function gvizToObjects(table, raw) {
  const cols = table.cols || []
  const keys = cols.map((c, i) => c.label || ('col_' + String.fromCharCode(65 + i)))
  return (table.rows || []).map((row) => {
    const o = {}
    ;(row.c || []).forEach((cell, i) => {
      if (!cell) { o[keys[i]] = null; return }
      o[keys[i]] = raw ? (cell.f ?? cell.v ?? null) : (cell.v ?? cell.f ?? null)
    })
    return o
  })
}

async function handleSheets(req, res, url) {
  const id = (url.searchParams.get('id') || '').trim()
  const sheet = (url.searchParams.get('sheet') || '').trim()
  const raw = url.searchParams.get('raw') === '1'
  if (!/^[\w-]+$/.test(id)) { recordStat('sheet', 400); return json(res, 400, { error: 'invalid_sheet_id' }) }

  const cacheKey = `sheets:${id}:${sheet}:${raw ? 'raw' : 'clean'}`
  const cached = cacheGet(cacheKey)
  if (cached) { recordStat('sheet', 200, JSON.stringify(cached).length); return json(res, 200, cached) }

  const gv = new URL('https://docs.google.com/spreadsheets/d/' + id + '/gviz/tq')
  gv.searchParams.set('tqx', 'out:json')
  if (sheet) gv.searchParams.set('sheet', sheet)
  const r = await fetch(gv, { headers: { 'User-Agent': 'gh-proxy-vps/1.0' } })
  if (!r.ok) { recordStat('sheet', 502); return json(res, 502, { error: 'sheets_upstream_' + r.status }) }
  const j = extractGviz(await r.text())
  if (!j || j.status !== 'ok') { recordStat('sheet', 502); return json(res, 502, { error: 'sheets_parse', status: j && j.status }) }

  const columns = (j.table.cols || []).map((c, i) => c.label || ('col_' + String.fromCharCode(65 + i)))
  const payload = { id, sheet: sheet || 'default', columns, rows: gvizToObjects(j.table, raw) }
  cacheSet(cacheKey, payload, 10 * 60e3)
  recordStat('sheet', 200, JSON.stringify(payload).length)
  return json(res, 200, payload)
}

async function handleApi(req, res, url) {
  const ep = url.pathname.replace(/^\/api\//, '').replace(/\/+$/, '')
  const slug = (url.searchParams.get('repo') || '').trim()
  try {
    if (ep === 'stats') return json(res, 200, statsSnapshot())
    if (ep === 'sheets') return handleSheets(req, res, url)
    if (ep === 'sf') return handleSf(req, res, url)
    if (!SLUG_RE.test(slug)) { recordStat('github', 400); return json(res, 400, { error: 'invalid_repo' }) }
    if (ep === 'releases') { const d = await apiReleases(slug); recordStat('github', 200, JSON.stringify(d).length); return json(res, 200, d) }
    if (ep === 'branches') { const d = await apiBranches(slug); recordStat('github', 200, JSON.stringify(d).length); return json(res, 200, d) }
    if (ep === 'readme') { const d = await apiReadme(slug); recordStat('github', 200, JSON.stringify(d).length); return json(res, 200, d) }
    recordStat('github', 404)
    return json(res, 404, { error: 'unknown_endpoint' })
  } catch (e) {
    const status = e.status || 502
    recordStat('github', status)
    return json(res, status, { error: e.message || 'upstream_error' })
  }
}

// ---------- Docker Registry Mirror 代理 ----------
function regCacheGet(map, key) {
  const hit = map.get(key)
  return hit && hit.exp > Date.now() ? hit.value : undefined
}
function regCacheSet(map, key, value, ttl, max) {
  map.set(key, { exp: Date.now() + ttl, value })
  if (map.size > max) map.delete(map.keys().next().value)
}

// 解析 /v2/<reg>/<repo>/manifests/<ref> | /v2/<reg>/<repo>/blobs/<digest> | /v2/<reg>/<repo>/tags/list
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
  const hit = regCacheGet(tokenCache, cacheKey)
  if (hit) return hit
  const u = new URL(cfg.realm)
  u.searchParams.set('scope', scope)
  u.searchParams.set('service', cfg.service)
  const r = await fetch(u, { headers: { 'User-Agent': 'gh-proxy-vps/1.0' } })
  if (!r.ok) throw new Error('token_' + r.status)
  const j = await r.json()
  const token = j.token || j.access_token
  regCacheSet(tokenCache, cacheKey, token, TOKEN_TTL, 100)
  return token
}

function pickRegistryHeaders(upstream) {
  const out = {}
  for (const [k, v] of upstream.headers) {
    if (REG_KEEP_RES.has(k.toLowerCase())) out[k] = v
  }
  return out
}

async function handleRegistry(req, res, url) {
  const p = parseRegistryPath(url.pathname)
  if (!p) return serveStatic(url.pathname, res)
  if (p.kind === 'unknown') {
    recordStat('registry', 404)
    res.writeHead(404, { 'content-type': 'application/json; charset=utf-8', ...CORS })
    return res.end(JSON.stringify({ errors: [{ code: 'NOT_FOUND', message: 'unknown registry route' }] }))
  }

  const cfg = REGISTRIES[p.reg] || REGISTRIES.docker
  const upstreamPath = p.kind === 'ping' ? '/v2/' : `/v2/${p.repo}/${p.kind}/${p.ref}`
  const target = new URL(cfg.upstream + upstreamPath)
  target.search = url.search

  const headers = {}
  for (const [k, v] of Object.entries(req.headers)) {
    const lk = k.toLowerCase()
    if (DROP_REQ.has(lk)) continue
    if (v === undefined) continue
    headers[k] = v
  }
  // 二进制层必须原样透传：禁止上游压缩，避免 undici 自动解压破坏层字节
  headers['accept-encoding'] = 'identity'
  if (!headers['user-agent']) headers['user-agent'] = 'gh-proxy-vps/1.0'

  const clientAuth = headers.authorization || ''
  const useAnon = !!p.repo && !clientAuth
  let token = null
  if (useAnon) {
    try { token = await fetchRegistryToken(p.reg, p.repo) } catch { token = null }
  }
  if (token) headers.authorization = 'Bearer ' + token

  const cacheable = req.method === 'GET' && !!p.repo && (p.kind === 'manifests' || p.kind === 'tags')
  const cacheKey = `${p.reg}:${p.kind}:${p.repo}:${p.ref}:${headers.accept || ''}`

  if (cacheable) {
    const hit = regCacheGet(manifestCache, cacheKey)
    if (hit) {
      recordStat('registry', hit.status, hit.body.length)
      res.writeHead(hit.status, { ...hit.headers, ...CORS, 'x-proxy-by': 'gh-proxy-site' })
      return res.end(hit.body)
    }
  }

  let upstream
  try {
    upstream = await fetch(target, { method: req.method, headers, redirect: 'follow' })
  } catch (e) {
    recordStat('registry', 502)
    res.writeHead(502, { 'content-type': 'application/json; charset=utf-8', ...CORS })
    return res.end(JSON.stringify({ error: 'registry_upstream_failed', detail: String(e.message || e) }))
  }

  // 401 兜底：匿名令牌失效/scope 不足时，清缓存重新取令牌重试一次
  if (upstream.status === 401 && useAnon) {
    tokenCache.delete(`${p.reg}:repository:${p.repo}:pull`)
    try {
      const t2 = await fetchRegistryToken(p.reg, p.repo)
      if (t2) {
        headers.authorization = 'Bearer ' + t2
        upstream = await fetch(target, { method: req.method, headers, redirect: 'follow' })
      }
    } catch { /* 保留原 401 响应 */ }
  }

  const outHeaders = pickRegistryHeaders(upstream)
  Object.assign(outHeaders, CORS, { 'x-proxy-by': 'gh-proxy-site' })

  // manifest/tag：JSON 体积小，读入内存缓存；blob 层：流式管道，不落地、不缓冲
  if (cacheable && upstream.ok) {
    const body = Buffer.from(await upstream.arrayBuffer())
    regCacheSet(manifestCache, cacheKey, { status: upstream.status, headers: outHeaders, body }, MANIFEST_TTL, REG_CACHE_MAX)
    recordStat('registry', upstream.status, body.length)
    res.writeHead(upstream.status, outHeaders)
    return res.end(body)
  }

  pipeCounted(res, upstream, outHeaders, 'registry')
}

// 静态资源缓存策略：assets/ 下为 Vite 内容指纹文件（哈希文件名），长效 immutable；
// HTML 与 robots/sitemap 不缓存，保证发版立即生效；根目录固定名图标/图片缓存一天。
function staticCacheControl(rel, ext) {
  if (rel.startsWith('assets/')) return 'public, max-age=31536000, immutable'
  if (ext === '.html') return 'no-cache'
  if (rel === 'robots.txt' || rel === 'sitemap.xml') return 'no-cache'
  return 'public, max-age=86400'
}

async function serveStatic(pathname, res) {
  const rel = decodeURIComponent(pathname).replace(/^\/+/, '')
  let file = rel ? path.join(SITE_DIR, rel) : path.join(SITE_DIR, 'index.html')
  // 无扩展名的路径按目录处理，补 index.html
  if (!path.extname(rel)) file = path.join(SITE_DIR, rel, 'index.html')
  if (!file.startsWith(SITE_DIR)) {
    res.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' })
    return res.end('forbidden')
  }
  const mime = MIME[path.extname(file)] || 'application/octet-stream'
  try {
    const buf = await readFile(file)
    res.writeHead(200, { 'content-type': mime, ...CORS, 'cache-control': staticCacheControl(rel, path.extname(file)) })
    res.end(buf)
  } catch {
    // SPA history 回退：前端路由（无扩展名）找不到文件时回退到 index.html
    if (!path.extname(rel)) {
      try {
        const buf = await readFile(path.join(SITE_DIR, 'index.html'))
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', ...CORS, 'cache-control': 'no-cache' })
        return res.end(buf)
      } catch { /* fall through */ }
    }
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8', ...CORS })
    res.end('404')
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://placeholder')

  if (url.pathname === '/health') { res.writeHead(200, CORS); return res.end('ok') }
  if (url.pathname.startsWith('/api/')) return handleApi(req, res, url)
  if (url.pathname === '/v2' || url.pathname.startsWith('/v2/')) return handleRegistry(req, res, url)
  if (req.method === 'OPTIONS') { res.writeHead(204, CORS); return res.end() }

  const target = parseTarget(req.url)
  if (!target) return serveStatic(url.pathname, res)

  const headers = {}
  for (const [k, v] of Object.entries(req.headers)) {
    if (!DROP_REQ.has(k.toLowerCase()) && v !== undefined) headers[k] = v
  }
  if (!headers['user-agent']) headers['user-agent'] = 'gh-proxy-vps/1.0'
  if (process.env.GH_TOKEN && target.hostname === 'api.github.com' && !headers.authorization) {
    headers.authorization = 'token ' + process.env.GH_TOKEN
  }

  const cat = statCategoryFor(target.hostname)
  let upstream
  try {
    upstream = await fetch(target, {
      method: req.method,
      headers,
      body: req.method === 'GET' || req.method === 'HEAD' ? undefined : req,
      duplex: 'half',
      redirect: 'follow',
    })
  } catch (e) {
    recordStat(cat, 502)
    res.writeHead(502, { 'content-type': 'application/json; charset=utf-8', ...CORS })
    return res.end(JSON.stringify({ error: 'upstream_fetch_failed', detail: String(e.message || e) }))
  }

  // GitHub HTML 网页（发布说明/仓库主页等）不做残缺透传，返回本地双语提示页
  const contentType = String(upstream.headers.get('content-type') || '')
  if (contentType.includes('text/html')) {
    const lang = detectLang(req, url)
    const body = noticePage(target, lang, upstream.status)
    recordStat(cat, upstream.status, body.length)
    res.writeHead(200, {
      'content-type': 'text/html; charset=utf-8', ...CORS,
      'x-proxy-by': 'gh-proxy-site', 'cache-control': 'no-store',
    })
    return res.end(body)
  }

  const outHeaders = {}
  for (const [k, v] of upstream.headers) {
    if (!DROP_RES.has(k.toLowerCase())) outHeaders[k] = v
  }
  Object.assign(outHeaders, CORS, { 'x-proxy-by': 'gh-proxy-site' })

  pipeCounted(res, upstream, outHeaders, cat)
})

server.listen(PORT, () => {
  console.log(`gh-proxy-site listening on http://0.0.0.0:${PORT}`)
})
