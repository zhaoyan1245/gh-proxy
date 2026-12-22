/**
 * gh-proxy-site — 单文件 GitHub 加速反代（Cloudflare Worker，零依赖）
 *
 * 用法： https://你的域名/https://github.com/user/repo/archive/refs/heads/main.zip
 *        https://你的域名/raw.githubusercontent.com/user/repo/main/README.md
 *        git clone https://你的域名/https://github.com/user/repo.git
 *
 * 特性：流式转发、Range/断点续传、Git smart HTTP(POST)、边缘缓存、
 *       域名白名单、私有仓库 Authorization 透传、可选 GitHub Token。
 */

// 只允许代理 GitHub 相关域名，防止被当成万能开放代理滥用
const ALLOW_HOSTS = new Set([
  'github.com',
  'api.github.com',
  'codeload.github.com',
  'raw.githubusercontent.com',
  'gist.githubusercontent.com',
  'gist.github.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com',
  'github-releases.githubusercontent.com',
  'github-registry-files.githubusercontent.com',
  'avatars.githubusercontent.com',
  'github.githubassets.com',
  'user-images.githubusercontent.com',
  'private-user-images.githubusercontent.com',
  'media.githubusercontent.com',
]);

// 请求侧不转发的头（hop-by-hop + Cloudflare 注入的）
const DROP_REQ = new Set([
  'host', 'connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization',
  'te', 'trailer', 'transfer-encoding', 'upgrade', 'accept-encoding',
  'cf-connecting-ip', 'cf-ipcountry', 'cf-ray', 'cf-visitor',
  'x-forwarded-for', 'x-forwarded-proto', 'x-real-ip',
]);

// 响应侧要摘掉的头（安全策略会污染我们自己的页面、cookie 不能外泄）
const DROP_RES = new Set([
  'set-cookie', 'set-cookie2', 'connection', 'keep-alive', 'transfer-encoding',
  'content-security-policy', 'content-security-policy-report-only',
  'x-frame-options', 'strict-transport-security', 'alt-svc', 'report-to', 'nel',
  'cf-cache-status', 'cf-apo-via',
]);

const CACHE_TTL = 300;            // 秒
const MAX_CACHE_BYTES = 50 * 1024 * 1024; // 超过 50MB 不写缓存

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET,HEAD,POST,OPTIONS',
  'access-control-allow-headers': '*',
  'access-control-expose-headers': '*',
  'access-control-max-age': '86400',
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...CORS },
  });
}

/** 把 pathname 解析成上游 URL；不合法/不在白名单返回 null */
function parseTarget(url) {
  let p = url.pathname.replace(/^\/+/, '');
  if (!p) return null;
  if (!/^https?:\/\//i.test(p)) p = 'https://' + p;
  let u;
  try {
    u = new URL(p);
  } catch {
    return null;
  }
  if (!ALLOW_HOSTS.has(u.hostname.toLowerCase())) return null;
  if (!/^https?:$/.test(u.protocol)) return null;
  u.search = url.search; // 保留 ?raw=1 之类的查询串
  return u;
}

function cacheKeyFor(target) {
  return new Request(target.toString(), { method: 'GET' });
}

async function handleProxy(request, target, env, ctx) {
  const method = request.method;
  if (method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

  // ---- 构造上游请求头 ----
  const reqHeaders = new Headers();
  for (const [k, v] of request.headers) {
    if (!DROP_REQ.has(k.toLowerCase())) reqHeaders.set(k, v);
  }
  if (!reqHeaders.has('user-agent')) reqHeaders.set('user-agent', 'gh-proxy-edge/1.0');
  // 可选：给 api.github.com 兜个 token，避免匿名 60 次/小时的限制
  if (env.GH_TOKEN && target.hostname === 'api.github.com' && !reqHeaders.has('authorization')) {
    reqHeaders.set('authorization', 'token ' + env.GH_TOKEN);
  }

  const hasRange = reqHeaders.has('range');
  const hasAuth = reqHeaders.has('authorization');
  const cacheable = method === 'GET' && !hasRange && !hasAuth;

  // ---- 命中边缘缓存 ----
  const cache = caches.default;
  const cacheKey = cacheKeyFor(target);
  if (cacheable) {
    const hit = await cache.match(cacheKey);
    if (hit) {
      const r = new Response(hit.body, hit);
      r.headers.set('x-proxy-cache', 'HIT');
      for (const [k, v] of Object.entries(CORS)) r.headers.set(k, v);
      return r;
    }
  }

  // ---- 回源 ----
  let upstream;
  try {
    upstream = await fetch(target.toString(), {
      method,
      headers: reqHeaders,
      body: method === 'GET' || method === 'HEAD' ? undefined : request.body,
      redirect: 'follow', // Release 资产会 302 到 objects.githubusercontent.com，在边缘跟随，客户端无感
    });
  } catch (e) {
    return json({ error: 'upstream_fetch_failed', detail: String(e && e.message || e) }, 502);
  }

  // ---- 构造响应头 ----
  const resHeaders = new Headers();
  for (const [k, v] of upstream.headers) {
    if (!DROP_RES.has(k.toLowerCase())) resHeaders.set(k, v);
  }
  for (const [k, v] of Object.entries(CORS)) resHeaders.set(k, v);
  resHeaders.set('x-proxy-by', 'gh-proxy-site');
  resHeaders.set('x-proxy-cache', 'MISS');

  // ---- 异步写缓存（只缓存完整 200 且体积可控的 GET）----
  if (cacheable && upstream.status === 200) {
    const len = Number(resHeaders.get('content-length') || 0);
    if (!len || len <= MAX_CACHE_BYTES) {
      const storeHeaders = new Headers(resHeaders);
      storeHeaders.set('cache-control', `public, max-age=${CACHE_TTL}`);
      const copy = upstream.clone();
      ctx.waitUntil(
        cache.put(cacheKey, new Response(copy.body, { status: 200, headers: storeHeaders }))
          .catch(() => {})
      );
    }
  }

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: resHeaders,
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === '/health') return new Response('ok', { headers: CORS });

    const target = parseTarget(url);
    if (target) return handleProxy(request, target, env, ctx);

    // 看起来是想代理但域名不在白名单
    const raw = decodeURIComponent(url.pathname).replace(/^\/+/, '');
    if (/^https?:\/\//i.test(raw)) {
      return json({ error: 'host_not_allowed', hint: '仅允许 GitHub 相关域名' }, 403);
    }

    // 其余交给静态资源（public/ 下的页面）
    return env.ASSETS.fetch(request);
  },
};
