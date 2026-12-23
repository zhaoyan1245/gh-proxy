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
import { createAdmin } from './admin.mjs'
import { createMailer } from './mail.mjs'
import { createAdsStore } from './ads.mjs'
import { createStatsHistory } from './stats-history.mjs'
import { createAnnouncementStore } from './announcement.mjs'
import { createMonitor } from './monitor.mjs'
import { createOps } from './ops.mjs'
import { handleGo } from './go.mjs'

const PORT = Number(process.env.PORT || 8080)
const SITE_DIR = process.env.SITE_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist')
const mailer = createMailer()
const ads = createAdsStore()
const statsHistory = createStatsHistory()
const announcement = createAnnouncementStore()
const monitor = createMonitor({ mailer })
const ops = createOps({ mailer, monitor, getDailyBytes: () => statsHistory.list(1)[0]?.bytes || 0 })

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

// 本站页面 / API 的基础安全响应头（不叠加到透传下载流与 Registry 协议响应，避免改变二进制语义）
const BASE_SEC_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-frame-options': 'SAMEORIGIN',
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

function wantsHtml(req) {
  if (!req || req.method !== 'GET') return false
  const dest = String(req.headers['sec-fetch-dest'] || '').toLowerCase()
  if (dest && dest !== 'document' && dest !== 'iframe' && dest !== 'empty') return false
  const accept = String(req.headers.accept || '').toLowerCase()
  return accept.includes('text/html')
}

