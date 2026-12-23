/**
 * GH-Proxy 每日统计持久化（零依赖，Node 22）
 *
 * 存储：ADMIN_DATA_DIR/stats-daily.json（与后台配置同目录，权限 0600）
 * 口径：按 Asia/Shanghai（UTC+8）自然日聚合，仅记录计数与字节数，
 *       不保存 IP、UA、URL 或仓库名；内存更新后 3 秒防抖落盘，保留最近 90 天。
 */
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const CATS = ['github', 'registry', 'npm', 'speed', 'sourceforge', 'sheet']
const STATUS = ['2xx', '3xx', '4xx', '5xx']
const SECURITY = ['hotlink', 'rate', 'busy', 'quota', 'blocked']
const KEEP_DAYS = 90
const FLUSH_DELAY = 3000
const DAY_MS = 86400e3
const TZ_OFFSET_MS = 8 * 3600e3

function dayKey(ts = Date.now()) {
  return new Date(ts + TZ_OFFSET_MS).toISOString().slice(0, 10)
}

function emptyDay(date) {
  return {
    date,
    total: 0,
    ok: 0,
    error: 0,
    bytes: 0,
    byCategory: Object.fromEntries(CATS.map((k) => [k, 0])),
    byStatus: Object.fromEntries(STATUS.map((k) => [k, 0])),
    security: Object.fromEntries(SECURITY.map((k) => [k, 0])),
  }
}

function nonNegInt(v) {
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
}

function normalizeDay(raw, date) {
  const out = emptyDay(date)
  if (!raw || typeof raw !== 'object') return out
  out.total = nonNegInt(raw.total)
  out.ok = nonNegInt(raw.ok)
  out.error = nonNegInt(raw.error)
  out.bytes = nonNegInt(raw.bytes)
  for (const k of CATS) out.byCategory[k] = nonNegInt(raw.byCategory?.[k])
  for (const k of STATUS) out.byStatus[k] = nonNegInt(raw.byStatus?.[k])
  for (const k of SECURITY) out.security[k] = nonNegInt(raw.security?.[k])
  return out
}

export function createStatsHistory(opts = {}) {
  const dataDir = opts.dataDir
    || process.env.ADMIN_DATA_DIR
    || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data')
  const file = path.join(dataDir, 'stats-daily.json')
  const log = opts.log || console
  let storageOk = true
  try { mkdirSync(dataDir, { recursive: true, mode: 0o700 }) } catch (e) {
    storageOk = false
    log.warn('[stats] 无法创建数据目录', dataDir, e.message)
  }

  const days = new Map()
  const loaded = (() => {
    try { return JSON.parse(readFileSync(file, 'utf8')) } catch { return null }
  })()
  if (loaded && Array.isArray(loaded.days)) {
    for (const d of loaded.days.slice(-KEEP_DAYS)) {
      if (d && /^\d{4}-\d{2}-\d{2}$/.test(String(d.date || ''))) {
        days.set(d.date, normalizeDay(d, d.date))
      }
    }
  }

  let dirty = false
  let timer = 0

  function prune() {
    if (days.size <= KEEP_DAYS) return
    const keys = [...days.keys()].sort()
    while (keys.length > KEEP_DAYS) days.delete(keys.shift())
  }

  function flush() {
    if (timer) { clearTimeout(timer); timer = 0 }
    if (!dirty) return
    dirty = false
    if (!storageOk) return
    try {
      prune()
      const list = [...days.keys()].sort().map((k) => days.get(k))
      const tmp = file + '.' + process.pid + '.tmp'
      writeFileSync(tmp, JSON.stringify({ v: 1, updatedAt: Date.now(), days: list }), { mode: 0o600 })
      renameSync(tmp, file)
    } catch (e) {
      log.error('[stats] 保存 stats-daily.json 失败', e.message)
    }
  }

  function schedule() {
    dirty = true
    if (timer) return
    timer = setTimeout(() => { timer = 0; flush() }, FLUSH_DELAY)
    if (typeof timer.unref === 'function') timer.unref()
  }

  function today(ts = Date.now()) {
    const key = dayKey(ts)
    let d = days.get(key)
    if (!d) { d = emptyDay(key); days.set(key, d) }
    return d
  }

  function recordStat(category, status, bytes = 0) {
    const d = today()
    const cat = CATS.includes(category) ? category : 'github'
    const code = Number(status) || 0
    d.total++
    d.byCategory[cat]++
    if (code < 400) d.ok++
    else d.error++
    if (bytes > 0) d.bytes += Math.floor(bytes)
    const bucket = `${Math.floor(code / 100)}xx`
    if (STATUS.includes(bucket)) d.byStatus[bucket]++
    schedule()
  }

  function recordSecurity(reason) {
    if (!SECURITY.includes(reason)) return
    today().security[reason]++
    schedule()
  }

  function list(count = 30) {
    const n = Math.max(1, Math.min(KEEP_DAYS, Math.floor(Number(count) || 30)))
    const now = Date.now()
    const out = []
    for (let i = n - 1; i >= 0; i--) {
      const date = dayKey(now - i * DAY_MS)
      const d = days.get(date)
      out.push(d ? JSON.parse(JSON.stringify(d)) : emptyDay(date))
    }
    return out
  }

  function exportData() {
    flush()
    return { v: 1, days: [...days.keys()].sort().map((k) => JSON.parse(JSON.stringify(days.get(k)))) }
  }

  function validateImport(data) {
    if (!data || typeof data !== 'object' || !Array.isArray(data.days)) return ['每日统计备份格式不正确']
    if (data.days.length > 400) return ['每日统计条目过多']
    for (const d of data.days) {
      if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(String(d.date || ''))) return ['每日统计包含无效日期']
    }
    return []
  }

  function importData(data) {
    const errors = validateImport(data)
    if (errors.length) return { error: errors }
    days.clear()
    for (const d of data.days) days.set(d.date, normalizeDay(d, d.date))
    prune()
    dirty = true
    flush()
    return { ok: true, days: days.size }
  }

  return {
    recordStat,
    recordSecurity,
    list,
    exportData,
    validateImport,
    importData,
    flushSync: flush,
  }
}