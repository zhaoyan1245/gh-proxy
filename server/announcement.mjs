/**
 * GH-Proxy 站点公告 / 维护模式（零依赖，Node 22，JSON 持久化）
 *
 * 存储：ADMIN_DATA_DIR/announcement.json（权限 0600）
 * 公开接口：GET /api/site 返回 { font, announcement, maintenance }
 * 维护模式仅在全站顶部展示提示横幅，不阻断代理与后台操作。
 */
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const MAX_TEXT = 500

function defaults() {
  return {
    siteFont: 'harmony',
    announcementEnabled: false,
    announcementLevel: 'info',
    announcementTitle: '',
    announcementBody: '',
    announcementLink: '',
    maintenanceEnabled: false,
    maintenanceMessage: '站点正在维护，部分功能可能暂时不可用，请稍后重试。',
  }
}

function safeLink(raw) {
  const s = String(raw || '').trim()
  if (!s) return ''
  if (s.length > MAX_TEXT) return null
  if (s.startsWith('/') && !s.startsWith('//')) return s
  try {
    const u = new URL(s)
    if (u.protocol === 'http:' || u.protocol === 'https:') return u.toString()
  } catch { /* ignore */ }
  return null
}

export function createAnnouncementStore(opts = {}) {
  const dataDir = opts.dataDir
    || process.env.ADMIN_DATA_DIR
    || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data')
  const file = path.join(dataDir, 'announcement.json')
  const log = opts.log || console
  let storageOk = true
  try { mkdirSync(dataDir, { recursive: true, mode: 0o700 }) } catch (e) {
    storageOk = false
    log.warn('[announcement] 无法创建数据目录', dataDir, e.message)
  }

  let config = defaults()
  try {
    const raw = JSON.parse(readFileSync(file, 'utf8'))
    const res = normalize(raw && raw.config ? raw.config : raw)
    if (!res.errors.length) config = res.config
  } catch { /* first run */ }

  function normalize(input) {
    const src = input && typeof input === 'object' ? input : {}
    const base = defaults()
    const errors = []
    const out = { ...base }
    const bool = (k, label) => {
      if (typeof src[k] === 'boolean') out[k] = src[k]
      else if (src[k] !== undefined) errors.push(label + '必须是布尔值')
    }
    if (src.siteFont !== undefined) {
      if (['harmony', 'misans', 'oppo'].includes(src.siteFont)) out.siteFont = src.siteFont
      else errors.push('站点字体只能是 harmony / misans / oppo')
    }
    bool('announcementEnabled', '公告开关')
    bool('maintenanceEnabled', '维护模式开关')
    if (src.announcementLevel !== undefined) {
      if (src.announcementLevel === 'info' || src.announcementLevel === 'warning') out.announcementLevel = src.announcementLevel
      else errors.push('公告级别只能是 info 或 warning')
    }
    const str = (k, label, max, required = false) => {
      if (src[k] === undefined) return
      const v = String(src[k] ?? '').trim()
      if (required && !v) errors.push(label + '不能为空')
      if (v.length > max) errors.push(`${label}不能超过 ${max} 个字符`)
      out[k] = v.slice(0, max)
    }
    str('announcementTitle', '公告标题', 80)
    str('announcementBody', '公告内容', 400)
    str('maintenanceMessage', '维护提示文案', 300, true)
    if (out.announcementEnabled && !out.announcementTitle && !out.announcementBody) {
      errors.push('启用公告时请至少填写标题或内容')
    }
    if (src.announcementLink !== undefined) {
      const link = safeLink(src.announcementLink)
      if (link === null) errors.push('公告链接格式不正确，仅支持 http(s):// 或站内 / 开头路径')
      else out.announcementLink = link
    }
    return { errors, config: out }
  }

  function persist() {
    if (!storageOk) return '公告数据目录不可写，修改仅在当前进程生效'
    try {
      const tmp = file + '.' + process.pid + '.tmp'
      writeFileSync(tmp, JSON.stringify({ v: 1, config, updatedAt: Date.now() }, null, 2), { mode: 0o600 })
      renameSync(tmp, file)
      return ''
    } catch (e) {
      log.error('[announcement] 保存 announcement.json 失败', e.message)
      return '公告配置写入失败，修改仅在当前进程生效'
    }
  }

  function publicPayload() {
    const announcement = config.announcementEnabled
      ? {
          enabled: true,
          level: config.announcementLevel,
          title: config.announcementTitle,
          body: config.announcementBody,
          link: config.announcementLink,
        }
      : null
    return {
      v: 1,
      font: config.siteFont,
      announcement,
      maintenance: {
        enabled: !!config.maintenanceEnabled,
        message: config.maintenanceMessage,
      },
    }
  }

  return {
    get() { return { ...config } },
    save(input) {
      const { errors, config: next } = normalize(input)
      if (errors.length) return { error: errors }
      config = next
      return { config: { ...config }, warning: persist() || undefined }
    },
    publicPayload,
    exportData() { return { ...config } },
    validateImport(data) {
      if (!data || typeof data !== 'object') return ['公告备份格式不正确']
      return normalize(data).errors
    },
    importData(data) {
      const { errors, config: next } = normalize(data)
      if (errors.length) return { error: errors }
      config = next
      return { ok: true, warning: persist() || undefined }
    },
  }
}