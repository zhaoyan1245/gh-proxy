/**
 * GH-Proxy 节点自动巡检 + 异常/恢复邮件告警（零依赖，Node 22）
 *
 * 存储：ADMIN_DATA_DIR/monitor.json（权限 0600）
 * 行为：
 *   - 按固定间隔请求各节点 /health（默认 5 分钟，可后台调整 60–3600 秒）
 *   - 连续失败达到阈值才判定为 down，避免瞬时抖动误报；状态切换时调用 mailer.notifyNodeStatus
 *   - 首次探测只记录状态不发邮件；恢复时按配置发送恢复通知
 *   - 仅保存状态、延迟、错误摘要与最近 60 次探测结果，不保存访客信息
 */
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const MAX_EVENTS = 80
const MAX_SAMPLES = 60
const FLUSH_DELAY = 1500

function envNum(name, fallback) {
  const n = Number(process.env[name])
  return Number.isFinite(n) ? n : fallback
}

function defaultConfig() {
  return {
    enabled: process.env.MONITOR_ENABLED !== '0',
    intervalSec: envNum('MONITOR_INTERVAL_SEC', 300),
    timeoutMs: envNum('MONITOR_TIMEOUT_MS', 8000),
    failureThreshold: envNum('MONITOR_FAIL_THRESHOLD', 2),
    recoveryNotify: true,
    nodes: [
      {
        id: 'main',
        name: '主站 VPS',
        url: String(process.env.MONITOR_MAIN_URL || 'https://gh.gpt6666.org/health'),
        enabled: true,
      },
      {
        id: 'edge',
        name: 'CF 边缘',
        url: String(process.env.MONITOR_EDGE_URL || 'https://cf-proxy.gpt6666.org/health'),
        enabled: true,
      },
    ],
  }
}

function normalizeConfig(input) {
  const src = input && typeof input === 'object' ? input : {}
  const base = defaultConfig()
  const errors = []
  const intIn = (v, min, max, label, fallback) => {
    const n = Number(v)
    if (!Number.isFinite(n) || !Number.isInteger(n) || n < min || n > max) {
      errors.push(`${label}需为 ${min}–${max} 的整数`)
      return fallback
    }
    return n
  }
  const out = {
    enabled: typeof src.enabled === 'boolean' ? src.enabled : base.enabled,
    intervalSec: src.intervalSec === undefined ? base.intervalSec : intIn(src.intervalSec, 60, 3600, '巡检间隔', base.intervalSec),
    timeoutMs: src.timeoutMs === undefined ? base.timeoutMs : intIn(src.timeoutMs, 2000, 20000, '请求超时', base.timeoutMs),
    failureThreshold: src.failureThreshold === undefined ? base.failureThreshold : intIn(src.failureThreshold, 1, 5, '失败阈值', base.failureThreshold),
    recoveryNotify: typeof src.recoveryNotify === 'boolean' ? src.recoveryNotify : base.recoveryNotify,
    nodes: [],
  }
  const nodes = Array.isArray(src.nodes) ? src.nodes : base.nodes
  if (!Array.isArray(nodes) || !nodes.length) errors.push('至少需要配置一个巡检节点')
  if (nodes.length > 6) errors.push('巡检节点最多 6 个')
  const seen = new Set()
  ;(nodes || []).slice(0, 6).forEach((raw, i) => {
    const n = raw && typeof raw === 'object' ? raw : {}
    const id = String(n.id || '').trim().toLowerCase()
    if (!/^[a-z0-9_-]{1,24}$/.test(id)) errors.push(`第 ${i + 1} 个节点 id 格式不正确`)
    else if (seen.has(id)) errors.push(`节点 id 重复：${id}`)
    else seen.add(id)
    const name = String(n.name || '').trim().slice(0, 40)
    if (!name) errors.push(`第 ${i + 1} 个节点名称不能为空`)
    let url = String(n.url || '').trim()
    try {
      const u = new URL(url)
      if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error('protocol')
      url = u.toString()
    } catch {
      errors.push(`第 ${i + 1} 个节点地址需为有效的 http(s):// URL`)
      url = ''
    }
    if (url.length > 500) errors.push(`第 ${i + 1} 个节点地址过长`)
    out.nodes.push({ id, name, url: url.slice(0, 500), enabled: n.enabled !== false })
  })
  return { errors, config: out }
}

