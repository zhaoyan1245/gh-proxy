/**
 * GH-Proxy 管理后台（零依赖，Node 22）
 *
 * 数据目录 ADMIN_DATA_DIR（容器内 /app/data，宿主机 bind mount）：
 *   admin.json    管理员账号（scrypt 加盐哈希，不存明文）
 *   settings.json 运行时配置（限流阈值 / 防盗链 / IP 名单等，保存后热生效）
 *   audit.json    管理员操作审计（最多保留 200 条）
 *
 * 安全约定：
 *   - 会话令牌仅存内存，Cookie 为 HttpOnly + SameSite=Strict（HTTPS 下追加 Secure）
 *   - 所有写请求必须携带 x-admin-csrf（与会话绑定的随机串），且不返回任何 CORS 头
 *   - 登录失败按来源 IP 计数，连续失败 5 次锁定 15 分钟
 *   - 不记录管理员操作 IP、不记录密码明文
 */
import { createHash, randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { isIP } from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { isValidEmail, parseRecipients } from './mail.mjs'
import { generateRecoveryCodes, generateTotpSecret, hashRecoveryCode, otpauthUrl, verifyTotp } from './totp.mjs'

const COOKIE_NAME = 'gh_admin'
const MAX_AUDIT = 200
const LOGIN_WINDOW_MS = 10 * 60e3
const LOGIN_LOCK_MS = 15 * 60e3
const LOGIN_MAX_FAIL = 5
const PASSWORD_RESET_TTL_MS = 10 * 60e3
const PASSWORD_RESET_COOLDOWN_MS = 60e3
const PASSWORD_RESET_MAX_ATTEMPTS = 5
const RESET_REQ_WINDOW_MS = 15 * 60e3
const RESET_REQ_MAX = 5
const RESET_FAIL_WINDOW_MS = 15 * 60e3
const RESET_FAIL_MAX = 10
const SCRYPT_KEYLEN = 64
const SCRYPT_OPTS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }

const RATE_KEYS = ['api', 'registry', 'npm', 'speed', 'download', 'static']
const MAX_LIST = 500
const BACKUP_NAME_RE = /^(auto|manual)-\d{8}-\d{6}\.json$/
const MAX_MANUAL_BACKUPS = 30
const TZ_OFFSET_MS = 8 * 3600e3

function envInt(name, fallback, min, max) {
  const raw = process.env[name]
  const n = raw === undefined || raw === '' ? fallback : Number(raw)
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.floor(n))) : fallback
}

function envFloat(name, fallback, min, max) {
  const raw = process.env[name]
  const n = raw === undefined || raw === '' ? fallback : Number(raw)
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback
}

function scrypt(password, salt) {
  return scryptSync(String(password), Buffer.from(salt, 'hex'), SCRYPT_KEYLEN, SCRYPT_OPTS)
}

function safeEqual(a, b) {
  const x = Buffer.from(String(a))
  const y = Buffer.from(String(b))
  if (x.length !== y.length) return false
  return timingSafeEqual(x, y)
}

function readJson(file, fallback) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return fallback
  }
}

function writeJson(file, obj) {
  const tmp = file + '.' + process.pid + '.tmp'
  writeFileSync(tmp, JSON.stringify(obj, null, 2), { mode: 0o600 })
  renameSync(tmp, file)
}

function parseCookies(req) {
  const out = {}
  const raw = String(req.headers.cookie || '')
  for (const part of raw.split(';')) {
    const i = part.indexOf('=')
    if (i < 0) continue
    const k = part.slice(0, i).trim()
    if (k) out[k] = decodeURIComponent(part.slice(i + 1).trim())
  }
  return out
}

function readBody(req, limit = 64 * 1024) {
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

function send(res, status, obj, headers = {}) {
  const body = JSON.stringify(obj)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'strict-origin-when-cross-origin',
    'x-frame-options': 'DENY',
    ...headers,
  })
  res.end(body)
}

function clone(v) {
  return JSON.parse(JSON.stringify(v))
}