function looksLikeProxyPath(pathname) {
  let p = String(pathname || '').replace(/^\/+/, '')
  try { p = decodeURIComponent(p) } catch { /* keep raw */ }
  if (!p) return false
  if (/^https?:\/\//i.test(p)) return true
  return /^[a-z0-9-]+(?:\.[a-z0-9-]+)+\//i.test(p)
}

const ERROR_COPY = {
  invalid_target: {
    status: 400,
    zh: {
      title: '不支持的目标地址',
      desc: '这个链接不是本站支持的加速资源，或地址格式不正确。',
      hints: ['仅加速 GitHub Release、Raw、源码压缩包、Gist、Git Clone 与 SourceForge 等下载资源', 'GitHub 仓库主页或 Release 说明等 HTML 网页不会被代理', '可回到首页粘贴原始资源链接，自动生成正确的加速地址'],
    },
    en: {
      title: 'Unsupported target URL',
      desc: 'This URL is not a supported downloadable resource, or the address is malformed.',
      hints: ['Only GitHub Release, Raw, source archives, Gist, Git Clone and SourceForge downloads are supported', 'HTML pages such as repository or release notes are not proxied', 'Go back to the home page and paste the original asset link to generate a valid accelerated URL'],
    },
  },
  not_found: {
    status: 404,
    zh: {
      title: '页面不存在',
      desc: '你访问的页面不存在，可能链接已失效或输入有误。',
      hints: ['检查地址是否完整正确', '回到首页重新生成加速链接', '如果问题持续出现，可查看服务状态页'],
    },
    en: {
      title: 'Page not found',
      desc: 'The page you requested does not exist. The link may be outdated or mistyped.',
      hints: ['Check that the address is complete and correct', 'Return to the home page to build a new accelerated link', 'Check the status page if the problem persists'],
    },
  },
  rate_limited: {
    status: 429,
    zh: {
      title: '请求过于频繁',
      desc: '当前网络在短时间内发起了较多请求，已触发全站速率限制。',
      hints: ['请稍等片刻后重试', '避免使用多线程工具在短时间内建立大量并发连接', '使用下载工具时建议适当降低并发线程数'],
    },
    en: {
      title: 'Too many requests',
      desc: 'Your network has sent too many requests in a short period and hit the site rate limit.',
      hints: ['Wait a moment before retrying', 'Avoid opening a large number of parallel connections in a short time', 'If you use a download manager, reduce its concurrent connection count'],
    },
  },
  daily_quota: {
    status: 429,
    zh: {
      title: '今日流量额度已用尽',
      desc: '当前 IP 今日通过本站转发的流量已达到单日上限。',
      hints: ['额度会在次日恢复，请稍后再试', '如需下载大文件，建议更换网络或分时段下载', '查看服务状态页了解服务运行情况'],
    },
    en: {
      title: 'Daily traffic quota reached',
      desc: 'This IP address has reached its daily outbound traffic limit for this proxy.',
      hints: ['The quota resets on the next day', 'For large downloads, try another network or come back later', 'Visit the status page to check service availability'],
    },
  },
  busy: {
    status: 503,
    zh: {
      title: '当前下载并发已满',
      desc: '本站当前正在处理的下载连接较多，暂时没有空闲的转发通道。',
      hints: ['请等待几秒后重试', '关闭不必要的并发下载任务', '查看服务状态页确认节点状态'],
    },
    en: {
      title: 'Too many active downloads',
      desc: 'The proxy is handling many active streams right now and has no free forwarding slot.',
      hints: ['Retry after a few seconds', 'Close unnecessary parallel download tasks', 'Check the status page for node availability'],
    },
  },
  blocked: {
    status: 403,
    zh: {
      title: '访问已被限制',
      desc: '当前来源 IP 已被本站安全策略拦截。',
      hints: ['请确认网络环境是否正常', '如果属于误拦截，请联系站点管理员处理', '查看服务状态页确认服务状态'],
    },
    en: {
      title: 'Access restricted',
      desc: 'This source IP has been blocked by the site security policy.',
      hints: ['Check your network environment', 'Contact the site administrator if you believe this is a mistake', 'Visit the status page for service availability'],
    },
  },
  upstream_failed: {
    status: 502,
    zh: {
      title: '无法连接上游服务',
      desc: '代理节点暂时无法连接目标资源所在的服务器，可能是上游网络波动或目标地址不可达。',
      hints: ['请稍后重试', '确认原始链接可以在浏览器中正常访问', '查看服务状态页确认上游服务状态'],
    },
    en: {
      title: 'Upstream connection failed',
      desc: 'The proxy could not reach the server hosting the requested resource. The upstream network may be unstable or the target unreachable.',
      hints: ['Retry in a moment', 'Make sure the original URL works in a browser', 'Check the status page for upstream availability'],
    },
  },
  upstream_not_found: {
    status: 404,
    zh: {
      title: '资源不存在或无权访问',
      desc: '上游返回 404。目标文件可能已被删除、链接有误，或者属于私有仓库但未携带访问凭据。',
      hints: ['检查仓库、分支、标签或文件名是否拼写正确', '私有仓库需要在链接中携带 Token，或改用 git clone 方式', 'GitHub 对私有资源通常返回 404，以隐藏其是否存在'],
    },
    en: {
      title: 'Resource not found or private',
      desc: 'The upstream returned 404. The file may have been removed, the URL may be wrong, or it belongs to a private repository without credentials.',
      hints: ['Verify the repository, branch, tag and file name', 'Private repositories need a token in the URL, or use git clone', 'GitHub commonly returns 404 for private resources to avoid revealing their existence'],
    },
  },
  upstream_forbidden: {
    status: 403,
    zh: {
      title: '上游拒绝访问',
      desc: '上游服务器返回 403，当前请求没有权限访问该资源。',
      hints: ['确认资源是否为私有或需要登录凭据', '检查链接中的 Token 是否有效、是否具有对应权限', '稍后重试或查看服务状态页'],
    },
    en: {
      title: 'Upstream access denied',
      desc: 'The upstream server returned 403 and refused access to this resource.',
      hints: ['Check whether the resource is private or requires credentials', 'Verify that the token in the URL is valid and has permission', 'Retry later or check the status page'],
    },
  },
  upstream_rate: {
    status: 429,
    zh: {
      title: '上游服务限流',
      desc: '目标服务（如 GitHub API）当前对该请求进行了限流。',
      hints: ['请稍后重试', '避免短时间内频繁调用 API', '查看服务状态页确认上游状态'],
    },
    en: {
      title: 'Upstream rate limited',
      desc: 'The target service (such as the GitHub API) is currently rate limiting this request.',
      hints: ['Retry later', 'Avoid calling APIs repeatedly in a short period', 'Check the status page for upstream status'],
    },
  },
  upstream_status: {
    status: 502,
    zh: {
      title: '上游服务暂时异常',
      desc: '目标服务器返回了错误状态，暂时无法完成请求。',
      hints: ['请稍后重试', '确认原始链接是否有效', '查看服务状态页确认上游服务状态'],
    },
    en: {
      title: 'Upstream service error',
      desc: 'The target server returned an error status and the request could not be completed.',
      hints: ['Retry later', 'Verify that the original URL is valid', 'Check the status page for upstream status'],
    },
  },
  generic: {
    status: 500,
    zh: {
      title: '请求处理失败',
      desc: '处理本次请求时出现了异常。',
      hints: ['请稍后重试', '如果问题持续出现，可查看服务状态页'],
    },
    en: {
      title: 'Request failed',
      desc: 'Something went wrong while processing this request.',
      hints: ['Retry in a moment', 'Check the status page if the problem persists'],
    },
  },
}

function buildErrorPage(req, kind, opts = {}) {
  const item = ERROR_COPY[kind] || ERROR_COPY.generic
  const lang = detectLang(req, new URL(req.url || '/', 'http://placeholder'))
  const copy = item[lang] || item.zh
  const status = Number(opts.status) || item.status
  const hints = (copy.hints || []).map((x) => `<li>${esc(x)}</li>`).join('')
  const retry = Number(opts.retryAfter) > 0
    ? (lang === 'zh' ? `建议等待 ${Number(opts.retryAfter)} 秒后重试。` : `Suggested retry after ${Number(opts.retryAfter)} seconds.`)
    : ''
  const extra = Number(opts.upstreamStatus) > 0
    ? (lang === 'zh' ? `上游状态码：${Number(opts.upstreamStatus)}` : `Upstream status: ${Number(opts.upstreamStatus)}`)
    : ''
  const target = opts.target ? String(opts.target).slice(0, 300) : ''
  const detail = [retry, extra].filter(Boolean).join(' · ')
  const zh = lang === 'zh'
  const homeUrl = zh ? '/' : '/' + lang
  const statusUrl = zh ? '/status' : '/' + lang + '/status'
  return `<!doctype html>
<html lang="${zh ? 'zh-CN' : 'en'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${status} · ${esc(copy.title)} · GH-Proxy</title>
<style>
  :root { color-scheme: light dark; --bg:#eef5fd; --card:#ffffff; --text:#18283d; --muted:#4a5d73; --line:#d8e4f2; --brand:#2f7fd4; --brand2:#4aa3e8; --warn:#d97706; }
  @media (prefers-color-scheme: dark) { :root { --bg:#0a1422; --card:#101d2d; --text:#e8f1fb; --muted:#9db2c8; --line:#223349; --brand:#5aa7ee; --brand2:#7cc0ff; --warn:#fbbf24; } }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px;
    background: radial-gradient(900px 520px at 78% -10%, color-mix(in srgb, var(--brand2) 24%, transparent), transparent 62%),
                radial-gradient(720px 420px at 8% 12%, color-mix(in srgb, var(--brand) 18%, transparent), transparent 58%), var(--bg);
    color: var(--text); font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif; }
  .card { width: min(620px, 100%); background: var(--card); border: 1px solid var(--line); border-radius: 20px; padding: 34px 32px 28px;
    box-shadow: 0 22px 60px rgba(18, 44, 78, .14); }
  .top { display: flex; align-items: center; justify-content: space-between; gap: 14px; margin-bottom: 18px; }
  .brand { display: inline-flex; align-items: center; gap: 9px; font-weight: 700; font-size: 15px; letter-spacing: .01em; }
  .logo { width: 30px; height: 30px; border-radius: 10px; display: grid; place-items: center; background: linear-gradient(135deg, var(--brand), var(--brand2)); color: #fff; }
  .code { font-size: 12.5px; font-weight: 600; padding: 5px 10px; border-radius: 999px; border: 1px solid var(--line); color: var(--muted); }
  .icon { width: 46px; height: 46px; border-radius: 14px; display: grid; place-items: center; margin-bottom: 14px;
    background: color-mix(in srgb, var(--warn) 14%, transparent); color: var(--warn); }
  h1 { margin: 0 0 10px; font-size: 23px; line-height: 1.4; letter-spacing: -.01em; }
  p { margin: 0 0 14px; color: var(--muted); font-size: 14.5px; line-height: 1.75; }
  ul { margin: 6px 0 18px; padding-left: 20px; color: var(--muted); font-size: 13.5px; line-height: 1.9; }
  .detail { font-size: 12.5px; color: var(--muted); margin-bottom: 16px; }
  .target { margin: 0 0 18px; padding: 10px 12px; border-radius: 10px; border: 1px solid var(--line); background: color-mix(in srgb, var(--brand) 6%, transparent);
    font-size: 12px; color: var(--muted); word-break: break-all; }
  .actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 22px; }
  .btn { display: inline-flex; align-items: center; justify-content: center; padding: 10px 16px; border-radius: 11px; font-size: 14px; font-weight: 600;
    text-decoration: none; border: 1px solid var(--line); color: var(--text); background: transparent; }
  .btn.primary { border-color: transparent; background: linear-gradient(135deg, var(--brand), var(--brand2)); color: #fff; }
  .btn:hover { text-decoration: none; filter: brightness(1.06); }
</style>
</head>
<body>
  <div class="card">
    <div class="top">
      <span class="brand"><span class="logo"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12L13 2z"/></svg></span>GH-Proxy</span>
      <span class="code">HTTP ${status}</span>
    </div>
    <div class="icon" aria-hidden="true"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8v5"/><circle cx="12" cy="16.5" r=".7" fill="currentColor"/><path d="M10.3 3.8L2.9 16.4A2 2 0 004.6 19.4h14.8a2 2 0 001.7-3L13.7 3.8a2 2 0 00-3.4 0z"/></svg></div>
    <h1>${esc(copy.title)}</h1>
    <p>${esc(copy.desc)}${detail ? ' ' + esc(detail) : ''}</p>
    ${target ? `<div class="target">${esc(target)}</div>` : ''}
    <ul>${hints}</ul>
    <div class="actions">
      <a class="btn primary" href="${homeUrl}">${zh ? '返回首页' : 'Back to home'}</a>
      <a class="btn" href="${statusUrl}">${zh ? '查看服务状态' : 'Service status'}</a>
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
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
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

// ---------- 流量统计（当前进程计数在内存，同时按天聚合持久化到 stats-daily.json；不记录 IP / UA / 仓库名） ----------
const STAT_BUCKETS = 60
const stats = {
  startedAt: Date.now(),
  total: 0, ok: 0, error: 0, bytes: 0,
  byCategory: { github: 0, registry: 0, npm: 0, speed: 0, sourceforge: 0, sheet: 0 },
  byStatus: { '2xx': 0, '3xx': 0, '4xx': 0, '5xx': 0 },
  // 安全拦截原因聚合（不含 IP / URL / UA）
  security: { hotlink: 0, rate: 0, busy: 0, quota: 0, blocked: 0 },
  minute: new Map() // 分钟键 -> 计数，仅保留最近 60 桶
}

function recordBlock(reason) {
  if (stats.security && Object.prototype.hasOwnProperty.call(stats.security, reason)) {
    stats.security[reason]++
  }
  statsHistory.recordSecurity(reason)
  mailer.recordSecurityBlock(reason)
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
  statsHistory.recordStat(cat, code, bytes)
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
    security: { ...stats.security },
    series,
    daily: statsHistory.list(30)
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
    'content-type': 'application/json; charset=utf-8', ...CORS, ...BASE_SEC_HEADERS,
    'cache-control': 'no-store', 'x-proxy-by': 'gh-proxy-site',
  })
  res.end(JSON.stringify(obj))
}

function readSmallJson(req, limit = 2048) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (c) => {
      size += c.length
      if (size > limit) {
        reject(Object.assign(new Error('payload_too_large'), { status: 413 }))
        req.destroy()
        return
      }
      chunks.push(c)
    })
    req.on('end', () => {
      if (!chunks.length) return resolve({})
      try {
        const v = JSON.parse(Buffer.concat(chunks).toString('utf8'))
        resolve(v && typeof v === 'object' ? v : {})
      } catch {
        reject(Object.assign(new Error('invalid_json'), { status: 400 }))
      }
    })
    req.on('error', reject)
  })
}

async function handleAdHit(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'method_not_allowed' })
  let body
  try { body = await readSmallJson(req, 2048) } catch (e) {
    return json(res, e.status || 400, { error: e.message || 'bad_request' })
  }
  const id = String(body.id || '').trim()
  const event = String(body.event || body.type || '').trim().toLowerCase()
  if (!/^[a-f0-9]{8,16}$/.test(id)) return json(res, 400, { error: 'invalid_ad_id' })
  if (event !== 'view' && event !== 'click') return json(res, 400, { error: 'invalid_event' })
  const out = ads.recordHit(id, event, clientIp(req) || '')
  if (out.notFound) return json(res, 404, { error: 'ad_not_found' })
  return json(res, 200, { ok: true })
}

// ================= 安全防护：防盗链 / 分层限流 / 并发与流量配额（纯内存，不落盘） =================
// 原则：
//  1) 空 Referer 与页面导航一律放行，避免误伤 git clone / docker pull / curl / 地址栏与外部分享链接；
//  2) 防盗链只拦截现代浏览器明确的跨站“嵌入子资源”（被外站当图片/视频/脚本等 CDN 直链盗用）；
//  3) IP 仅作为内存计数键，不写访问日志、不进聚合统计、不持久化，进程重启即清空。
const SEC = {
  enabled: process.env.SECURITY_ENABLED !== '0',
  trustProxy: process.env.TRUST_PROXY !== '0',
  ipHeader: (process.env.CLIENT_IP_HEADER || 'x-real-ip').toLowerCase(),
  hotlink: process.env.HOTLINK_ENABLED !== '0',
  hotlinkMode: (process.env.HOTLINK_MODE || 'block').toLowerCase() === 'log' ? 'log' : 'block',
  hotlinkAllow: new Set(
    (process.env.HOTLINK_ALLOW || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
  ),
  ratePerMin: {
    api: Number(process.env.RATE_API_PER_MIN || 60),
    registry: Number(process.env.RATE_REGISTRY_PER_MIN || 240),
    // npm install 单依赖树会并发大量元数据/tarball 请求，默认给更宽松的每 IP 速率
    npm: Number(process.env.RATE_NPM_PER_MIN || 1200),
    // 节点测速为大流量响应，速率阈值收紧，避免被刷出站流量
    speed: Number(process.env.RATE_SPEED_PER_MIN || 20),
    download: Number(process.env.RATE_DOWNLOAD_PER_MIN || 300),
    static: Number(process.env.RATE_STATIC_PER_MIN || 600),
  },
  burstFactor: Number(process.env.RATE_BURST_FACTOR || 1.5),
  maxConnPerIp: Number(process.env.MAX_DOWNLOAD_CONCURRENCY_PER_IP || 24),
  maxGlobalStreams: Number(process.env.MAX_GLOBAL_STREAMS || 256),
  // 每 IP 每个 UTC 日出站字节上限，0 表示关闭（默认关闭，避免误伤重度多线程下载）
  dailyBytesPerIp: Number(process.env.DAILY_BYTES_PER_IP || 0),
  whitelist: new Set(
    (process.env.RATE_WHITELIST_IPS || '').split(',').map((s) => normalizeIp(s)).filter(Boolean)
  ),
  // 管理后台维护的黑名单 IP（内存 Set，持久化在 admin-data/settings.json）
  blocked: new Set(),
}

function normalizeIp(raw) {
  let ip = String(raw || '').trim().toLowerCase()
  if (!ip) return ''
  if (/^\d+\.\d+\.\d+\.\d+:\d+$/.test(ip)) ip = ip.split(':')[0]
  ip = ip.replace(/^\[|\]$/g, '')
  if (ip.startsWith('::ffff:')) ip = ip.slice(7)
  return ip
}

// 容器仅绑定宿主机回环、前置 OpenResty，因此默认信任反代写入的 X-Real-IP / XFF。
// XFF 取最右侧（由可信反代追加的直连地址），左侧可被客户端伪造，不能取最左。
function clientIp(req) {
  if (!SEC.trustProxy) return normalizeIp(req.socket.remoteAddress)
  const h = req.headers
  if (SEC.ipHeader === 'x-forwarded-for') {
    const parts = String(h['x-forwarded-for'] || '').split(',').map(normalizeIp).filter(Boolean)
    if (parts.length) return parts[parts.length - 1]
  }
  const direct = normalizeIp(h[SEC.ipHeader])
  if (direct) return direct
  const xff = String(h['x-forwarded-for'] || '').split(',').map(normalizeIp).filter(Boolean)
  if (xff.length) return xff[xff.length - 1]
  return normalizeIp(req.socket.remoteAddress)
}

function isLoopbackIp(ip) {
  return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1'
}

// 令牌桶：允许短时突发，长期速率受限；key = ip|类别
const rateBuckets = new Map()
function rateLimit(ip, cls) {
  const perMin = SEC.ratePerMin[cls] || SEC.ratePerMin.static
  if (!perMin || perMin <= 0) return { ok: true }
  const cap = Math.max(1, Math.round(perMin * SEC.burstFactor))
  const ratePerMs = perMin / 60000
  const now = Date.now()
  const key = ip + '|' + cls
  let b = rateBuckets.get(key)
  if (!b) {
    b = { tokens: cap, last: now }
    rateBuckets.set(key, b)
  } else {
    b.tokens = Math.min(cap, b.tokens + (now - b.last) * ratePerMs)
    b.last = now
  }
  if (b.tokens >= 1) {
    b.tokens -= 1
    return { ok: true }
  }
  return { ok: false, retryAfter: Math.max(1, Math.ceil((1 - b.tokens) / ratePerMs / 1000)) }
}

// 流式并发槽：单 IP 与全局两个上限；响应结束/中断都必须释放
const connPerIp = new Map()
let globalStreams = 0
function acquireStream(ip) {
  if (globalStreams >= SEC.maxGlobalStreams) return { ok: false, reason: 'global_busy' }
  const n = connPerIp.get(ip) || 0
  if (n >= SEC.maxConnPerIp) return { ok: false, reason: 'per_ip_busy' }
  connPerIp.set(ip, n + 1)
  globalStreams++
  let released = false
  return {
    ok: true,
    release() {
      if (released) return
      released = true
      globalStreams = Math.max(0, globalStreams - 1)
      const c = (connPerIp.get(ip) || 1) - 1
      if (c <= 0) connPerIp.delete(ip)
      else connPerIp.set(ip, c)
    },
  }
}

// 每 IP 每日出站字节（UTC 日），仅在 DAILY_BYTES_PER_IP>0 时计量
const dailyBytes = new Map()
function utcDay() { return Math.floor(Date.now() / 86400000) }
function addOutBytes(ip, n) {
  if (!SEC.dailyBytesPerIp || n <= 0) return
  const d = utcDay()
  let e = dailyBytes.get(ip)
  if (!e || e.day !== d) { e = { day: d, bytes: 0 }; dailyBytes.set(ip, e) }
  e.bytes += n
}
function dailyQuotaExceeded(ip) {
  if (!SEC.dailyBytesPerIp) return false
  const e = dailyBytes.get(ip)
  return !!e && e.day === utcDay() && e.bytes >= SEC.dailyBytesPerIp
}
// 无侵入包装 res.write/end 统计实际下发字节（覆盖下载流与 Registry blob）
function installByteMeter(res, ip) {
  const count = (chunk) => {
    try {
      if (Buffer.isBuffer(chunk)) addOutBytes(ip, chunk.length)
      else if (typeof chunk === 'string') addOutBytes(ip, Buffer.byteLength(chunk))
    } catch { /* 计量失败不影响传输 */ }
  }
  const origWrite = res.write
  res.write = function (chunk, ...args) { count(chunk); return origWrite.call(this, chunk, ...args) }
  const origEnd = res.end
  res.end = function (chunk, ...args) {
    if (chunk && typeof chunk !== 'function') count(chunk)
    return origEnd.apply(this, arguments)
  }
}

// 防盗链：仅当“外站 Referer + 明确的嵌入型 Sec-Fetch-Dest”同时成立才判定。
// 导航(document)、空 Referer、无 Sec-Fetch 头的旧客户端/命令行均不拦。
const EMBED_DEST = new Set([
  'image', 'media', 'audio', 'video', 'script', 'style', 'font',
  'object', 'embed', 'iframe', 'track',
])
function refHostAllowed(refHost, selfHost) {
  if (selfHost && refHost === selfHost) return true
  for (const d of SEC.hotlinkAllow) {
    if (d.startsWith('.')) {
      if (refHost.endsWith(d) || refHost === d.slice(1)) return true
    } else if (refHost === d) {
      return true
    }
  }
  return false
}
function hotlinkBlocked(req) {
  if (!SEC.hotlink) return false
  const ref = req.headers.referer
  if (!ref) return false
  let refHost = ''
  try { refHost = new URL(ref).hostname.toLowerCase() } catch { return false }
  if (!refHost) return false
  const selfHost = String(req.headers.host || '').split(':')[0].toLowerCase()
  if (refHostAllowed(refHost, selfHost)) return false
  const dest = String(req.headers['sec-fetch-dest'] || '').toLowerCase()
  return EMBED_DEST.has(dest)
}

function securityReject(req, res, kind, opts = {}) {
  recordBlock(kind)
  const retry = opts.retryAfter || 5
  if (wantsHtml(req) && kind !== 'hotlink') {
    const status = kind === 'blocked' ? 403 : kind === 'busy' ? 503 : 429
    const pageKind = kind === 'quota' ? 'daily_quota' : kind
    const page = buildErrorPage(req, pageKind, { status, retryAfter: kind === 'blocked' ? 0 : retry })
    const headers = {
      'content-type': 'text/html; charset=utf-8', ...CORS, ...BASE_SEC_HEADERS,
      'cache-control': 'no-store', 'x-proxy-by': 'gh-proxy-site',
    }
    if (kind !== 'blocked') headers['retry-after'] = String(retry)
    res.writeHead(status, headers)
    return res.end(page)
  }
  if (kind === 'hotlink') {
    res.writeHead(403, {
      'content-type': 'text/plain; charset=utf-8', ...CORS, ...BASE_SEC_HEADERS,
      'cache-control': 'no-store',
    })
    return res.end('403 hotlink forbidden')
  }
  if (kind === 'blocked') {
    res.writeHead(403, {
      'content-type': 'application/json; charset=utf-8', ...CORS, ...BASE_SEC_HEADERS,
      'cache-control': 'no-store',
    })
    return res.end(JSON.stringify({ error: 'ip_blocked' }))
  }
  const status = kind === 'busy' ? 503 : 429
  const error = kind === 'quota'
    ? 'daily_quota_exceeded'
    : kind === 'busy' ? 'too_many_concurrent_streams' : 'rate_limited'
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8', ...CORS, ...BASE_SEC_HEADERS,
    'retry-after': String(retry), 'cache-control': 'no-store',
  })
  res.end(JSON.stringify({ error, retry_after: retry }))
}

// 定期清理过期限流/日配额键，避免伪造大量 IP 撑爆内存
const secCleanup = setInterval(() => {
  const now = Date.now()
  for (const [k, b] of rateBuckets) if (now - b.last > 10 * 60e3) rateBuckets.delete(k)
  if (rateBuckets.size > 12000) {
    let remove = rateBuckets.size - 10000
    for (const k of rateBuckets.keys()) { rateBuckets.delete(k); if (--remove <= 0) break }
  }
  const d = utcDay()
  for (const [ip, e] of dailyBytes) if (e.day !== d) dailyBytes.delete(ip)
}, 5 * 60e3)
if (typeof secCleanup.unref === 'function') secCleanup.unref()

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
    if (ep === 'site') return json(res, 200, announcement.publicPayload())
    if (ep === 'status') {
      const site = announcement.publicPayload()
      return json(res, 200, {
        ...ops.publicStatus(),
        announcement: site.announcement,
        maintenance: site.maintenance,
      })
    }
    if (ep === 'ads') return json(res, 200, ads.publicPayload())
    if (ep === 'ads/hit') return handleAdHit(req, res)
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
  if (!p) return serveStatic(url.pathname, req, res)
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

// ---------- npm Registry 只读镜像（包元数据 + tarball，改写 dist.tarball 回本站） ----------
// 路径前缀：/npm/<pkg> | /npm/<pkg>/<version> | /npm/<pkg>/-/<tarball>.tgz | /npm/-/ping ...
const NPM = {
  upstream: (process.env.NPM_UPSTREAM || 'https://registry.npmjs.org').replace(/\/+$/, ''),
  // 完整 packument 可能很大；超过该体积的 JSON 不做改写直接透传（其中 tarball 指回官方源，仅降级、不报错）
  metaMaxBytes: Number(process.env.NPM_META_MAX_BYTES || 64 * 1024 * 1024),
  // 对外可访问的源站 origin（含协议）；留空时按反代 X-Forwarded-* / Host 动态推导
  publicBase: (process.env.NPM_PUBLIC_BASE || '').replace(/\/+$/, ''),
}
const NPM_KEEP_RES = new Set([
  'content-type', 'cache-control', 'etag', 'last-modified',
  'accept-ranges', 'content-range',
])

function npmPublicOrigin(req) {
  if (NPM.publicBase) return NPM.publicBase
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() || 'https'
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim()
  return `${proto}://${host}`
}

function npmStreamHeaders(upstream) {
  const out = {}
  for (const k of NPM_KEEP_RES) {
    const v = upstream.headers.get(k)
    if (v != null) out[k] = v
  }
  // 存在传输层 content-encoding 时 undici 已自动解压，原始 content-length 与明文不符，需丢弃
  if (!upstream.headers.get('content-encoding')) {
    const len = upstream.headers.get('content-length')
    if (len != null) out['content-length'] = len
  }
  return Object.assign(out, CORS, { 'x-proxy-by': 'gh-proxy-site' })
}

async function handleNpm(req, res, url) {
  // 只读安装链路：仅放行 GET/HEAD；login/publish/audit 等写请求返回 405。
  // npm install 后的 audit 请求失败只会产生警告，不影响依赖安装；前端 .npmrc 默认关闭 audit/fund。
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    recordStat('npm', 405)
    res.writeHead(405, {
      'content-type': 'application/json; charset=utf-8', ...CORS, 'cache-control': 'no-store',
    })
    return res.end(JSON.stringify({
      error: 'npm_read_only',
      message: 'Only package metadata and tarball downloads are supported.',
    }))
  }

  // 去掉 /npm 前缀，保留原始百分号编码（scoped 包为 @scope%2fname）与 query
  const upstreamPath = url.pathname.replace(/^\/npm(?=\/|$)/, '') || '/'
  const target = new URL(NPM.upstream + upstreamPath)
  target.search = url.search

  const headers = {}
  for (const [k, v] of Object.entries(req.headers)) {
    const lk = k.toLowerCase()
    if (DROP_REQ.has(lk) || v === undefined) continue
    headers[k] = v
  }
  if (!headers['user-agent']) headers['user-agent'] = 'gh-proxy-vps/1.0'

  let upstream
  try {
    upstream = await fetch(target, { method: req.method, headers, redirect: 'follow' })
  } catch (e) {
    recordStat('npm', 502)
    res.writeHead(502, { 'content-type': 'application/json; charset=utf-8', ...CORS })
    return res.end(JSON.stringify({ error: 'npm_upstream_failed', detail: String(e.message || e) }))
  }

  const contentType = String(upstream.headers.get('content-type') || '')
  const isJson = contentType.includes('application/json')

  // 元数据 JSON：缓冲并把上游 registry origin 改写为本站 /npm。
  // 否则 npm 依据 versions[].dist.tarball 里的绝对地址会直接回源 npmjs，包体加速不生效。
  if (req.method === 'GET' && isJson) {
    const declaredLen = Number(upstream.headers.get('content-length') || 0)
    if (declaredLen && declaredLen > NPM.metaMaxBytes) {
      return pipeCounted(res, upstream, npmStreamHeaders(upstream), 'npm')
    }

    let body
    try {
      body = Buffer.from(await upstream.arrayBuffer())
    } catch (e) {
      recordStat('npm', 502)
      res.writeHead(502, { 'content-type': 'application/json; charset=utf-8', ...CORS })
      return res.end(JSON.stringify({ error: 'npm_read_failed', detail: String(e.message || e) }))
    }

    if (body.length <= NPM.metaMaxBytes) {
      const selfBase = npmPublicOrigin(req) + '/npm'
      const upHttp = NPM.upstream.replace('https://', 'http://')
      let text = body.toString('utf8')
      if (text.includes(NPM.upstream)) text = text.split(NPM.upstream).join(selfBase)
      if (upHttp !== NPM.upstream && text.includes(upHttp)) text = text.split(upHttp).join(selfBase)
      body = Buffer.from(text, 'utf8')
    }

    const out = {}
    for (const k of NPM_KEEP_RES) {
      const v = upstream.headers.get(k)
      if (v != null) out[k] = v
    }
    Object.assign(out, CORS, {
      'x-proxy-by': 'gh-proxy-site',
      'cache-control': upstream.ok ? 'public, max-age=60' : 'no-store',
    })
    recordStat('npm', upstream.status, body.length)
    res.writeHead(upstream.status, out)
    return res.end(body)
  }

  // tarball 与其他二进制：流式透传，不落地、不整体缓冲
  pipeCounted(res, upstream, npmStreamHeaders(upstream), 'npm')
}