function emptyState() {
  return {
    status: 'unknown', // unknown | up | down
    latencyMs: null,
    lastCheckAt: null,
    lastOkAt: null,
    lastFailAt: null,
    error: '',
    consecutiveFail: 0,
    checks: 0,
    ok: 0,
    samples: [],
  }
}

export function createMonitor(opts = {}) {
  const dataDir = opts.dataDir
    || process.env.ADMIN_DATA_DIR
    || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data')
  const file = path.join(dataDir, 'monitor.json')
  const log = opts.log || console
  const mailer = opts.mailer || null
  let storageOk = true
  try { mkdirSync(dataDir, { recursive: true, mode: 0o700 }) } catch (e) {
    storageOk = false
    log.warn('[monitor] 无法创建数据目录', dataDir, e.message)
  }

  let config = defaultConfig()
  const state = {}
  let events = []
  let lastRunAt = null
  let updatedAt = null
  try {
    const raw = JSON.parse(readFileSync(file, 'utf8'))
    if (raw && raw.config) {
      const res = normalizeConfig(raw.config)
      if (!res.errors.length) config = res.config
    }
    if (raw && raw.state && typeof raw.state === 'object') {
      for (const node of config.nodes) {
        const s = raw.state[node.id]
        if (s && typeof s === 'object') {
          state[node.id] = {
            ...emptyState(),
            status: s.status === 'up' || s.status === 'down' ? s.status : 'unknown',
            latencyMs: Number.isFinite(Number(s.latencyMs)) ? Number(s.latencyMs) : null,
            lastCheckAt: Number(s.lastCheckAt) || null,
            lastOkAt: Number(s.lastOkAt) || null,
            lastFailAt: Number(s.lastFailAt) || null,
            error: String(s.error || '').slice(0, 200),
            consecutiveFail: Math.max(0, Math.floor(Number(s.consecutiveFail) || 0)),
            checks: Math.max(0, Math.floor(Number(s.checks) || 0)),
            ok: Math.max(0, Math.floor(Number(s.ok) || 0)),
            samples: Array.isArray(s.samples) ? s.samples.slice(-MAX_SAMPLES).map((x) => ({
              t: Number(x?.t) || 0, ok: !!x?.ok, ms: Number.isFinite(Number(x?.ms)) ? Number(x.ms) : null,
            })) : [],
          }
        }
      }
    }
    if (raw && Array.isArray(raw.events)) {
      events = raw.events.slice(-MAX_EVENTS).map((e) => ({
        t: Number(e?.t) || 0,
        nodeId: String(e?.nodeId || ''),
        nodeName: String(e?.nodeName || ''),
        type: e?.type === 'up' ? 'up' : 'down',
        latencyMs: Number.isFinite(Number(e?.latencyMs)) ? Number(e.latencyMs) : null,
        error: String(e?.error || '').slice(0, 200),
      }))
    }
    lastRunAt = Number(raw?.lastRunAt) || null
    updatedAt = Number(raw?.updatedAt) || null
  } catch { /* first run */ }

  function getState(id) {
    if (!state[id]) state[id] = emptyState()
    return state[id]
  }

  let timer = 0
  let initialTimer = 0
  let dirty = false
  let flushTimer = 0
  let running = false

  function flush() {
    if (flushTimer) { clearTimeout(flushTimer); flushTimer = 0 }
    if (!dirty) return
    dirty = false
    if (!storageOk) return
    try {
      const tmp = file + '.' + process.pid + '.tmp'
      const now = Date.now()
      writeFileSync(tmp, JSON.stringify({
        v: 1, config, state, events, lastRunAt, updatedAt: now,
      }, null, 2), { mode: 0o600 })
      renameSync(tmp, file)
      updatedAt = now
    } catch (e) {
      log.error('[monitor] 保存 monitor.json 失败', e.message)
    }
  }

  function scheduleFlush() {
    dirty = true
    if (flushTimer) return
    flushTimer = setTimeout(() => { flushTimer = 0; flush() }, FLUSH_DELAY)
    if (typeof flushTimer.unref === 'function') flushTimer.unref()
  }

  async function checkUrl(url, timeoutMs) {
    const started = Date.now()
    try {
      const res = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        cache: 'no-store',
        headers: { 'user-agent': 'gh-proxy-monitor/1.0', accept: '*/*' },
        signal: AbortSignal.timeout(timeoutMs),
      })
      const latencyMs = Date.now() - started
      try { await res.arrayBuffer() } catch { /* drain body */ }
      if (!res.ok) return { ok: false, latencyMs, error: `HTTP ${res.status}` }
      return { ok: true, latencyMs, error: '' }
    } catch (e) {
      const latencyMs = Date.now() - started
      const msg = e && (e.name === 'TimeoutError' || e.name === 'AbortError')
        ? `请求超时（>${timeoutMs}ms）`
        : String((e && e.message) || e).slice(0, 160)
      return { ok: false, latencyMs, error: msg }
    }
  }

  async function probeNode(node) {
    const st = getState(node.id)
    const now = Date.now()
    const res = await checkUrl(node.url, config.timeoutMs)
    st.checks++
    st.lastCheckAt = now
    st.latencyMs = res.latencyMs
    let transition = null

    if (res.ok) {
      st.ok++
      st.lastOkAt = now
      st.error = ''
      st.consecutiveFail = 0
      if (st.status !== 'up') {
        const wasDown = st.status === 'down'
        st.status = 'up'
        if (wasDown) transition = 'up'
      }
    } else {
      st.lastFailAt = now
      st.error = res.error
      st.consecutiveFail++
      if (st.status !== 'down' && st.consecutiveFail >= config.failureThreshold) {
        st.status = 'down'
        transition = 'down'
      }
    }

    st.samples.push({ t: now, ok: res.ok, ms: res.latencyMs })
    if (st.samples.length > MAX_SAMPLES) st.samples = st.samples.slice(-MAX_SAMPLES)

    if (transition) {
      const ev = {
        t: now,
        nodeId: node.id,
        nodeName: node.name,
        type: transition,
        latencyMs: res.latencyMs,
        error: transition === 'down' ? res.error : '',
      }
      events.push(ev)
      if (events.length > MAX_EVENTS) events = events.slice(-MAX_EVENTS)
      if (transition === 'down' || config.recoveryNotify) {
        try {
          mailer?.notifyNodeStatus({
            nodeName: node.name,
            url: node.url,
            up: transition === 'up',
            latencyMs: res.latencyMs,
            error: res.error,
            at: now,
            consecutiveFail: st.consecutiveFail,
          })
        } catch { /* mailer fires async; ignore */ }
      }
    }
    return { node, ...res, status: st.status, transition }
  }

  async function runAll() {
    if (running) return snapshot()
    running = true
    try {
      const targets = config.nodes.filter((n) => n.enabled)
      await Promise.all(targets.map((n) => probeNode(n).catch((e) => {
        log.warn('[monitor] 探测异常', n.id, e && e.message)
      })))
      lastRunAt = Date.now()
      dirty = true
      flush()
    } finally {
      running = false
    }
    return snapshot()
  }

  function reschedule() {
    if (timer) { clearInterval(timer); timer = 0 }
    if (initialTimer) { clearTimeout(initialTimer); initialTimer = 0 }
    if (!config.enabled) return
    initialTimer = setTimeout(() => {
      initialTimer = 0
      void runAll()
    }, 4000)
    if (typeof initialTimer.unref === 'function') initialTimer.unref()
    timer = setInterval(() => { void runAll() }, config.intervalSec * 1000)
    if (typeof timer.unref === 'function') timer.unref()
  }

  function snapshot() {
    const nodes = config.nodes.map((n) => {
      const s = getState(n.id)
      return { ...n, state: { ...s, samples: [...s.samples] } }
    })
    return {
      config: { ...config, nodes: config.nodes.map((n) => ({ ...n })) },
      nodes,
      events: [...events].reverse().slice(0, 50),
      running,
      lastRunAt,
      updatedAt,
    }
  }

  function saveConfig(input) {
    const { errors, config: next } = normalizeConfig(input)
    if (errors.length) return { error: errors }
    config = next
    for (const n of config.nodes) getState(n.id)
    dirty = true
    flush()
    reschedule()
    return { config: { ...config, nodes: config.nodes.map((n) => ({ ...n })) } }
  }

  function exportData() {
    flush()
    return {
      config: JSON.parse(JSON.stringify(config)),
      state: JSON.parse(JSON.stringify(state)),
      events: JSON.parse(JSON.stringify(events)),
    }
  }

  function validateImport(data) {
    if (!data || typeof data !== 'object' || !data.config) return ['节点监控备份格式不正确']
    return normalizeConfig(data.config).errors
  }

  function importData(data) {
    const errors = validateImport(data)
    if (errors.length) return { error: errors }
    config = normalizeConfig(data.config).config
    for (const k of Object.keys(state)) delete state[k]
    for (const n of config.nodes) {
      const s = data.state && data.state[n.id]
      state[n.id] = {
        ...emptyState(),
        ...(s && typeof s === 'object' ? {
          status: s.status === 'up' || s.status === 'down' ? s.status : 'unknown',
          latencyMs: Number.isFinite(Number(s.latencyMs)) ? Number(s.latencyMs) : null,
          lastCheckAt: Number(s.lastCheckAt) || null,
          lastOkAt: Number(s.lastOkAt) || null,
          lastFailAt: Number(s.lastFailAt) || null,
          error: String(s.error || '').slice(0, 200),
          consecutiveFail: Math.max(0, Math.floor(Number(s.consecutiveFail) || 0)),
          checks: Math.max(0, Math.floor(Number(s.checks) || 0)),
          ok: Math.max(0, Math.floor(Number(s.ok) || 0)),
          samples: Array.isArray(s.samples) ? s.samples.slice(-MAX_SAMPLES).map((x) => ({
            t: Number(x?.t) || 0, ok: !!x?.ok, ms: Number.isFinite(Number(x?.ms)) ? Number(x.ms) : null,
          })) : [],
        } : {}),
      }
    }
    events = Array.isArray(data.events) ? data.events.slice(-MAX_EVENTS).map((e) => ({
      t: Number(e?.t) || 0,
      nodeId: String(e?.nodeId || ''),
      nodeName: String(e?.nodeName || ''),
      type: e?.type === 'up' ? 'up' : 'down',
      latencyMs: Number.isFinite(Number(e?.latencyMs)) ? Number(e.latencyMs) : null,
      error: String(e?.error || '').slice(0, 200),
    })) : []
    lastRunAt = Number(data.lastRunAt) || null
    dirty = true
    flush()
    reschedule()
    return { ok: true }
  }

  return {
    start: reschedule,
    stop() {
      if (timer) { clearInterval(timer); timer = 0 }
      if (initialTimer) { clearTimeout(initialTimer); initialTimer = 0 }
      flush()
    },
    snapshot,
    runAll,
    saveConfig,
    exportData,
    validateImport,
    importData,
    flushSync: flush,
  }
}