export function createAdmin(ctx) {
  const { SEC, stats, statsSnapshot, mailer, ads, announcement, monitor, statsHistory, ops } = ctx
  const dataDir = process.env.ADMIN_DATA_DIR
    || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data')
  const adminFile = path.join(dataDir, 'admin.json')
  const settingsFile = path.join(dataDir, 'settings.json')
  const auditFile = path.join(dataDir, 'audit.json')
  const sessionTtlMs = Math.max(0.5, Number(process.env.ADMIN_SESSION_TTL_HOURS || 8) || 8) * 3600e3

  let storageOk = true
  try {
    mkdirSync(dataDir, { recursive: true, mode: 0o700 })
  } catch (e) {
    storageOk = false
    console.error('[admin] 无法创建数据目录', dataDir, e.message)
  }

  // ---------- 管理员账号（首次启动用环境变量初始化，之后以 admin.json 为准） ----------
  let credential = readJson(adminFile, null)
  let credentialReady = !!(credential && credential.username && credential.salt && credential.hash)
  if (!credentialReady && storageOk) {
    const envUser = String(process.env.ADMIN_USERNAME || '').trim()
    const envPass = String(process.env.ADMIN_PASSWORD || '')
    if (envUser && envPass) {
      const salt = randomBytes(16).toString('hex')
      credential = {
        v: 1,
        username: envUser,
        salt,
        hash: scrypt(envPass, salt).toString('hex'),
        updatedAt: Date.now(),
      }
      try {
        writeJson(adminFile, credential)
        credentialReady = true
      } catch (e) {
        console.error('[admin] 初始化管理员账号失败', e.message)
      }
    }
  }
  if (!credentialReady) {
    console.warn('[admin] 管理员账号未初始化：请在环境变量设置 ADMIN_USERNAME / ADMIN_PASSWORD 后重启')
  }

  // ---------- 配置：环境变量默认值 + settings.json 覆盖 ----------
  function envDefaults() {
    return {
      securityEnabled: !!SEC.enabled,
      hotlinkEnabled: !!SEC.hotlink,
      hotlinkMode: SEC.hotlinkMode === 'log' ? 'log' : 'block',
      hotlinkAllow: [...SEC.hotlinkAllow],
      ratePerMin: Object.fromEntries(RATE_KEYS.map((k) => [k, Number(SEC.ratePerMin[k]) || 0])),
      burstFactor: Number(SEC.burstFactor) || 1.5,
      maxConnPerIp: Number(SEC.maxConnPerIp) || 24,
      maxGlobalStreams: Number(SEC.maxGlobalStreams) || 256,
      dailyBytesPerIp: Number(SEC.dailyBytesPerIp) || 0,
      whitelistIps: [...SEC.whitelist],
      blockedIps: SEC.blocked ? [...SEC.blocked] : [],
      ...(mailer ? mailer.envSettings() : {
        notifyEnabled: false,
        notifyTo: [],
        notifyLogin: true,
        notifyPassword: true,
        notifySecurity: true,
        notifyMonitor: true,
        notifyOps: true,
        notifySecurityThreshold: 30,
      }),
      backupEnabled: process.env.BACKUP_ENABLED !== '0',
      backupHour: envInt('BACKUP_HOUR', 3, 0, 23),
      backupKeep: envInt('BACKUP_KEEP', 14, 3, 60),
      opsAlertEnabled: process.env.OPS_ALERT_ENABLED !== '0',
      opsTlsWarnDays: envInt('OPS_TLS_WARN_DAYS', 14, 1, 60),
      opsDiskWarnPercent: envInt('OPS_DISK_WARN_PERCENT', 85, 50, 99),
      opsMemWarnPercent: envInt('OPS_MEM_WARN_PERCENT', 85, 50, 99),
      opsTrafficWarnGB: envFloat('OPS_TRAFFIC_WARN_GB', 0, 0, 100000),
      opsCooldownMin: envInt('OPS_COOLDOWN_MIN', 360, 30, 1440),
    }
  }
  const defaults = envDefaults()

  function validateSettings(input) {
    const errors = []
    const src = input && typeof input === 'object' ? input : {}
    const out = clone(defaults)
    const bool = (k, label) => {
      if (typeof src[k] === 'boolean') out[k] = src[k]
      else if (src[k] !== undefined) errors.push(label + ' 必须是布尔值')
    }
    bool('securityEnabled', '安全防护总开关')
    bool('hotlinkEnabled', '防盗链开关')

    if (src.hotlinkMode !== undefined) {
      if (src.hotlinkMode === 'block' || src.hotlinkMode === 'log') out.hotlinkMode = src.hotlinkMode
      else errors.push('防盗链模式只能是 block 或 log')
    }

    const intIn = (v, min, max) => {
      const n = Number(v)
      return Number.isFinite(n) && Number.isInteger(n) && n >= min && n <= max ? n : null
    }

    if (src.hotlinkAllow !== undefined) {
      if (!Array.isArray(src.hotlinkAllow)) errors.push('防盗链白名单必须是数组')
      else {
        const list = []
        for (const raw of src.hotlinkAllow) {
          const d = String(raw || '').trim().toLowerCase()
          if (!d) continue
          if (!/^\.?[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(d) || d.length > 253) {
            errors.push('防盗链域名格式不正确：' + d.slice(0, 60))
            continue
          }
          if (!list.includes(d)) list.push(d)
        }
        if (list.length > MAX_LIST) errors.push('防盗链域名数量超过 ' + MAX_LIST)
        out.hotlinkAllow = list.slice(0, MAX_LIST)
      }
    }

    if (src.ratePerMin !== undefined) {
      if (!src.ratePerMin || typeof src.ratePerMin !== 'object') errors.push('速率限制格式不正确')
      else {
        const r = {}
        for (const k of RATE_KEYS) {
          const n = intIn(src.ratePerMin[k], 0, 1000000)
          if (n === null) errors.push(`速率限制 ${k} 需为 0–1000000 的整数（0 表示关闭）`)
          else r[k] = n
        }
        out.ratePerMin = { ...out.ratePerMin, ...r }
      }
    }

    if (src.burstFactor !== undefined) {
      const n = Number(src.burstFactor)
      if (!Number.isFinite(n) || n < 1 || n > 10) errors.push('突发系数需在 1–10 之间')
      else out.burstFactor = Math.round(n * 100) / 100
    }
    if (src.maxConnPerIp !== undefined) {
      const n = intIn(src.maxConnPerIp, 1, 10000)
      if (n === null) errors.push('单 IP 并发上限需为 1–10000 的整数')
      else out.maxConnPerIp = n
    }
    if (src.maxGlobalStreams !== undefined) {
      const n = intIn(src.maxGlobalStreams, 1, 100000)
      if (n === null) errors.push('全局并发上限需为 1–100000 的整数')
      else out.maxGlobalStreams = n
    }
    if (src.dailyBytesPerIp !== undefined) {
      const n = Number(src.dailyBytesPerIp)
      if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) errors.push('单 IP 每日流量上限需为非负整数（字节，0 表示关闭）')
      else out.dailyBytesPerIp = n
    }

    const ipList = (key, label) => {
      if (src[key] === undefined) return
      if (!Array.isArray(src[key])) { errors.push(label + '必须是数组'); return }
      const list = []
      for (const raw of src[key]) {
        const ip = ctx.normalizeIp(raw)
        if (!ip) continue
        if (isIP(ip) === 0) { errors.push(`${label}包含无效 IP：${String(raw).slice(0, 48)}`); continue }
        if (!list.includes(ip)) list.push(ip)
      }
      if (list.length > MAX_LIST) errors.push(`${label}数量超过 ${MAX_LIST}`)
      out[key] = list.slice(0, MAX_LIST)
    }
    ipList('whitelistIps', '白名单 IP ')
    ipList('blockedIps', '黑名单 IP ')

    bool('notifyEnabled', '邮件通知总开关')
    bool('notifyLogin', '登录提醒开关')
    bool('notifyPassword', '修改密码提醒开关')
    bool('notifySecurity', '安全告警开关')
    bool('notifyMonitor', '节点监控通知开关')
    bool('notifyOps', '运维告警邮件开关')
    bool('backupEnabled', '自动备份开关')
    bool('opsAlertEnabled', '运维告警开关')
    const intSetting = (k, label, min, max) => {
      if (src[k] === undefined) return
      const n = intIn(src[k], min, max)
      if (n === null) errors.push(`${label}需为 ${min}–${max} 的整数`)
      else out[k] = n
    }
    intSetting('backupHour', '自动备份时间', 0, 23)
    intSetting('backupKeep', '自动备份保留份数', 3, 60)
    intSetting('opsTlsWarnDays', '证书到期告警天数', 1, 60)
    intSetting('opsDiskWarnPercent', '磁盘告警阈值', 50, 99)
    intSetting('opsMemWarnPercent', '内存告警阈值', 50, 99)
    intSetting('opsCooldownMin', '告警冷却时间（分钟）', 30, 1440)
    if (src.opsTrafficWarnGB !== undefined) {
      const n = Number(src.opsTrafficWarnGB)
      if (!Number.isFinite(n) || n < 0 || n > 100000) errors.push('每日流量告警阈值需在 0–100000 GB 之间（0 表示关闭）')
      else out.opsTrafficWarnGB = Math.round(n * 100) / 100
    }
    if (src.notifyTo !== undefined) {
      const rawList = Array.isArray(src.notifyTo)
        ? src.notifyTo
        : String(src.notifyTo || '').split(/[\s,;]+/)
      const list = []
      for (const raw of rawList) {
        const addr = String(raw || '').trim()
        if (!addr) continue
        if (!isValidEmail(addr)) {
          errors.push('通知收件邮箱格式不正确：' + addr.slice(0, 80))
          continue
        }
        if (!list.includes(addr)) list.push(addr)
      }
      if (list.length > 10) errors.push('通知收件邮箱最多 10 个')
      out.notifyTo = list.slice(0, 10)
    }

    return { errors, settings: out }
  }

  function applySettings(s) {
    SEC.enabled = !!s.securityEnabled
    SEC.hotlink = !!s.hotlinkEnabled
    SEC.hotlinkMode = s.hotlinkMode === 'log' ? 'log' : 'block'
    SEC.hotlinkAllow = new Set(s.hotlinkAllow)
    SEC.ratePerMin = { ...s.ratePerMin }
    SEC.burstFactor = s.burstFactor
    SEC.maxConnPerIp = s.maxConnPerIp
    SEC.maxGlobalStreams = s.maxGlobalStreams
    SEC.dailyBytesPerIp = s.dailyBytesPerIp
    SEC.whitelist = new Set(s.whitelistIps)
    SEC.blocked = new Set(s.blockedIps)
    if (mailer) {
      mailer.updatePrefs({
        enabled: !!s.notifyEnabled,
        to: s.notifyTo || [],
        login: s.notifyLogin !== false,
        password: s.notifyPassword !== false,
        security: s.notifySecurity !== false,
        monitor: s.notifyMonitor !== false,
        ops: s.notifyOps !== false,
      })
    }
    if (ops) ops.configure(s)
  }

  let currentSettings = clone(defaults)
  const persisted = readJson(settingsFile, null)
  if (persisted && persisted.settings) {
    const { errors, settings } = validateSettings(persisted.settings)
    if (!errors.length) currentSettings = settings
    else console.warn('[admin] settings.json 校验未通过，已回退环境默认值', errors.join('；'))
  }
  applySettings(currentSettings)

  function saveSettings(next, user) {
    applySettings(next)
    currentSettings = clone(next)
    if (storageOk) {
      try {
        writeJson(settingsFile, { v: 1, settings: currentSettings, updatedAt: Date.now(), updatedBy: user })
      } catch (e) {
        console.error('[admin] 保存 settings.json 失败', e.message)
        return '配置文件写入失败，当前配置仅本次进程生效'
      }
    }
    return ''
  }

  // ---------- 审计日志 ----------
  let audit = []
  const auditLoaded = readJson(auditFile, null)
  if (auditLoaded && Array.isArray(auditLoaded.items)) audit = auditLoaded.items.slice(-MAX_AUDIT)
  function addAudit(user, action, detail = '') {
    const item = { t: Date.now(), user: String(user || ''), action: String(action || ''), detail: String(detail || '').slice(0, 500) }
    audit.push(item)
    if (audit.length > MAX_AUDIT) audit = audit.slice(-MAX_AUDIT)
    if (storageOk) {
      try {
        writeJson(auditFile, { v: 1, items: audit })
      } catch (e) {
        console.error('[admin] 保存 audit.json 失败', e.message)
      }
    }
  }

  // ---------- 自动备份 / 手动备份文件 ----------
  const backupsDir = path.join(dataDir, 'backups')
  try { mkdirSync(backupsDir, { recursive: true, mode: 0o700 }) } catch { /* 首次写入时再报错 */ }
  let backupRunning = false
  let backupFailDay = ''

  function cnDay(ts = Date.now()) {
    return new Date(ts + TZ_OFFSET_MS).toISOString().slice(0, 10).replace(/-/g, '')
  }
  function cnHour(ts = Date.now()) {
    return new Date(ts + TZ_OFFSET_MS).getUTCHours()
  }
  function backupStamp(ts = Date.now()) {
    const iso = new Date(ts + TZ_OFFSET_MS).toISOString()
    return iso.slice(0, 10).replace(/-/g, '') + '-' + iso.slice(11, 19).replace(/:/g, '')
  }
  function fmtSize(n) {
    n = Number(n || 0)
    if (n < 1024) return n + ' B'
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB'
    return (n / 1024 / 1024).toFixed(2) + ' MB'
  }
  function buildBackupPayload(kind = 'export') {
    return {
      app: 'gh-proxy',
      v: 1,
      kind,
      exportedAt: new Date().toISOString(),
      data: {
        settings: clone(currentSettings),
        ads: ads ? ads.exportData() : null,
        announcement: announcement ? announcement.exportData() : null,
        monitor: monitor ? monitor.exportData() : null,
        statsDaily: statsHistory ? statsHistory.exportData() : null,
        audit: { items: audit.map((x) => ({ ...x })) },
      },
    }
  }
  function listBackups() {
    let names = []
    try { names = readdirSync(backupsDir) } catch { return [] }
    const items = []
    for (const name of names) {
      if (!BACKUP_NAME_RE.test(name)) continue
      try {
        const st = statSync(path.join(backupsDir, name))
        if (!st.isFile()) continue
        const auto = name.startsWith('auto-')
        const stamp = name.replace(/^(auto|manual)-/, '').replace(/\.json$/, '')
        const createdAt = Date.parse(`${stamp.slice(0, 4)}-${stamp.slice(4, 6)}-${stamp.slice(6, 8)}T${stamp.slice(9, 11)}:${stamp.slice(11, 13)}:${stamp.slice(13, 15)}+08:00`) || st.mtimeMs
        items.push({ name, size: st.size, createdAt, auto, kind: auto ? 'auto' : 'manual' })
      } catch { /* skip unreadable */ }
    }
    items.sort((a, b) => b.createdAt - a.createdAt || b.name.localeCompare(a.name))
    return items
  }
  function pruneBackups() {
    const items = listBackups()
    const keepAuto = items.filter((x) => x.auto).slice(0, currentSettings.backupKeep)
    const keepManual = items.filter((x) => !x.auto).slice(0, MAX_MANUAL_BACKUPS)
    const keep = new Set([...keepAuto, ...keepManual].map((x) => x.name))
    let removed = 0
    for (const x of items) {
      if (keep.has(x.name)) continue
      try { unlinkSync(path.join(backupsDir, x.name)); removed++ } catch { /* best effort */ }
    }
    return removed
  }
  function createBackup(kind = 'manual') {
    mkdirSync(backupsDir, { recursive: true, mode: 0o700 })
    let ts = Date.now()
    let shape = backupStamp(ts)
    let file = path.join(backupsDir, `${kind}-${shape}.json`)
    for (let i = 1; i < 20; i++) {
      try { statSync(file); ts += 1000; shape = backupStamp(ts); file = path.join(backupsDir, `${kind}-${shape}.json`) }
      catch { break }
    }
    const payload = buildBackupPayload(kind)
    const tmp = file + '.' + process.pid + '.tmp'
    const body = JSON.stringify(payload, null, 2)
    writeFileSync(tmp, body, { mode: 0o600 })
    renameSync(tmp, file)
    pruneBackups()
    const st = statSync(file)
    return { name: path.basename(file), size: st.size, createdAt: st.mtimeMs, auto: kind === 'auto', kind }
  }
  async function maybeAutoBackup() {
    if (!currentSettings.backupEnabled || backupRunning) return
    const now = Date.now()
    if (cnHour(now) < currentSettings.backupHour) return
    const today = cnDay(now)
    if (listBackups().some((b) => b.auto && b.name.startsWith(`auto-${today}-`))) return
    if (backupFailDay === today) return
    backupRunning = true
    try {
      const item = createBackup('auto')
      addAudit('system', 'backup_auto', `每日自动备份完成：${item.name}（${fmtSize(item.size)}）`)
    } catch (e) {
      backupFailDay = today
      const msg = String((e && e.message) || e).slice(0, 160)
      console.error('[admin] 自动备份失败', msg)
      addAudit('system', 'backup_auto_failed', `自动备份失败：${msg}`)
      try {
        void mailer?.notifyOpsAlert({
          alerts: [{ id: 'backup', level: 'critical', title: '自动备份失败', detail: `写入 ${backupsDir} 失败：${msg}` }],
          at: now,
        })
      } catch { /* ignore */ }
    } finally {
      backupRunning = false
    }
  }
  let backupTimer = 0
  let backupInitial = 0
  function startBackupScheduler() {
    backupInitial = setTimeout(() => { backupInitial = 0; void maybeAutoBackup() }, 8000)
    if (typeof backupInitial.unref === 'function') backupInitial.unref()
    backupTimer = setInterval(() => { void maybeAutoBackup() }, 30_000)
    if (typeof backupTimer.unref === 'function') backupTimer.unref()
  }

  function restoreBackupPayload(b, user) {
    if (!b || b.app !== 'gh-proxy' || !b.data || typeof b.data !== 'object') {
      return { status: 400, body: { error: 'invalid_backup', message: '备份文件格式不正确（需要 GH-Proxy 导出的 JSON）' } }
    }
    const data = b.data
    const errors = []
    let settingsRes = null
    if (data.settings !== undefined) {
      settingsRes = validateSettings(data.settings)
      if (settingsRes.errors.length) errors.push('配置：' + settingsRes.errors.join('；'))
    }
    if (data.ads !== undefined && data.ads !== null) {
      if (!ads) errors.push('广告模块未初始化')
      else errors.push(...ads.validateImport(data.ads).map((x) => '广告：' + x))
    }
    if (data.announcement !== undefined && data.announcement !== null) {
      if (!announcement) errors.push('公告模块未初始化')
      else errors.push(...announcement.validateImport(data.announcement).map((x) => '公告：' + x))
    }
    if (data.monitor !== undefined && data.monitor !== null) {
      if (!monitor) errors.push('节点监控模块未初始化')
      else errors.push(...monitor.validateImport(data.monitor).map((x) => '节点监控：' + x))
    }
    if (data.statsDaily !== undefined && data.statsDaily !== null) {
      if (!statsHistory) errors.push('统计模块未初始化')
      else errors.push(...statsHistory.validateImport(data.statsDaily).map((x) => '每日统计：' + x))
    }
    if (data.audit !== undefined && (!data.audit || !Array.isArray(data.audit.items))) {
      errors.push('操作日志备份格式不正确')
    }
    if (errors.length) return { status: 400, body: { error: 'invalid_backup', message: errors.join('；'), errors } }

    const summary = []
    let warning = ''
    if (settingsRes) {
      const w = saveSettings(settingsRes.settings, user)
      if (w) warning = w
      summary.push('站点配置')
    }
    if (data.ads) {
      const out = ads.importData(data.ads)
      if (out.warning) warning = out.warning
      summary.push(`广告 ${out.count || 0} 条`)
    }
    if (data.announcement) {
      const out = announcement.importData(data.announcement)
      if (out.warning) warning = out.warning
      summary.push('站点公告')
    }
    if (data.monitor) {
      monitor.importData(data.monitor)
      summary.push('节点监控配置与记录')
    }
    if (data.statsDaily) {
      const out = statsHistory.importData(data.statsDaily)
      summary.push(`每日统计 ${out.days || 0} 天`)
    }
    if (data.audit && Array.isArray(data.audit.items)) {
      const clean = data.audit.items.slice(-MAX_AUDIT).map((it) => ({
        t: Number(it?.t) || 0,
        user: String(it?.user || '').slice(0, 64),
        action: String(it?.action || '').slice(0, 64),
        detail: String(it?.detail || '').slice(0, 500),
      }))
      audit = clean
      if (storageOk) {
        try { writeJson(auditFile, { v: 1, items: audit }) } catch { /* best effort */ }
      }
      summary.push(`操作日志 ${audit.length} 条`)
    }
    addAudit(user, 'backup_restore', '从备份恢复：' + summary.join('、'))
    return { status: 200, body: { ok: true, summary, warning: warning || undefined } }
  }

  startBackupScheduler()

  // ---------- 会话 ----------
  const sessions = new Map() // token -> { username, csrf, exp }
  function createSession(username) {
    const token = randomBytes(32).toString('hex')
    const csrf = randomBytes(24).toString('hex')
    const exp = Date.now() + sessionTtlMs
    sessions.set(token, { username, csrf, exp })
    return { token, csrf, exp }
  }
  function pruneSessions() {
    const now = Date.now()
    for (const [token, s] of sessions) if (s.exp <= now) sessions.delete(token)
  }
  const sessionTimer = setInterval(pruneSessions, 10 * 60e3)
  if (typeof sessionTimer.unref === 'function') sessionTimer.unref()

  function getAuth(req) {
    const token = parseCookies(req)[COOKIE_NAME]
    if (!token) return null
    const s = sessions.get(token)
    if (!s) return null
    if (s.exp <= Date.now()) { sessions.delete(token); return null }
    return { token, ...s }
  }

  function cookieFor(req, value, maxAgeSec) {
    const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase()
    const secure = proto === 'https' || !!req.socket.encrypted
    return `${COOKIE_NAME}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAgeSec}${secure ? '; Secure' : ''}`
  }

  // ---------- 登录失败限速（内存，仅计数） ----------
  const loginFails = new Map() // ip -> { count, first, lockedUntil }
  function loginFailState(ip) {
    const e = loginFails.get(ip)
    if (!e) return null
    const now = Date.now()
    if (e.lockedUntil && e.lockedUntil > now) return e
    if (!e.lockedUntil && now - e.first > LOGIN_WINDOW_MS) { loginFails.delete(ip); return null }
    return e
  }
  function recordLoginFail(ip) {
    const now = Date.now()
    let e = loginFails.get(ip)
    if (!e || (!e.lockedUntil && now - e.first > LOGIN_WINDOW_MS)) e = { count: 0, first: now, lockedUntil: 0 }
    e.count++
    if (e.count >= LOGIN_MAX_FAIL) e.lockedUntil = now + LOGIN_LOCK_MS
    loginFails.set(ip, e)
    if (loginFails.size > 2000) {
      for (const [k, v] of loginFails) if ((v.lockedUntil || v.first) < now - LOGIN_LOCK_MS) loginFails.delete(k)
    }
  }
  function clearLoginFail(ip) { loginFails.delete(ip) }

  // ---------- 忘记密码重置（验证码仅存内存哈希） ----------
  const resetRequests = new Map() // ip -> [request timestamps]
  const resetFails = new Map() // ip -> [failed verify timestamps]
  let pendingPasswordReset = null // { username, salt, hash, exp, sentAt, attempts }

  function resetCodeHash(code, salt) {
    return createHash('sha256').update(`${salt}:${String(code || '')}`).digest('hex')
  }

  function windowHits(map, ip, windowMs, now) {
    const list = (map.get(ip) || []).filter((t) => now - t < windowMs)
    if (list.length) map.set(ip, list)
    else map.delete(ip)
    return list
  }

  function pruneResetMaps(now) {
    for (const [ip, list] of resetRequests) {
      const kept = list.filter((t) => now - t < RESET_REQ_WINDOW_MS)
      if (kept.length) resetRequests.set(ip, kept)
      else resetRequests.delete(ip)
    }
    for (const [ip, list] of resetFails) {
      const kept = list.filter((t) => now - t < RESET_FAIL_WINDOW_MS)
      if (kept.length) resetFails.set(ip, kept)
      else resetFails.delete(ip)
    }
  }

  // ---------- 业务动作 ----------
  function verifyPassword(username, password) {
    if (!credentialReady || !credential) return false
    if (String(username || '') !== credential.username) {
      // 仍执行一次 scrypt，避免按耗时区分「用户名不存在」
      scrypt(password || '', credential.salt || '00')
      return false
    }
    const got = scrypt(password || '', credential.salt)
    return timingSafeEqual(got, Buffer.from(credential.hash, 'hex'))
  }

  function resetStats() {
    stats.startedAt = Date.now()
    stats.total = 0; stats.ok = 0; stats.error = 0; stats.bytes = 0
    for (const k of Object.keys(stats.byCategory)) stats.byCategory[k] = 0
    for (const k of Object.keys(stats.byStatus)) stats.byStatus[k] = 0
    for (const k of Object.keys(stats.security)) stats.security[k] = 0
    stats.minute.clear()
  }

  function clearCaches() {
    let n = 0
    for (const m of Object.values(ctx.caches || {})) {
      if (m && typeof m.clear === 'function') { n += m.size || 0; m.clear() }
    }
    return n
  }

  function settingsSummary() {
    return {
      securityEnabled: !!SEC.enabled,
      hotlinkEnabled: !!SEC.hotlink,
      hotlinkMode: SEC.hotlinkMode,
      ratePerMin: { ...SEC.ratePerMin },
      blockedCount: SEC.blocked ? SEC.blocked.size : 0,
      whitelistCount: SEC.whitelist ? SEC.whitelist.size : 0,
      dailyBytesPerIp: SEC.dailyBytesPerIp,
      notifyEnabled: !!currentSettings.notifyEnabled,
      notifyToCount: currentSettings.notifyTo ? currentSettings.notifyTo.length : 0,
    }
  }

  function systemInfo() {
    const mu = process.memoryUsage()
    return {
      node: process.version,
      platform: process.platform + '/' + process.arch,
      pid: process.pid,
      processUptime: Math.round(process.uptime() * 1000),
      rss: mu.rss,
      heapUsed: mu.heapUsed,
      heapTotal: mu.heapTotal,
      external: mu.external || 0,
      cpus: os.cpus().length,
      load1: Math.round((os.loadavg()[0] || 0) * 100) / 100,
      memTotal: os.totalmem(),
      memFree: os.freemem(),
      cache: Object.fromEntries(Object.entries(ctx.caches || {}).map(([k, m]) => [k, m && m.size != null ? m.size : 0])),
    }
  }

  const SETTING_LABELS = {
    securityEnabled: '安全防护总开关',
    hotlinkEnabled: '防盗链',
    hotlinkMode: '防盗链模式',
    hotlinkAllow: '防盗链允许域名',
    burstFactor: '突发系数',
    maxConnPerIp: '单 IP 并发上限',
    maxGlobalStreams: '全局并发上限',
    dailyBytesPerIp: '单 IP 每日流量上限',
    whitelistIps: '白名单 IP',
    blockedIps: '黑名单 IP',
    notifyEnabled: '邮件通知总开关',
    notifyTo: '邮件通知收件人',
    notifyLogin: '登录提醒',
    notifyPassword: '密码修改提醒',
    notifySecurity: '安全告警',
    notifyMonitor: '节点监控通知',
    notifyOps: '运维告警邮件',
    backupEnabled: '自动备份开关',
    backupHour: '自动备份时间（UTC+8）',
    backupKeep: '自动备份保留份数',
    opsAlertEnabled: '运维告警开关',
    opsTlsWarnDays: '证书到期告警天数',
    opsDiskWarnPercent: '磁盘告警阈值',
    opsMemWarnPercent: '内存告警阈值',
    opsTrafficWarnGB: '每日流量告警阈值（GB）',
    opsCooldownMin: '告警冷却时间（分钟）',
  }
  function fmtVal(v) {
    if (Array.isArray(v)) return v.length ? v.join(',') : '(空)'
    return String(v)
  }
  function diffSettings(a, b) {
    const parts = []
    for (const k of Object.keys(SETTING_LABELS)) {
      if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) parts.push(`${SETTING_LABELS[k]} ${fmtVal(a[k])} → ${fmtVal(b[k])}`)
    }
    if (JSON.stringify(a.ratePerMin) !== JSON.stringify(b.ratePerMin)) {
      const ch = RATE_KEYS.filter((k) => a.ratePerMin[k] !== b.ratePerMin[k])
        .map((k) => `${k} ${a.ratePerMin[k]}→${b.ratePerMin[k]}`)
      if (ch.length) parts.push('限流阈值 ' + ch.join(', '))
    }
    return parts.join('；').slice(0, 500)
  }

  function authFail(res) {
    return send(res, 401, { error: 'unauthorized', message: '登录已失效，请重新登录' })
  }

  function publicMe(s) {
    return {
      authenticated: true,
      username: s.username,
      csrf: s.csrf,
      expiresAt: s.exp,
      passwordUpdatedAt: credential ? credential.updatedAt : null,
      totpEnabled: !!(credential && credential.totp && credential.totp.enabled),
    }
  }

  // 首次设置 TOTP 时的待确认密钥（仅存内存，不落盘）
  let pendingTotp = null

  function consumeRecoveryCode(code) {
    if (!credential || !credential.totp || !Array.isArray(credential.totp.recoveryCodes)) return false
    const h = hashRecoveryCode(code)
    const idx = credential.totp.recoveryCodes.findIndex((x) => x && !x.usedAt && x.hash === h)
    if (idx === -1) return false
    credential.totp.recoveryCodes[idx] = { ...credential.totp.recoveryCodes[idx], usedAt: Date.now() }
    credential.totp.updatedAt = Date.now()
    try { writeJson(adminFile, credential) } catch { /* ignore, will fail later if persisted */ }
    return true
  }

  async function handle(req, res, url) {
    // 管理接口不返回 CORS 头，仅同源可用；OPTIONS 直接拒绝
    if (req.method === 'OPTIONS') {
      res.writeHead(405, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
      return res.end(JSON.stringify({ error: 'method_not_allowed' }))
    }
    const ep = url.pathname.replace(/^\/api\/admin\/?/, '').replace(/\/+$/, '')

    try {
      // ---- 忘记密码 / 邮箱验证码重置（无需会话） ----
      if (ep === 'password/forgot') {
        if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' })
        let body
        try { body = await readBody(req, 8 * 1024) } catch (e) { return send(res, e.status || 400, { error: e.message || 'bad_request' }) }
        const username = String(body.username || '').trim().slice(0, 64)
        if (!username) return send(res, 400, { error: 'missing_username', message: '请输入管理员账号' })
        if (!credentialReady) return send(res, 503, { error: 'admin_not_initialized', message: '管理员账号尚未初始化' })
        const ms = mailer && mailer.status ? mailer.status() : null
        if (!mailer || !mailer.configured() || !ms || !ms.to || !ms.to.length) {
          return send(res, 503, { error: 'mail_not_configured', message: '密码重置邮件服务尚未配置，请先在服务器环境变量中配置 Mailgun 与通知收件邮箱' })
        }
        const ip = ctx.clientIp(req) || 'unknown'
        const now = Date.now()
        const hits = windowHits(resetRequests, ip, RESET_REQ_WINDOW_MS, now)
        if (hits.length >= RESET_REQ_MAX) {
          const retryAfter = Math.max(1, Math.ceil((RESET_REQ_WINDOW_MS - (now - hits[0])) / 1000))
          return send(res, 429, { error: 'too_many_attempts', retryAfter, message: `验证码请求过于频繁，请 ${retryAfter} 秒后再试` }, { 'retry-after': String(retryAfter) })
        }
        if (username !== credential.username) {
          // 不暴露账号是否存在：仍返回统一提示，但不发送邮件
          resetCodeHash(String(randomInt(0, 1000000)).padStart(6, '0'), randomBytes(8).toString('hex'))
          hits.push(now)
          resetRequests.set(ip, hits)
          return send(res, 200, { ok: true, message: '如果账号存在且已绑定通知邮箱，验证码已发送，10 分钟内有效' })
        }
        if (pendingPasswordReset && now - pendingPasswordReset.sentAt < PASSWORD_RESET_COOLDOWN_MS) {
          const retryAfter = Math.max(1, Math.ceil((PASSWORD_RESET_COOLDOWN_MS - (now - pendingPasswordReset.sentAt)) / 1000))
          return send(res, 429, { error: 'too_many_attempts', retryAfter, message: `验证码刚发送，请 ${retryAfter} 秒后再重新获取` }, { 'retry-after': String(retryAfter) })
        }
        const code = String(randomInt(0, 1000000)).padStart(6, '0')
        const salt = randomBytes(16).toString('hex')
        const pending = { username, salt, hash: resetCodeHash(code, salt), exp: now + PASSWORD_RESET_TTL_MS, sentAt: now, attempts: 0 }
        pendingPasswordReset = pending
        try {
          await mailer.sendPasswordResetCode({ username, code, minutes: Math.round(PASSWORD_RESET_TTL_MS / 60e3) })
        } catch (e) {
          if (pendingPasswordReset === pending) pendingPasswordReset = null
          return send(res, 502, { error: 'mail_send_failed', message: '验证码邮件发送失败：' + (e.message || '未知错误') })
        }
        hits.push(now)
        resetRequests.set(ip, hits)
        if (resetRequests.size > 2000) pruneResetMaps(now)
        addAudit(username, 'password_reset_request', '请求重置登录密码，验证码已发送至通知邮箱')
        return send(res, 200, { ok: true, expiresIn: Math.round(PASSWORD_RESET_TTL_MS / 1000), message: '验证码已发送到后台绑定的通知邮箱，10 分钟内有效' })
      }

      if (ep === 'password/reset') {
        if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' })
        let body
        try { body = await readBody(req, 16 * 1024) } catch (e) { return send(res, e.status || 400, { error: e.message || 'bad_request' }) }
        const username = String(body.username || '').trim().slice(0, 64)
        const code = String(body.code || '').trim().slice(0, 32)
        const next = String(body.newPassword || '')
        if (!username || !code || !next) return send(res, 400, { error: 'missing_fields', message: '请填写账号、验证码和新密码' })
        if (!credentialReady) return send(res, 503, { error: 'admin_not_initialized', message: '管理员账号尚未初始化' })
        if (next.length < 8 || next.length > 128) return send(res, 400, { error: 'weak_password', message: '新密码长度需为 8–128 位' })
        if (!/[A-Za-z]/.test(next) || !/\d/.test(next)) return send(res, 400, { error: 'weak_password', message: '新密码需同时包含字母和数字' })
        if (username !== credential.username) return send(res, 400, { error: 'invalid_reset_code', message: '验证码不正确或已过期，请重新获取' })
        if (verifyPassword(username, next)) return send(res, 400, { error: 'same_password', message: '新密码不能与当前密码相同' })
        const ip = ctx.clientIp(req) || 'unknown'
        const now = Date.now()
        const failHits = windowHits(resetFails, ip, RESET_FAIL_WINDOW_MS, now)
        if (failHits.length >= RESET_FAIL_MAX) {
          const retryAfter = Math.max(1, Math.ceil((RESET_FAIL_WINDOW_MS - (now - failHits[0])) / 1000))
          return send(res, 429, { error: 'too_many_attempts', retryAfter, message: `验证码尝试次数过多，请 ${retryAfter} 秒后再试` }, { 'retry-after': String(retryAfter) })
        }
        if (!pendingPasswordReset || pendingPasswordReset.username !== username) {
          return send(res, 400, { error: 'reset_not_found', message: '请先点击“忘记密码”获取验证码' })
        }
        if (now > pendingPasswordReset.exp) {
          pendingPasswordReset = null
          return send(res, 400, { error: 'reset_expired', message: '验证码已过期，请重新获取' })
        }
        if (!safeEqual(resetCodeHash(code, pendingPasswordReset.salt), pendingPasswordReset.hash)) {
          pendingPasswordReset.attempts++
          failHits.push(now)
          resetFails.set(ip, failHits)
          const left = Math.max(0, PASSWORD_RESET_MAX_ATTEMPTS - pendingPasswordReset.attempts)
          if (pendingPasswordReset.attempts >= PASSWORD_RESET_MAX_ATTEMPTS) {
            pendingPasswordReset = null
            return send(res, 400, { error: 'reset_too_many_attempts', message: '验证码错误次数过多，请重新获取' })
          }
          return send(res, 400, { error: 'invalid_reset_code', remaining: left, message: `验证码不正确（还可尝试 ${left} 次）` })
        }
        const salt = randomBytes(16).toString('hex')
        const keepTotp = credential.totp ? clone(credential.totp) : null
        const nextCredential = { v: 1, username: credential.username, salt, hash: scrypt(next, salt).toString('hex'), updatedAt: now, ...(keepTotp ? { totp: keepTotp } : {}) }
        if (!storageOk) return send(res, 500, { error: 'persist_failed', message: '数据目录不可写，无法保存新密码' })
        try {
          writeJson(adminFile, nextCredential)
        } catch (e) {
          console.error('[admin] 保存 admin.json 失败', e.message)
          return send(res, 500, { error: 'persist_failed', message: '密码写入失败，请检查数据目录权限' })
        }
        credential = nextCredential
        pendingPasswordReset = null
        sessions.clear()
        loginFails.clear()
        resetFails.delete(ip)
        addAudit(username, 'password_reset', '通过邮箱验证码重置登录密码，所有会话已失效')
        void mailer?.notifyPasswordChanged({ username })
        return send(res, 200, { ok: true, message: '密码已重置，请使用新密码登录（如已开启两步验证仍需输入动态码）' })
      }

      // ---- 登录（无需会话） ----
      if (ep === 'login') {
        if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' })
        const ip = ctx.clientIp(req) || 'unknown'
        const fail = loginFailState(ip)
        if (fail && fail.lockedUntil && fail.lockedUntil > Date.now()) {
          const retryAfter = Math.ceil((fail.lockedUntil - Date.now()) / 1000)
          return send(res, 429, { error: 'too_many_attempts', retryAfter, message: `登录尝试过于频繁，请 ${retryAfter} 秒后再试` }, { 'retry-after': String(retryAfter) })
        }
        if (!credentialReady) {
          return send(res, 503, { error: 'admin_not_initialized', message: '管理员账号尚未初始化，请先在服务端配置 ADMIN_USERNAME / ADMIN_PASSWORD' })
        }
        let body
        try { body = await readBody(req, 8 * 1024) } catch (e) { return send(res, e.status || 400, { error: e.message || 'bad_request' }) }
        const username = String(body.username || '').trim().slice(0, 64)
        const password = String(body.password || '').slice(0, 256)
        if (!username || !password) return send(res, 400, { error: 'missing_credentials', message: '请输入账号和密码' })
        if (!verifyPassword(username, password)) {
          recordLoginFail(ip)
          const st = loginFails.get(ip)
          const locked = !!(st && st.lockedUntil && st.lockedUntil > Date.now())
          if (locked && st && st.count === LOGIN_MAX_FAIL) {
            void mailer?.notifyLoginLocked({
              username,
              ip,
              minutes: Math.round(LOGIN_LOCK_MS / 60e3),
              attempts: LOGIN_MAX_FAIL,
            })
          }
          const left = locked ? 0 : Math.max(0, LOGIN_MAX_FAIL - (st ? st.count : 1))
          return send(res, 401, locked
            ? { error: 'too_many_attempts', retryAfter: Math.ceil((st.lockedUntil - Date.now()) / 1000), message: '连续失败次数过多，已临时锁定 15 分钟' }
            : { error: 'invalid_credentials', remaining: left, message: `账号或密码不正确${left ? `（还可尝试 ${left} 次）` : ''}` })
        }
        if (credential && credential.totp && credential.totp.enabled) {
          const code = String(body.totp || '').trim()
          if (!code) return send(res, 401, { error: 'totp_required', totpRequired: true, message: '请输入两步验证码' })
          const ok = verifyTotp(credential.totp.secret, code) || consumeRecoveryCode(code)
          if (!ok) {
            recordLoginFail(ip)
            const st = loginFails.get(ip)
            const locked = !!(st && st.lockedUntil && st.lockedUntil > Date.now())
            if (locked && st && st.count === LOGIN_MAX_FAIL) {
              void mailer?.notifyLoginLocked({ username, ip, minutes: Math.round(LOGIN_LOCK_MS / 60e3), attempts: LOGIN_MAX_FAIL })
            }
            const left = locked ? 0 : Math.max(0, LOGIN_MAX_FAIL - (st ? st.count : 1))
            if (locked) {
              const retryAfter = Math.ceil((st.lockedUntil - Date.now()) / 1000)
              return send(res, 429, { error: 'too_many_attempts', retryAfter, message: '连续失败次数过多，已临时锁定 15 分钟' }, { 'retry-after': String(retryAfter) })
            }
            return send(res, 401, { error: 'invalid_totp', totpRequired: true, remaining: left, message: `两步验证码不正确${left ? `（还可尝试 ${left} 次）` : ''}` })
          }
        }
        clearLoginFail(ip)
        const s = createSession(credential.username)
        addAudit(credential.username, 'login', '登录管理后台')
        void mailer?.notifyLogin({ username: credential.username })
        return send(res, 200, { ok: true, ...publicMe(s) }, { 'set-cookie': cookieFor(req, s.token, Math.floor(sessionTtlMs / 1000)) })
      }

      // ---- 以下全部需要有效会话 ----
      const auth = getAuth(req)
      if (!auth) return authFail(res)

      if (ep === 'me') {
        if (req.method !== 'GET') return send(res, 405, { error: 'method_not_allowed' })
        return send(res, 200, publicMe(auth))
      }

      // 写操作统一校验 CSRF
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        const csrf = String(req.headers['x-admin-csrf'] || '')
        if (!csrf || !safeEqual(csrf, auth.csrf)) {
          return send(res, 403, { error: 'csrf_invalid', message: '请求校验失败，请刷新页面后重试' })
        }
      }

      if (ep === 'logout') {
        if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' })
        sessions.delete(auth.token)
        addAudit(auth.username, 'logout', '退出登录')
        return send(res, 200, { ok: true }, { 'set-cookie': cookieFor(req, '', 0) })
      }

      if (ep === 'overview') {
        if (req.method !== 'GET') return send(res, 405, { error: 'method_not_allowed' })
        return send(res, 200, {
          stats: statsSnapshot(),
          system: systemInfo(),
          settings: settingsSummary(),
          account: {
            username: auth.username,
            passwordUpdatedAt: credential ? credential.updatedAt : null,
            sessionExpiresAt: auth.exp,
          },
          mail: mailer ? mailer.status() : null,
          auditCount: audit.length,
        })
      }

      if (ep === 'settings') {
        if (req.method === 'GET') {
          return send(res, 200, { settings: currentSettings, defaults })
        }
        if (req.method === 'PUT') {
          let body
          try { body = await readBody(req) } catch (e) { return send(res, e.status || 400, { error: e.message || 'bad_request' }) }
          const { errors, settings } = validateSettings(body.settings)
          if (errors.length) return send(res, 400, { error: 'invalid_settings', message: errors.join('；'), errors })
          const detail = diffSettings(currentSettings, settings)
          const warn = saveSettings(settings, auth.username)
          addAudit(auth.username, 'settings_update', detail || '保存配置（无字段变化）')
          return send(res, 200, { ok: true, settings: currentSettings, warning: warn || undefined })
        }
        return send(res, 405, { error: 'method_not_allowed' })
      }

      if (ep === 'reset-stats') {
        if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' })
        resetStats()
        addAudit(auth.username, 'stats_reset', '重置内存统计数据（运行时长重新计时）')
        return send(res, 200, { ok: true, stats: statsSnapshot() })
      }

      if (ep === 'clear-cache') {
        if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' })
        const n = clearCaches()
        addAudit(auth.username, 'cache_clear', `清空内存缓存（清理 ${n} 条）`)
        return send(res, 200, { ok: true, cleared: n })
      }

      if (ep === 'password') {
        if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' })
        let body
        try { body = await readBody(req, 8 * 1024) } catch (e) { return send(res, e.status || 400, { error: e.message || 'bad_request' }) }
        const current = String(body.currentPassword || '')
        const next = String(body.newPassword || '')
        if (!verifyPassword(auth.username, current)) {
          return send(res, 400, { error: 'wrong_current_password', message: '当前密码不正确' })
        }
        if (next.length < 8 || next.length > 128) return send(res, 400, { error: 'weak_password', message: '新密码长度需为 8–128 位' })
        if (!/[A-Za-z]/.test(next) || !/\d/.test(next)) return send(res, 400, { error: 'weak_password', message: '新密码需同时包含字母和数字' })
        if (next === current) return send(res, 400, { error: 'same_password', message: '新密码不能与当前密码相同' })
        const salt = randomBytes(16).toString('hex')
        const keepTotp = credential && credential.totp ? clone(credential.totp) : null
        credential = { v: 1, username: auth.username, salt, hash: scrypt(next, salt).toString('hex'), updatedAt: Date.now(), ...(keepTotp ? { totp: keepTotp } : {}) }
        if (storageOk) {
          try {
            writeJson(adminFile, credential)
          } catch (e) {
            console.error('[admin] 保存 admin.json 失败', e.message)
            return send(res, 500, { error: 'persist_failed', message: '密码写入失败，请检查数据目录权限' })
          }
        } else {
          return send(res, 500, { error: 'persist_failed', message: '数据目录不可写，无法保存新密码' })
        }
        // 使其他会话全部失效，并为当前操作轮换新会话
        for (const [token, s] of sessions) if (s.username === auth.username) sessions.delete(token)
        pendingPasswordReset = null
        const s = createSession(auth.username)
        addAudit(auth.username, 'password_change', '修改登录密码，其他会话已失效')
        void mailer?.notifyPasswordChanged({ username: auth.username })
        return send(res, 200, { ok: true, ...publicMe(s) }, { 'set-cookie': cookieFor(req, s.token, Math.floor(sessionTtlMs / 1000)) })
      }

      if (ep === 'mail/test') {
        if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' })
        if (!mailer || !mailer.configured()) {
          return send(res, 503, { error: 'mail_not_configured', message: 'Mailgun 尚未配置，请检查容器环境变量 MAILGUN_KEY / MAILGUN_DOMAIN' })
        }
        let body = {}
        try { body = await readBody(req, 8 * 1024) } catch (e) { return send(res, e.status || 400, { error: e.message || 'bad_request' }) }
        const to = body.to !== undefined ? parseRecipients(body.to) : undefined
        if (body.to !== undefined && (!to || !to.length)) {
          return send(res, 400, { error: 'invalid_recipient', message: '请填写至少一个有效的收件邮箱' })
        }
        try {
          const out = await mailer.sendTest({ to })
          addAudit(auth.username, 'mail_test', '发送测试邮件至 ' + out.to.join(','))
          return send(res, 200, { ok: true, id: out.id, to: out.to })
        } catch (e) {
          return send(res, 502, { error: 'mail_send_failed', message: '测试邮件发送失败：' + (e.message || '未知错误') })
        }
      }

      // ---------- 两步验证 TOTP ----------
      if (ep === 'totp/setup') {
        if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' })
        if (credential && credential.totp && credential.totp.enabled) {
          return send(res, 400, { error: 'totp_already_enabled', message: '两步验证已开启，如需重新绑定请先关闭' })
        }
        const secret = generateTotpSecret()
        pendingTotp = { secret, createdAt: Date.now() }
        return send(res, 200, {
          ok: true,
          secret,
          account: auth.username,
          issuer: 'GH-Proxy',
          otpauth: otpauthUrl({ secret, account: auth.username, issuer: 'GH-Proxy' }),
        })
      }

      if (ep === 'totp/enable') {
        if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' })
        if (credential && credential.totp && credential.totp.enabled) {
          return send(res, 400, { error: 'totp_already_enabled', message: '两步验证已开启' })
        }
        if (!pendingTotp) return send(res, 400, { error: 'totp_not_started', message: '请先点击开启并保存密钥' })
        let body
        try { body = await readBody(req, 8 * 1024) } catch (e) { return send(res, e.status || 400, { error: e.message || 'bad_request' }) }
        if (!verifyTotp(pendingTotp.secret, body.code)) {
          return send(res, 400, { error: 'invalid_totp', message: '验证码不正确，请确认手机时间与验证器应用一致后重试' })
        }
        const recoveryCodes = generateRecoveryCodes(8)
        credential.totp = {
          enabled: true,
          secret: pendingTotp.secret,
          recoveryCodes: recoveryCodes.map((c) => ({ hash: hashRecoveryCode(c), usedAt: null })),
          updatedAt: Date.now(),
        }
        pendingTotp = null
        try { writeJson(adminFile, credential) } catch (e) {
          return send(res, 500, { error: 'persist_failed', message: '保存 TOTP 配置失败，请检查数据目录权限' })
        }
        addAudit(auth.username, 'totp_enable', '开启 TOTP 两步验证，并生成 8 个恢复码')
        void mailer?.notifyTotpChanged({ username: auth.username, enabled: true })
        return send(res, 200, { ok: true, recoveryCodes, ...publicMe(auth) })
      }

      if (ep === 'totp/disable') {
        if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' })
        if (!credential || !credential.totp || !credential.totp.enabled) {
          return send(res, 400, { error: 'totp_not_enabled', message: '两步验证尚未开启' })
        }
        let body
        try { body = await readBody(req, 8 * 1024) } catch (e) { return send(res, e.status || 400, { error: e.message || 'bad_request' }) }
        if (!verifyPassword(auth.username, String(body.password || ''))) {
          return send(res, 400, { error: 'wrong_current_password', message: '当前密码不正确' })
        }
        const code = String(body.code || '').trim()
        if (!(verifyTotp(credential.totp.secret, code) || consumeRecoveryCode(code))) {
          return send(res, 400, { error: 'invalid_totp', message: '两步验证码或恢复码不正确' })
        }
        delete credential.totp
        pendingTotp = null
        try { writeJson(adminFile, credential) } catch (e) {
          return send(res, 500, { error: 'persist_failed', message: '保存账号配置失败，请检查数据目录权限' })
        }
        addAudit(auth.username, 'totp_disable', '关闭 TOTP 两步验证')
        void mailer?.notifyTotpChanged({ username: auth.username, enabled: false })
        return send(res, 200, { ok: true, ...publicMe(auth) })
      }

      // ---------- 站点公告 / 维护模式 ----------
      if (ep === 'announcement') {
        if (!announcement) return send(res, 503, { error: 'announcement_unavailable', message: '公告模块未初始化' })
        if (req.method === 'GET') return send(res, 200, { config: announcement.get() })
        if (req.method === 'PUT') {
          let body
          try { body = await readBody(req) } catch (e) { return send(res, e.status || 400, { error: e.message || 'bad_request' }) }
          const out = announcement.save(body.config || body)
          if (out.error) return send(res, 400, { error: 'invalid_announcement', message: out.error.join('；'), errors: out.error })
          addAudit(auth.username, 'announcement_update', `更新站点设置：字体 ${out.config.siteFont}，公告${out.config.announcementEnabled ? '开启' : '关闭'}，维护模式${out.config.maintenanceEnabled ? '开启' : '关闭'}`)
          return send(res, 200, { ok: true, config: out.config, warning: out.warning })
        }
        return send(res, 405, { error: 'method_not_allowed' })
      }

      // ---------- 节点自动巡检 ----------
      if (ep === 'monitor') {
        if (!monitor) return send(res, 503, { error: 'monitor_unavailable', message: '节点监控模块未初始化' })
        if (req.method === 'GET') return send(res, 200, monitor.snapshot())
        if (req.method === 'PUT') {
          let body
          try { body = await readBody(req) } catch (e) { return send(res, e.status || 400, { error: e.message || 'bad_request' }) }
          const out = monitor.saveConfig(body.config || body)
          if (out.error) return send(res, 400, { error: 'invalid_monitor', message: out.error.join('；'), errors: out.error })
          addAudit(auth.username, 'monitor_config', `更新节点巡检配置：${out.config.enabled ? '开启' : '关闭'}，间隔 ${out.config.intervalSec} 秒，节点 ${out.config.nodes.filter((n) => n.enabled).length} 个`)
          return send(res, 200, { ok: true, ...monitor.snapshot() })
        }
        return send(res, 405, { error: 'method_not_allowed' })
      }

      if (ep === 'monitor/run') {
        if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' })
        if (!monitor) return send(res, 503, { error: 'monitor_unavailable', message: '节点监控模块未初始化' })
        const snap = await monitor.runAll()
        addAudit(auth.username, 'monitor_run', '手动触发节点巡检')
        return send(res, 200, { ok: true, ...snap })
      }

      // ---------- 后台数据备份 / 恢复 ----------
      if (ep === 'backup') {
        if (req.method !== 'GET') return send(res, 405, { error: 'method_not_allowed' })
        addAudit(auth.username, 'backup_export', '导出后台数据备份（不含管理员密码与 Mailgun 密钥）')
        return send(res, 200, buildBackupPayload('export'))
      }

      if (ep === 'backups') {
        if (req.method === 'GET') {
          const items = listBackups()
          return send(res, 200, {
            enabled: !!currentSettings.backupEnabled,
            hour: currentSettings.backupHour,
            keep: currentSettings.backupKeep,
            items,
            lastAutoAt: items.find((x) => x.auto)?.createdAt || null,
          })
        }
        if (req.method === 'POST') {
          try {
            const item = createBackup('manual')
            addAudit(auth.username, 'backup_manual', `手动创建备份：${item.name}（${fmtSize(item.size)}）`)
            return send(res, 200, { ok: true, item, items: listBackups() })
          } catch (e) {
            return send(res, 500, { error: 'backup_failed', message: '创建备份失败：' + String((e && e.message) || e).slice(0, 160) })
          }
        }
        return send(res, 405, { error: 'method_not_allowed' })
      }

      const bkMatch = ep.match(/^backups\/([^/]+)(?:\/(restore))?$/)
      if (bkMatch) {
        let name
        try { name = decodeURIComponent(bkMatch[1]) } catch { name = '' }
        if (!BACKUP_NAME_RE.test(name)) return send(res, 400, { error: 'invalid_backup_name', message: '备份文件名不合法' })
        const file = path.join(backupsDir, name)
        if (bkMatch[2] === 'restore') {
          if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' })
          let b
          try { b = JSON.parse(readFileSync(file, 'utf8')) } catch { return send(res, 404, { error: 'backup_not_found', message: '备份不存在或已损坏' }) }
          const out = restoreBackupPayload(b, auth.username, name)
          if (out.body.ok) addAudit(auth.username, 'backup_restore_file', `从备份文件恢复：${name}`)
          return send(res, out.status, out.body)
        }
        if (req.method === 'GET') {
          let buf
          try { buf = readFileSync(file) } catch { return send(res, 404, { error: 'backup_not_found', message: '备份不存在或已删除' }) }
          res.writeHead(200, {
            'content-type': 'application/json; charset=utf-8',
            'content-disposition': `attachment; filename="${name}"`,
            'cache-control': 'no-store',
            'x-content-type-options': 'nosniff',
            'referrer-policy': 'strict-origin-when-cross-origin',
            'x-frame-options': 'DENY',
          })
          return res.end(buf)
        }
        if (req.method === 'DELETE') {
          try { unlinkSync(file) } catch { return send(res, 404, { error: 'backup_not_found', message: '备份不存在或已删除' }) }
          addAudit(auth.username, 'backup_delete', `删除备份：${name}`)
          return send(res, 200, { ok: true, items: listBackups() })
        }
        return send(res, 405, { error: 'method_not_allowed' })
      }

      if (ep === 'backup/restore') {
        if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' })
        let body
        try { body = await readBody(req, 4 * 1024 * 1024) } catch (e) { return send(res, e.status || 400, { error: e.message || 'bad_request' }) }
        const out = restoreBackupPayload(body.backup, auth.username)
        return send(res, out.status, out.body)
      }

      // ---------- 运维告警（证书 / 磁盘 / 内存 / 流量） ----------
      if (ep === 'ops') {
        if (req.method !== 'GET') return send(res, 405, { error: 'method_not_allowed' })
        if (!ops) return send(res, 503, { error: 'ops_unavailable', message: '运维告警模块未初始化' })
        return send(res, 200, ops.snapshot())
      }
      if (ep === 'ops/check') {
        if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' })
        if (!ops) return send(res, 503, { error: 'ops_unavailable', message: '运维告警模块未初始化' })
        const snap = await ops.runNow({ forceUpstream: true })
        addAudit(auth.username, 'ops_check', `手动触发运维巡检：异常 ${snap.alerts.length} 项`)
        return send(res, 200, { ok: true, ...snap })
      }

      // ---------- 广告管理（图片 / 文字 / HTML） ----------
      const adRoute = ep.match(/^ads(?:\/([a-f0-9]{8,16}))?$/)
      if (adRoute) {
        if (!ads) return send(res, 503, { error: 'ads_unavailable', message: '广告模块未初始化' })
        const id = adRoute[1]
        if (!id) {
          if (req.method === 'GET') {
            return send(res, 200, { items: ads.list(), slots: ads.slots, types: ads.types })
          }
          if (req.method === 'POST') {
            let body
            try { body = await readBody(req) } catch (e) { return send(res, e.status || 400, { error: e.message || 'bad_request' }) }
            const out = ads.create(body)
            if (out.error) return send(res, 400, { error: 'invalid_ad', message: out.error.join('；'), errors: out.error })
            addAudit(auth.username, 'ad_create', `新建广告「${out.item.name}」${out.item.type}/${out.item.slot}`)
            return send(res, 200, { ok: true, item: out.item, warning: out.warning || undefined })
          }
          return send(res, 405, { error: 'method_not_allowed' })
        }
        if (req.method === 'GET') {
          const item = ads.list().find((x) => x.id === id)
          if (!item) return send(res, 404, { error: 'ad_not_found', message: '广告不存在或已删除' })
          return send(res, 200, { item })
        }
        if (req.method === 'PUT') {
          let body
          try { body = await readBody(req) } catch (e) { return send(res, e.status || 400, { error: e.message || 'bad_request' }) }
          const out = ads.update(id, body)
          if (out.notFound) return send(res, 404, { error: 'ad_not_found', message: '广告不存在或已删除' })
          if (out.error) return send(res, 400, { error: 'invalid_ad', message: out.error.join('；'), errors: out.error })
          addAudit(auth.username, 'ad_update', `修改广告「${out.item.name}」${out.item.enabled ? '启用' : '停用'} ${out.item.type}/${out.item.slot}`)
          return send(res, 200, { ok: true, item: out.item, warning: out.warning || undefined })
        }
        if (req.method === 'DELETE') {
          const out = ads.remove(id)
          if (out.notFound) return send(res, 404, { error: 'ad_not_found', message: '广告不存在或已删除' })
          addAudit(auth.username, 'ad_delete', `删除广告「${out.item.name}」${out.item.type}/${out.item.slot}`)
          return send(res, 200, { ok: true, warning: out.warning || undefined })
        }
        return send(res, 405, { error: 'method_not_allowed' })
      }

      if (ep === 'audit') {
        if (req.method !== 'GET') return send(res, 405, { error: 'method_not_allowed' })
        const limit = Math.min(MAX_AUDIT, Math.max(1, Number(url.searchParams.get('limit') || 50)))
        return send(res, 200, { items: audit.slice(-limit).reverse(), total: audit.length })
      }

      return send(res, 404, { error: 'unknown_endpoint' })
    } catch (e) {
      console.error('[admin] 处理请求失败', e && e.message)
      if (!res.headersSent) return send(res, 500, { error: 'admin_internal', message: '服务端处理失败' })
      try { res.end() } catch { /* ignore */ }
    }
  }

  return { handle, credentialReady: () => credentialReady }
}