// ---------- 节点测速端点（不回源，内存零字节流，测客户端到本节点链路） ----------
const SPEEDTEST = {
  defaultBytes: Number(process.env.SPEEDTEST_DEFAULT_BYTES || 5 * 1024 * 1024),
  maxBytes: Number(process.env.SPEEDTEST_MAX_BYTES || 25 * 1024 * 1024),
  chunkBytes: 64 * 1024,
}

function handleSpeedTest(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    recordStat('speed', 405)
    res.writeHead(405, { 'content-type': 'application/json; charset=utf-8', ...CORS })
    return res.end(JSON.stringify({ error: 'method_not_allowed' }))
  }

  let bytes = Number(url.searchParams.get('bytes') || SPEEDTEST.defaultBytes)
  if (!Number.isFinite(bytes) || bytes <= 0) bytes = SPEEDTEST.defaultBytes
  bytes = Math.min(Math.floor(bytes), SPEEDTEST.maxBytes)

  res.writeHead(200, {
    'content-type': 'application/octet-stream',
    'content-length': String(bytes),
    'content-encoding': 'identity',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    ...CORS,
    'x-proxy-by': 'gh-proxy-site',
  })

  if (req.method === 'HEAD') {
    recordStat('speed', 200, 0)
    return res.end()
  }

  const chunk = Buffer.alloc(SPEEDTEST.chunkBytes, 0)
  let sent = 0
  let settled = false
  const finish = () => {
    if (settled) return
    settled = true
    recordStat('speed', 200, sent)
  }
  res.once('finish', finish)
  // 客户端主动中断时按已下发字节计数，并停止后续写入，避免空耗出站带宽
  req.on('close', () => {
    if (!settled) { settled = true; recordStat('speed', 200, sent) }
  })

  const writeMore = () => {
    while (!settled && sent < bytes) {
      const n = Math.min(chunk.length, bytes - sent)
      const piece = n === chunk.length ? chunk : chunk.subarray(0, n)
      sent += n
      if (!res.write(piece)) { res.once('drain', writeMore); return }
    }
    if (!settled) res.end()
  }
  writeMore()
}

