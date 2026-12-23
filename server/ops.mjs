/**
 * GH-Proxy 运维巡检（证书 / 磁盘 / 内存 / 每日流量告警 + 上游服务状态）
 *
 * 存储：ADMIN_DATA_DIR/ops.json（权限 0600），仅保存指标快照、告警冷却时间与上游探测结果。
 * 告警：通过 Mailgun 发送，按告警类型冷却，避免重复轰炸；节点可用性仍由 monitor.mjs 负责。
 * 状态页：publicStatus() 只输出节点、上游服务与脱敏事件，不输出磁盘/内存/证书天数等后台细节。
 */
import { mkdirSync, readFileSync, renameSync, statfsSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import tls from 'node:tls'
import { fileURLToPath } from 'node:url'

const CHECK_INTERVAL_MS = 60_000
const UPSTREAM_INTERVAL_MS = 300_000
const INITIAL_DELAY_MS = 6_000
const STATE_KEEP_MS = 30 * 86400e3

const SERVICES = [
  { id: 'github', name: 'GitHub', url: 'https://api.github.com/rate_limit' },
  { id: 'docker', name: 'Docker Hub', url: 'https://registry-1.docker.io/v2/' },
  { id: 'npm', name: 'NPM', url: 'https://registry.npmjs.org/-/ping' },
  { id: 'sourceforge', name: 'SourceForge', url: 'https://sourceforge.net/' },
  { id: 'sheets', name: 'Google Sheets', url: 'https://docs.google.com/' },
]

function envNum(name, fallback) {
  const n = Number(process.env[name])
  return Number.isFinite(n) ? n : fallback
}

function defaultConfig() {
  return {
    alertEnabled: process.env.OPS_ALERT_ENABLED !== '0',
    tlsWarnDays: envNum('OPS_TLS_WARN_DAYS', 14),
    diskWarnPercent: envNum('OPS_DISK_WARN_PERCENT', 85),
    memWarnPercent: envNum('OPS_MEM_WARN_PERCENT', 85),
    trafficWarnGB: envNum('OPS_TRAFFIC_WARN_GB', 0),
    cooldownMin: envNum('OPS_COOLDOWN_MIN', 360),
    tlsHost: String(process.env.PUBLIC_BASE_URL || 'https://gh.gpt6666.org').replace(/^https?:\/\//i, '').split('/')[0].split(':')[0],
  }
}

function readJson(file, fallback) {
  try { return JSON.parse(readFileSync(file, 'utf8')) } catch { return fallback }
}

function readText(file) {
  try { return readFileSync(file, 'utf8').trim() } catch { return '' }
}

function fmtBytes(n) {
  n = Number(n || 0)
  if (n < 1024) return n + ' B'
  const u = ['KB', 'MB', 'GB', 'TB']
  let i = -1
  do { n /= 1024; i++ } while (n >= 1024 && i < u.length - 1)
  return n.toFixed(n >= 100 ? 0 : 1) + ' ' + u[i]
}

function fmtTime(ts) {
  try {
    return new Intl.DateTimeFormat('zh-CN', {
      timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
    }).format(new Date(ts)) + '（UTC+8）'
  } catch { return new Date(ts).toISOString() }
}

function checkTls(host, timeoutMs = 8000) {
  return new Promise((resolve) => {
    if (!host) return resolve({ host: '', daysLeft: null, validTo: null, error: '未配置证书检查域名' })
    let done = false
    const finish = (v) => {
      if (done) return
      done = true
      try { socket.destroy() } catch { /* ignore */ }
      resolve(v)
    }
    const socket = tls.connect({
      host,
      port: 443,
      servername: /^\d+\.\d+\.\d+\.\d+$/.test(host) ? undefined : host,
      rejectUnauthorized: false,
      timeout: timeoutMs,
    })
    socket.once('secureConnect', () => {
      try {
        const cert = socket.getPeerCertificate()
        const exp = cert && cert.valid_to ? Date.parse(cert.valid_to) : NaN
        if (!Number.isFinite(exp)) return finish({ host, daysLeft: null, validTo: null, error: '无法解析证书到期时间' })
        const daysLeft = Math.floor((exp - Date.now()) / 86400e3)
        finish({ host, daysLeft, validTo: new Date(exp).toISOString(), error: '' })
      } catch (e) {
        finish({ host, daysLeft: null, validTo: null, error: String(e.message || e).slice(0, 160) })
      }
    })
    socket.once('timeout', () => finish({ host, daysLeft: null, validTo: null, error: `TLS 连接超时（>${timeoutMs}ms）` }))
    socket.once('error', (e) => finish({ host, daysLeft: null, validTo: null, error: String(e.message || e).slice(0, 160) }))
  })
}

function checkDisk(targetPath) {
  try {
    const s = statfsSync(targetPath)
    const bsize = Number(s.bsize) || 0
    const total = (Number(s.blocks) || 0) * bsize
    const free = (Number(s.bfree) || 0) * bsize
    const avail = (Number(s.bavail) || 0) * bsize
    const used = Math.max(0, total - free)
    const percent = total > 0 ? Math.round((used / total) * 1000) / 10 : null
    return { path: targetPath, totalBytes: total, usedBytes: used, availBytes: avail, percent, error: '' }
  } catch (e) {
    return { path: targetPath, totalBytes: 0, usedBytes: 0, availBytes: 0, percent: null, error: String(e.message || e).slice(0, 160) }
  }
}

function checkMemory() {
  try {
    // cgroup v2（容器内 mem_limit 生效时优先使用；扣除 inactive_file 估算工作集，避免 page cache 误报）
    const curRaw = readText('/sys/fs/cgroup/memory.current')
    const maxRaw = readText('/sys/fs/cgroup/memory.max')
    if (curRaw && maxRaw) {
      let current = Number(curRaw)
      const max = maxRaw === 'max' ? 0 : Number(maxRaw)
      const stat = readText('/sys/fs/cgroup/memory.stat')
      let inactiveFile = 0
      for (const line of stat.split('\n')) {
        if (line.startsWith('inactive_file ')) { inactiveFile = Number(line.split(/\s+/)[1]) || 0; break }
      }
      if (Number.isFinite(current) && Number.isFinite(max) && max > 0) {
        current = Math.max(0, current - inactiveFile)
        return {
          source: 'cgroup',
          usedBytes: current,
          limitBytes: max,
          percent: Math.round((current / max) * 1000) / 10,
          error: '',
        }
      }
    }
    // cgroup v1 兜底
    const v1Usage = readText('/sys/fs/cgroup/memory/memory.usage_in_bytes')
    const v1Limit = readText('/sys/fs/cgroup/memory/memory.limit_in_bytes')
    if (v1Usage && v1Limit) {
      const used = Number(v1Usage)
      const limit = Number(v1Limit)
      if (Number.isFinite(used) && Number.isFinite(limit) && limit > 0 && limit < 1024 ** 4) {
        return { source: 'cgroup-v1', usedBytes: used, limitBytes: limit, percent: Math.round((used / limit) * 1000) / 10, error: '' }
      }
    }
  } catch { /* fall through to host memory */ }
  const total = os.totalmem()
  const free = os.freemem()
  const used = Math.max(0, total - free)
  return {
    source: 'host',
    usedBytes: used,
    limitBytes: total,
    percent: total > 0 ? Math.round((used / total) * 1000) / 10 : null,
    error: '',
  }
}

async function probeService(svc) {
  const started = Date.now()
  try {
    const res = await fetch(svc.url, {
      method: 'GET',
      redirect: 'follow',
      cache: 'no-store',
      headers: { 'user-agent': 'gh-proxy-status/1.0', accept: '*/*' },
      signal: AbortSignal.timeout(8000),
    })
    const latencyMs = Date.now() - started
    try {
      const len = Number(res.headers.get('content-length') || 0)
      if (len && len > 20000) await res.body?.cancel()
      else await res.text()
    } catch { /* drain best effort */ }
    // 401（Docker v2）、403（GitHub 限流）等均说明上游可达；仅 5xx 视为异常
    if (res.status >= 500) return { id: svc.id, name: svc.name, ok: false, status: res.status, latencyMs, error: `HTTP ${res.status}`, checkedAt: Date.now() }
    return { id: svc.id, name: svc.name, ok: true, status: res.status, latencyMs, error: '', checkedAt: Date.now() }
  } catch (e) {
    return {
      id: svc.id, name: svc.name, ok: false, status: 0, latencyMs: Date.now() - started,
      error: e && e.name === 'TimeoutError' ? '请求超时' : String((e && e.message) || e).slice(0, 140),
      checkedAt: Date.now(),
    }
  }
}

export function createOps(opts = {}) {
  const dataDir = opts.dataDir
    || process.env.ADMIN_DATA_DIR
    || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data')
  const file = path.join(dataDir, 'ops.json')
  const log = opts.log || console
  const mailer = opts.mailer || null
  const monitor = opts.monitor || null
  const getDailyBytes = typeof opts.getDailyBytes === 'function' ? opts.getDailyBytes : () => 0
  let storageOk = true
  try { mkdirSync(dataDir, { recursive: true, mode: 0o700 }) } catch (e) {
    storageOk = false
    log.warn('[ops] 无法创建数据目录', dataDir, e.message)
  }

  let config = defaultConfig()
  let lastRunAt = null
  let metrics = {
    tls: { host: config.tlsHost, daysLeft: null, validTo: null, error: '' },
    disk: { path: dataDir, totalBytes: 0, usedBytes: 0, availBytes: 0, percent: null, error: '' },
    memory: { source: '', usedBytes: 0, limitBytes: 0, percent: null, error: '' },
    dailyBytes: 0,
  }
  let upstream = { checkedAt: null, items: SERVICES.map((s) => ({ id: s.id, name: s.name, ok: null, status: 0, latencyMs: null, error: '', checkedAt: null })) }
  let alerts = []
  let alertSince = {}
  let lastAlertSent = {}

  const saved = readJson(file, null)
  if (saved && typeof saved === 'object') {
    if (saved.metrics && typeof saved.metrics === 'object') metrics = { ...metrics, ...saved.metrics }
    if (saved.upstream && Array.isArray(saved.upstream.items)) upstream = saved.upstream
    if (saved.lastAlertSent && typeof saved.lastAlertSent === 'object') lastAlertSent = saved.lastAlertSent
    lastRunAt = Number(saved.lastRunAt) || null
  }

  let timer = 0
  let initialTimer = 0
  let running = null
  let lastUpstreamAt = Number(upstream.checkedAt) || 0

  function flush() {
    if (!storageOk) return
    try {
      const now = Date.now()
      for (const [k, ts] of Object.entries(lastAlertSent)) {
        if (!Number.isFinite(Number(ts)) || now - Number(ts) > STATE_KEEP_MS) delete lastAlertSent[k]
      }
      const tmp = file + '.' + process.pid + '.tmp'
      writeFileSync(tmp, JSON.stringify({
        v: 1, metrics, upstream, alerts, alertSince, lastAlertSent, lastRunAt, updatedAt: now,
      }, null, 2), { mode: 0o600 })
      renameSync(tmp, file)
    } catch (e) {
      log.warn('[ops] 写入 ops.json 失败', e.message)
    }
  }

  function configure(settings = {}) {
    config = {
      ...config,
      alertEnabled: settings.opsAlertEnabled !== false,
      tlsWarnDays: Math.min(60, Math.max(1, Number(settings.opsTlsWarnDays ?? config.tlsWarnDays) || 14)),
      diskWarnPercent: Math.min(99, Math.max(50, Number(settings.opsDiskWarnPercent ?? config.diskWarnPercent) || 85)),
      memWarnPercent: Math.min(99, Math.max(50, Number(settings.opsMemWarnPercent ?? config.memWarnPercent) || 85)),
      trafficWarnGB: Math.max(0, Number(settings.opsTrafficWarnGB ?? config.trafficWarnGB) || 0),
      cooldownMin: Math.min(1440, Math.max(30, Number(settings.opsCooldownMin ?? config.cooldownMin) || 360)),
    }
  }

  function evaluate() {
    const now = Date.now()
    const list = []
    const push = (id, level, title, detail) => list.push({ id, level, title, detail, active: true })
    const tls = metrics.tls || {}
    if (tls.daysLeft != null && tls.daysLeft <= config.tlsWarnDays) {
      push('tls', tls.daysLeft <= 3 ? 'critical' : 'warn', 'TLS 证书即将到期',
        `${tls.host || config.tlsHost} 证书剩余 ${tls.daysLeft} 天（到期时间 ${tls.validTo || '未知'}）`)
    } else if (tls.error) {
      push('tls_check', 'warn', 'TLS 证书检查失败', `${tls.host || config.tlsHost}：${tls.error}`)
    }
    const disk = metrics.disk || {}
    if (disk.percent != null && disk.percent >= config.diskWarnPercent) {
      push('disk', disk.percent >= 95 ? 'critical' : 'warn', '磁盘空间不足',
        `数据盘已使用 ${disk.percent}%（${fmtBytes(disk.usedBytes)} / ${fmtBytes(disk.totalBytes)}），阈值 ${config.diskWarnPercent}%`)
    }
    const mem = metrics.memory || {}
    if (mem.percent != null && mem.percent >= config.memWarnPercent) {
      push('memory', mem.percent >= 95 ? 'critical' : 'warn', '内存使用率过高',
        `容器内存已使用 ${mem.percent}%（${fmtBytes(mem.usedBytes)} / ${fmtBytes(mem.limitBytes)}），阈值 ${config.memWarnPercent}%`)
    }
    if (config.trafficWarnGB > 0) {
      const limit = config.trafficWarnGB * 1024 ** 3
      if (metrics.dailyBytes >= limit) {
        push('traffic', 'warn', '当日出站流量超过阈值',
          `今日已出站 ${fmtBytes(metrics.dailyBytes)}，已超过阈值 ${config.trafficWarnGB} GB`)
      }
    }
    for (const a of list) {
      if (!alertSince[a.id]) alertSince[a.id] = now
      a.since = alertSince[a.id]
      a.lastSentAt = lastAlertSent[a.id] || null
    }
    for (const k of Object.keys(alertSince)) if (!list.some((a) => a.id === k)) delete alertSince[k]
    alerts = list
  }

  function dueAlerts() {
    if (!config.alertEnabled || !mailer || !mailer.ready()) return []
    const now = Date.now()
    const cool = config.cooldownMin * 60e3
    return alerts.filter((a) => !lastAlertSent[a.id] || now - Number(lastAlertSent[a.id]) >= cool)
  }

  async function runUpstreamChecks() {
    const items = await Promise.all(SERVICES.map((s) => probeService(s)))
    upstream = { checkedAt: Date.now(), items }
    lastUpstreamAt = upstream.checkedAt
  }

  async function runNow({ forceUpstream = false } = {}) {
    if (running) return running
    running = (async () => {
      try {
        const tlsRes = await checkTls(config.tlsHost)
        const diskRes = checkDisk(dataDir)
        const memRes = checkMemory()
        metrics = {
          tls: tlsRes,
          disk: diskRes,
          memory: memRes,
          dailyBytes: Math.max(0, Number(getDailyBytes()) || 0),
        }
        lastRunAt = Date.now()
        evaluate()
        if (forceUpstream || !lastUpstreamAt || lastRunAt - lastUpstreamAt >= UPSTREAM_INTERVAL_MS) {
          await runUpstreamChecks()
        }
        const due = dueAlerts()
        if (due.length) {
          const ts = Date.now()
          for (const a of due) lastAlertSent[a.id] = ts
          evaluate()
          try {
            void mailer.notifyOpsAlert({ alerts: due, at: ts })
          } catch { /* mailer logs internally */ }
        }
        flush()
        return snapshot()
      } finally {
        running = null
      }
    })()
    return running
  }

  function reschedule() {
    if (timer) { clearInterval(timer); timer = 0 }
    if (initialTimer) { clearTimeout(initialTimer); initialTimer = 0 }
    initialTimer = setTimeout(() => { initialTimer = 0; void runNow() }, INITIAL_DELAY_MS)
    if (typeof initialTimer.unref === 'function') initialTimer.unref()
    timer = setInterval(() => { void runNow() }, CHECK_INTERVAL_MS)
    if (typeof timer.unref === 'function') timer.unref()
  }

  function snapshot() {
    return {
      checkedAt: lastRunAt,
      metrics: JSON.parse(JSON.stringify(metrics)),
      alerts: alerts.map((a) => ({ ...a })),
      upstream: JSON.parse(JSON.stringify(upstream)),
      config: { ...config },
    }
  }

  function publicStatus() {
    const ms = monitor ? monitor.snapshot() : { nodes: [], events: [] }
    const nodes = (ms.nodes || []).filter((n) => n.enabled !== false).map((n) => {
      const s = n.state || {}
      const checks = Number(s.checks) || 0
      const ok = Number(s.ok) || 0
      return {
        id: n.id,
        name: n.name,
        status: s.status === 'up' || s.status === 'down' ? s.status : 'unknown',
        latencyMs: s.latencyMs != null && Number.isFinite(Number(s.latencyMs)) ? Number(s.latencyMs) : null,
        lastCheckAt: Number(s.lastCheckAt) || null,
        availability: checks > 0 ? Math.round((ok / checks) * 1000) / 10 : null,
        samples: Array.isArray(s.samples) ? s.samples.slice(-30).map((x) => ({
          t: Number(x.t) || 0,
          ok: !!x.ok,
          ms: x.ms != null && Number.isFinite(Number(x.ms)) ? Number(x.ms) : null,
        })) : [],
      }
    })
    const services = upstream.items.map((s) => ({
      id: s.id,
      name: s.name,
      status: s.ok === true ? 'up' : s.ok === false ? 'down' : 'unknown',
      latencyMs: s.latencyMs != null && Number.isFinite(Number(s.latencyMs)) ? Number(s.latencyMs) : null,
      checkedAt: Number(s.checkedAt) || null,
    }))
    const active = nodes.filter((n) => n.status !== 'unknown')
    const downNodes = nodes.filter((n) => n.status === 'down')
    const knownServices = services.filter((s) => s.status !== 'unknown')
    const downServices = knownServices.filter((s) => s.status === 'down')
    let overall = 'operational'
    if (active.length && downNodes.length === active.length && downNodes.length > 0) overall = 'down'
    else if (downNodes.length > 0 || downServices.length > 0) overall = 'degraded'
    else if (!nodes.some((n) => n.status !== 'unknown') && !knownServices.length) overall = 'unknown'
    const events = (ms.events || []).slice(0, 12).map((e) => ({
      t: Number(e.t) || 0,
      nodeId: String(e.nodeId || ''),
      nodeName: String(e.nodeName || ''),
      type: e.type === 'up' ? 'up' : 'down',
      latencyMs: e.latencyMs != null && Number.isFinite(Number(e.latencyMs)) ? Number(e.latencyMs) : null,
    }))
    return {
      generatedAt: Date.now(),
      overall,
      nodes,
      services,
      events,
      upstreamCheckedAt: Number(upstream.checkedAt) || null,
    }
  }

  return {
    configure,
    start: reschedule,
    stop() {
      if (timer) { clearInterval(timer); timer = 0 }
      if (initialTimer) { clearTimeout(initialTimer); initialTimer = 0 }
      flush()
    },
    runNow,
    snapshot,
    publicStatus,
  }
}