// 静态资源缓存策略：assets/ 下为 Vite 内容指纹文件（哈希文件名），长效 immutable；
// HTML 与 robots/sitemap 不缓存，保证发版立即生效；根目录固定名图标/图片缓存一天。
function staticCacheControl(rel, ext) {
  if (rel.startsWith('assets/')) return 'public, max-age=31536000, immutable'
  if (ext === '.html') return 'no-cache'
  if (rel === 'robots.txt' || rel === 'sitemap.xml') return 'no-cache'
  return 'public, max-age=86400'
}

function renderIndexHtml(buf) {
  const font = announcement.publicPayload().font || 'harmony'
  const html = buf.toString('utf8')
  // 服务端注入当前站点字体：首屏即可直接预加载正确字体，避免先加载默认字体再切换造成闪烁与双份下载
  return html.replace(/<html([^>]*)>/i, (m, attrs) => `<html${attrs.replace(/\sdata-site-font="[^"]*"/i, '')} data-site-font="${font}">`)
}

async function serveStatic(pathname, req, res) {
  for (const [k, v] of Object.entries(BASE_SEC_HEADERS)) res.setHeader(k, v)
  if (looksLikeProxyPath(pathname)) {
    let target = pathname
    try { target = decodeURIComponent(pathname).replace(/^\/+/, '') } catch { /* keep raw */ }
    if (wantsHtml(req)) {
      const page = buildErrorPage(req, 'invalid_target', { status: 400, target })
      res.writeHead(400, { 'content-type': 'text/html; charset=utf-8', ...CORS, ...BASE_SEC_HEADERS, 'cache-control': 'no-store', 'x-proxy-by': 'gh-proxy-site' })
      return res.end(page)
    }
    res.writeHead(400, { 'content-type': 'application/json; charset=utf-8', ...CORS, ...BASE_SEC_HEADERS, 'cache-control': 'no-store', 'x-proxy-by': 'gh-proxy-site' })
    return res.end(JSON.stringify({ error: 'invalid_target' }))
  }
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
    const body = path.basename(file) === 'index.html' ? renderIndexHtml(buf) : buf
    res.writeHead(200, { 'content-type': mime, ...CORS, 'cache-control': staticCacheControl(rel, path.extname(file)) })
    res.end(body)
  } catch {
    // SPA history 回退：前端路由（无扩展名）找不到文件时回退到 index.html
    if (!path.extname(rel)) {
      try {
        const buf = await readFile(path.join(SITE_DIR, 'index.html'))
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', ...CORS, 'cache-control': 'no-cache' })
        return res.end(renderIndexHtml(buf))
      } catch { /* fall through */ }
    }
    if (wantsHtml(req)) {
      const page = buildErrorPage(req, 'not_found', { status: 404 })
      res.writeHead(404, { 'content-type': 'text/html; charset=utf-8', ...CORS, ...BASE_SEC_HEADERS, 'cache-control': 'no-store', 'x-proxy-by': 'gh-proxy-site' })
      return res.end(page)
    }
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8', ...CORS })
    res.end('404')
  }
}

const admin = createAdmin({
  SEC,
  stats,
  statsSnapshot,
  caches: { api: apiCache, token: tokenCache, manifest: manifestCache },
  clientIp,
  normalizeIp,
  mailer,
  ads,
  announcement,
  monitor,
  statsHistory,
  ops,
})

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://placeholder')

  if (url.pathname === '/health') { res.writeHead(200, CORS); return res.end('ok') }
  // 管理后台接口：独立鉴权、不返回 CORS 头，必须在全局 OPTIONS 之前分流
  if (url.pathname === '/api/admin' || url.pathname.startsWith('/api/admin/')) {
    return admin.handle(req, res, url)
  }
  if (req.method === 'OPTIONS') { res.writeHead(204, CORS); return res.end() }

  // ---- 路由分类与真实客户端 IP（IP 仅用于内存防护键，不写日志/统计） ----
  const isGo = /^\/go(\/|$)/.test(url.pathname)
  const isApi = url.pathname.startsWith('/api/')
  const isRegistry = url.pathname === '/v2' || url.pathname.startsWith('/v2/')
  // 裸 /npm 与 /npm/ 是前端配置页（SPA）；只有 /npm/<registry 路径> 才是 npm 协议端点。
  // npm 客户端始终请求 /npm/<pkg>、/npm/-/ping 等子路径，不会请求 registry 根。
  const isNpm = /^\/npm\/.+/.test(url.pathname)
  const isSpeed = url.pathname === '/speedtest'
  const target = (!isApi && !isRegistry && !isNpm && !isSpeed) ? parseTarget(req.url) : null
  const cls = isApi ? 'api' : isRegistry ? 'registry' : isNpm ? 'npm' : isSpeed ? 'speed' : target ? 'download' : 'static'
  const cat = isRegistry ? 'registry' : isNpm ? 'npm' : isSpeed ? 'speed' : target ? statCategoryFor(target.hostname) : null
  const ip = SEC.enabled ? clientIp(req) : ''
  const trusted = !SEC.enabled || !ip || isLoopbackIp(ip) || SEC.whitelist.has(ip)

  // 0) IP 黑名单（管理后台维护）：命中即拒绝，优先于限流与转发
  if (SEC.enabled && !trusted && SEC.blocked && SEC.blocked.has(ip)) {
    if (cat) recordStat(cat, 403)
    return securityReject(req, res, 'blocked')
  }

  // 1) 分层速率限制 + 每 IP 日出站配额（仅大流量类）
  if (SEC.enabled && !trusted) {
    const rl = rateLimit(ip, cls)
    if (!rl.ok) {
      if (cat) recordStat(cat, 429)
      return securityReject(req, res, 'rate', { retryAfter: rl.retryAfter })
    }
    if ((target || isRegistry || isNpm || isSpeed) && dailyQuotaExceeded(ip)) {
      if (cat) recordStat(cat, 429)
      return securityReject(req, res, 'quota', { retryAfter: 3600 })
    }
  }

  // 外链 GO 跳转：复用静态类限流与黑名单，未命中时直接 302，不进入上游代理
  if (isGo) return handleGo(req, res, url)
  if (isApi) return handleApi(req, res, url)

  // 2) 防盗链：仅拦截外站明确的嵌入子资源；导航/空 Referer/命令行已在判定内放行
  if (SEC.enabled && target && SEC.hotlink && hotlinkBlocked(req)) {
    if (SEC.hotlinkMode === 'block') {
      recordStat(cat, 403)
      return securityReject(req, res, 'hotlink')
    }
  }

  // 3) 下载/Registry/npm tarball/测速流并发槽与出站字节计量（短 JSON、静态页不占槽）
  if (SEC.enabled && !trusted && (target || isRegistry || isNpm || isSpeed)) {
    const slot = acquireStream(ip)
    if (!slot.ok) {
      recordStat(cat, 503)
      return securityReject(req, res, 'busy', { retryAfter: 10 })
    }
    res.once('finish', slot.release)
    res.once('close', slot.release)
    if (SEC.dailyBytesPerIp > 0) installByteMeter(res, ip)
  }

  if (isRegistry) return handleRegistry(req, res, url)
  if (isNpm) return handleNpm(req, res, url)
  if (isSpeed) return handleSpeedTest(req, res, url)
  if (!target) return serveStatic(url.pathname, req, res)

  const headers = {}
  for (const [k, v] of Object.entries(req.headers)) {
    if (!DROP_REQ.has(k.toLowerCase()) && v !== undefined) headers[k] = v
  }
  if (!headers['user-agent']) headers['user-agent'] = 'gh-proxy-vps/1.0'
  if (process.env.GH_TOKEN && target.hostname === 'api.github.com' && !headers.authorization) {
    headers.authorization = 'token ' + process.env.GH_TOKEN
  }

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
    if (wantsHtml(req)) {
      const page = buildErrorPage(req, 'upstream_failed', { target: target.href })
      res.writeHead(502, { 'content-type': 'text/html; charset=utf-8', ...CORS, ...BASE_SEC_HEADERS, 'cache-control': 'no-store', 'x-proxy-by': 'gh-proxy-site' })
      return res.end(page)
    }
    res.writeHead(502, { 'content-type': 'application/json; charset=utf-8', ...CORS })
    return res.end(JSON.stringify({ error: 'upstream_fetch_failed', detail: String(e.message || e) }))
  }

  // 浏览器导航访问到错误状态（404/403/429/5xx）时返回品牌化错误页；下载器/API 保持上游原状态与响应体
  if (upstream.status >= 400 && wantsHtml(req)) {
    const kind = upstream.status === 404 ? 'upstream_not_found'
      : upstream.status === 403 ? 'upstream_forbidden'
      : upstream.status === 429 ? 'upstream_rate'
      : upstream.status >= 500 ? 'upstream_status' : 'generic'
    const page = buildErrorPage(req, kind, { status: upstream.status, upstreamStatus: upstream.status, target: target.href })
    recordStat(cat, upstream.status, page.length)
    res.writeHead(upstream.status, {
      'content-type': 'text/html; charset=utf-8', ...CORS, ...BASE_SEC_HEADERS,
      'x-proxy-by': 'gh-proxy-site', 'cache-control': 'no-store',
    })
    return res.end(page)
  }

  // GitHub HTML 网页（发布说明/仓库主页等）不做残缺透传，返回本地双语提示页
  const contentType = String(upstream.headers.get('content-type') || '')
  if (contentType.includes('text/html')) {
    const lang = detectLang(req, url)
    const body = noticePage(target, lang, upstream.status)
    recordStat(cat, upstream.status, body.length)
    res.writeHead(200, {
      'content-type': 'text/html; charset=utf-8', ...CORS, ...BASE_SEC_HEADERS,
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
  const ms = mailer.status()
  if (ms.configured) console.log(`[mail] Mailgun 通知已配置：domain=${ms.domain} ready=${ms.ready} recipients=${ms.to.length}`)
  else console.log('[mail] Mailgun 未配置，邮件通知关闭（设置 MAILGUN_KEY 后在后台启用）')
  monitor.start()
  ops.start()
})

let closing = false
function shutdown() {
  if (closing) return
  closing = true
  try { statsHistory.flushSync(); ads.flushSync(); monitor.stop(); ops.stop() } catch { /* ignore */ }
  server.close(() => process.exit(0))
  setTimeout(() => process.exit(0), 1500).unref()
}
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
