/**
 * GH-Proxy 广告模块（零依赖，Node 22，JSON 持久化）
 *
 * 存储：ADMIN_DATA_DIR/ads.json（与后台配置同目录，权限 0600）
 * 类型：image 图片广告 / text 文字广告 / html HTML 代码广告
 * 展示位：
 *   home_top       首页顶部（Hero 标题下方、链接转换器上方）
 *   home_mid       首页中部（节点测速与仓库解析之间）
 *   global_footer  全站页脚上方
 *
 * 安全约定：
 *   - 跳转链接与图片地址仅允许 http(s):// 或站内绝对路径 /...，拒绝 javascript: / data: 等协议
 *   - HTML 广告由前端渲染在 sandbox iframe（allow-scripts，不带 allow-same-origin），
 *     可运行广告脚本但无法读取本站 Cookie / DOM
 *   - 广告配置只通过后台鉴权接口修改，公开接口仅输出启用中的广告
 *   - 曝光/点击计数单独存储在 ad-stats.json，仅匿名聚合；防刷去重键只存内存且为 IP 哈希
 */
import { createHash, randomBytes } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const AD_TYPES = [
  { id: 'image', label: '图片广告', desc: '展示图片横幅，可点击跳转' },
  { id: 'text', label: '文字广告', desc: '标题 + 描述 + 按钮样式卡片' },
  { id: 'html', label: 'HTML 代码', desc: '自定义 HTML / 广告脚本，在沙箱 iframe 中渲染' },
]

export const AD_SLOTS = [
  { id: 'home_top', label: '首页顶部', desc: 'Hero 标题下方、链接转换器上方' },
  { id: 'home_mid', label: '首页中部', desc: '节点测速与仓库解析之间' },
  { id: 'global_footer', label: '全站页脚上方', desc: '所有公开页面的页脚之前' },
]

const TYPE_IDS = new Set(AD_TYPES.map((x) => x.id))
const SLOT_IDS = new Set(AD_SLOTS.map((x) => x.id))
const MAX_ADS = 100
const MAX_HTML = 20000
const MAX_URL = 2048

function readJson(file, fallback) {
  try { return JSON.parse(readFileSync(file, 'utf8')) } catch { return fallback }
}

function writeJson(file, obj) {
  const tmp = file + '.' + process.pid + '.tmp'
  writeFileSync(tmp, JSON.stringify(obj, null, 2), { mode: 0o600 })
  renameSync(tmp, file)
}

function safeUrl(raw) {
  const s = String(raw || '').trim()
  if (!s || s.length > MAX_URL) return null
  if (s.startsWith('/') && !s.startsWith('//')) return s
  try {
    const u = new URL(s)
    if (u.protocol === 'http:' || u.protocol === 'https:') return u.toString()
  } catch { /* ignore */ }
  return null
}

function slugId(existing) {
  for (let i = 0; i < 10; i++) {
    const id = randomBytes(4).toString('hex')
    if (!existing.has(id)) return id
  }
  return randomBytes(8).toString('hex')
}

export function createAdsStore(opts = {}) {
  const dataDir = opts.dataDir
    || process.env.ADMIN_DATA_DIR
    || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data')
  const file = path.join(dataDir, 'ads.json')
  const statsFile = path.join(dataDir, 'ad-stats.json')
  const log = opts.log || console
  let storageOk = true
  try { mkdirSync(dataDir, { recursive: true, mode: 0o700 }) } catch (e) {
    storageOk = false
    log.warn('[ads] 无法创建数据目录', dataDir, e.message)
  }

  let items = []
  let updatedAt = null
  let statsMap = {}
  let statsDirty = false
  let statsTimer = 0
  const recentHits = new Map() // key -> expiresAt（内存，不落盘；key 中 IP 仅保留哈希）
  const loaded = readJson(file, null)
  if (loaded && Array.isArray(loaded.items)) {
    items = loaded.items
      .map((raw) => normalize(raw, { keepMeta: true }))
      .filter((x) => !x._errors || x._errors.length === 0)
      .map(({ _errors, ...x }) => x)
      .filter((x) => x.id)
      .slice(0, MAX_ADS)
    updatedAt = loaded.updatedAt || null
  }

  const loadedStats = readJson(statsFile, null)
  if (loadedStats && loadedStats.items && typeof loadedStats.items === 'object') {
    for (const [id, st] of Object.entries(loadedStats.items)) {
      if (!/^[a-f0-9]{8,16}$/.test(id) || !st || typeof st !== 'object') continue
      statsMap[id] = {
        views: Math.max(0, Math.floor(Number(st.views) || 0)),
        clicks: Math.max(0, Math.floor(Number(st.clicks) || 0)),
        lastViewAt: Number(st.lastViewAt) || null,
        lastClickAt: Number(st.lastClickAt) || null,
      }
    }
  }

  function persistStats() {
    if (statsDirty && statsTimer) { clearTimeout(statsTimer); statsTimer = 0 }
    statsDirty = false
    if (!storageOk) return
    try {
      const tmp = statsFile + '.' + process.pid + '.tmp'
      writeFileSync(tmp, JSON.stringify({ v: 1, updatedAt: Date.now(), items: statsMap }, null, 2), { mode: 0o600 })
      renameSync(tmp, statsFile)
    } catch (e) {
      log.error('[ads] 保存 ad-stats.json 失败', e.message)
    }
  }

  function scheduleStatsPersist() {
    statsDirty = true
    if (statsTimer) return
    statsTimer = setTimeout(() => { statsTimer = 0; persistStats() }, 2500)
    if (typeof statsTimer.unref === 'function') statsTimer.unref()
  }

  function normalize(input, { keepMeta = false } = {}) {
    const src = input && typeof input === 'object' ? input : {}
    const errors = []
    const out = {}

    const short = (v) => String(v ?? '').trim()
    const name = short(src.name)
    if (!name) errors.push('请填写广告名称')
    else if (name.length > 80) errors.push('广告名称不能超过 80 个字符')
    out.name = name.slice(0, 80)

    const type = short(src.type).toLowerCase()
    if (!TYPE_IDS.has(type)) errors.push('广告类型只能是 image、text 或 html')
    out.type = TYPE_IDS.has(type) ? type : 'image'

    const slot = short(src.slot).toLowerCase()
    if (!SLOT_IDS.has(slot)) errors.push('展示位置不正确')
    out.slot = SLOT_IDS.has(slot) ? slot : 'home_top'

    out.enabled = src.enabled === undefined ? true : !!src.enabled
    out.newTab = src.newTab === undefined ? true : !!src.newTab

    const sortN = Number(src.sort)
    if (src.sort !== undefined && src.sort !== '' && (!Number.isFinite(sortN) || !Number.isInteger(sortN) || sortN < 0 || sortN > 9999)) {
      errors.push('排序权重需为 0–9999 的整数（数字越小越靠前）')
      out.sort = 100
    } else {
      out.sort = Number.isInteger(sortN) && sortN >= 0 && sortN <= 9999 ? sortN : 100
    }

    // 公共可选字段
    out.imageUrl = ''
    out.linkUrl = ''
    out.alt = short(src.alt).slice(0, 160)
    out.textTitle = short(src.textTitle).slice(0, 120)
    out.textBody = short(src.textBody).slice(0, 400)
    out.cta = short(src.cta).slice(0, 30)
    out.html = ''
    out.height = 120

    if (type === 'image') {
      const img = safeUrl(src.imageUrl)
      if (!img) errors.push('图片地址格式不正确，仅支持 http(s):// 或站内 / 开头路径')
      out.imageUrl = img || ''
      if (short(src.linkUrl)) {
        const link = safeUrl(src.linkUrl)
        if (!link) errors.push('点击跳转链接格式不正确，仅支持 http(s):// 或站内 / 开头路径')
        out.linkUrl = link || ''
      }
      if (out.linkUrl.length > MAX_URL) errors.push('点击跳转链接过长')
    } else if (type === 'text') {
      if (!out.textTitle) errors.push('文字广告标题不能为空')
      if (short(src.linkUrl)) {
        const link = safeUrl(src.linkUrl)
        if (!link) errors.push('点击跳转链接格式不正确，仅支持 http(s):// 或站内 / 开头路径')
        out.linkUrl = link || ''
      } else {
        errors.push('文字广告需要填写点击跳转链接')
      }
      if (short(src.textBody).length > 400) errors.push('文字广告描述不能超过 400 个字符')
    } else if (type === 'html') {
      const html = String(src.html ?? '')
      if (!html.trim()) errors.push('HTML 代码不能为空')
      else if (html.length > MAX_HTML) errors.push(`HTML 代码不能超过 ${MAX_HTML} 个字符`)
      out.html = html.slice(0, MAX_HTML)
      const h = Number(src.height)
      if (!Number.isFinite(h) || !Number.isInteger(h) || h < 40 || h > 1000) {
        errors.push('HTML 高度需为 40–1000 的整数（单位 px）')
        out.height = 120
      } else out.height = h
    }

    if (keepMeta) {
      const id = short(src.id)
      if (/^[a-f0-9]{8,16}$/.test(id)) out.id = id
      if (Number.isFinite(Number(src.createdAt))) out.createdAt = Number(src.createdAt)
      if (Number.isFinite(Number(src.updatedAt))) out.updatedAt = Number(src.updatedAt)
    }
    out._errors = errors
    return out
  }

  function persist() {
    if (!storageOk) return '广告数据目录不可写，修改仅在当前进程生效'
    try {
      writeJson(file, { v: 1, items, updatedAt: Date.now() })
      updatedAt = Date.now()
      return ''
    } catch (e) {
      log.error('[ads] 保存 ads.json 失败', e.message)
      return '广告配置写入失败，修改仅在当前进程生效'
    }
  }

  function publicItem(x) {
    const out = { id: x.id, type: x.type, slot: x.slot, name: x.name, sort: x.sort, newTab: x.newTab }
    if (x.type === 'image') {
      out.imageUrl = x.imageUrl
      out.linkUrl = x.linkUrl
      out.alt = x.alt || x.name
    } else if (x.type === 'text') {
      out.textTitle = x.textTitle
      out.textBody = x.textBody
      out.linkUrl = x.linkUrl
      out.cta = x.cta
    } else {
      out.html = x.html
      out.height = x.height
    }
    return out
  }

  function sortItems(list) {
    return [...list].sort((a, b) => (a.sort - b.sort) || ((a.createdAt || 0) - (b.createdAt || 0)))
  }

  function validateImport(data) {
    if (!data || typeof data !== 'object' || !Array.isArray(data.items)) return ['广告备份格式不正确']
    if (data.items.length > MAX_ADS) return [`广告数量超过上限（${MAX_ADS} 条）`]
    const errors = []
    const seen = new Set()
    data.items.forEach((raw, i) => {
      const { _errors, ...clean } = normalize(raw, { keepMeta: true })
      if (_errors.length) errors.push(`第 ${i + 1} 条广告：${_errors.join('，')}`)
      if (!clean.id) errors.push(`第 ${i + 1} 条广告缺少 id`)
      else if (seen.has(clean.id)) errors.push(`广告 id 重复：${clean.id}`)
      else seen.add(clean.id)
    })
    return errors
  }

  return {
    types: AD_TYPES,
    slots: AD_SLOTS,
    list() {
      return sortItems(items).map((x) => {
        const st = statsMap[x.id] || { views: 0, clicks: 0, lastViewAt: null, lastClickAt: null }
        return { ...x, stats: { ...st } }
      })
    },
    publicPayload() {
      return {
        v: 1,
        updatedAt,
        items: sortItems(items.filter((x) => x.enabled)).map(publicItem),
      }
    },
    create(input) {
      const { _errors, ...clean } = normalize(input)
      if (_errors.length) return { error: _errors }
      if (items.length >= MAX_ADS) return { error: [`广告数量已达上限（${MAX_ADS} 条）`] }
      const now = Date.now()
      const item = {
        ...clean,
        id: slugId(new Set(items.map((x) => x.id))),
        createdAt: now,
        updatedAt: now,
      }
      items.push(item)
      const warning = persist()
      return { item: { ...item }, warning }
    },
    update(id, input) {
      const idx = items.findIndex((x) => x.id === id)
      if (idx === -1) return { notFound: true }
      const merged = { ...items[idx], ...(input && typeof input === 'object' ? input : {}) }
      const { _errors, ...clean } = normalize(merged)
      if (_errors.length) return { error: _errors }
      const next = { ...clean, id: items[idx].id, createdAt: items[idx].createdAt, updatedAt: Date.now() }
      items[idx] = next
      const warning = persist()
      return { item: { ...next }, warning }
    },
    remove(id) {
      const idx = items.findIndex((x) => x.id === id)
      if (idx === -1) return { notFound: true }
      const [removed] = items.splice(idx, 1)
      if (statsMap[id]) { delete statsMap[id]; statsDirty = true; persistStats() }
      const warning = persist()
      return { item: removed, warning }
    },
    recordHit(id, event, ip) {
      const item = items.find((x) => x.id === id)
      if (!item) return { notFound: true }
      if (event !== 'view' && event !== 'click') return { error: 'invalid_event' }
      if (!item.enabled) return { ok: true, skipped: true }
      const now = Date.now()
      const ipHash = createHash('sha256').update(String(ip || '')).digest('hex').slice(0, 16)
      const cooldown = event === 'view' ? 10 * 60e3 : 10 * 1000
      const dedupeKey = `${id}:${event}:${ipHash}`
      const exp = recentHits.get(dedupeKey)
      if (exp && exp > now) return { ok: true, deduped: true }
      recentHits.set(dedupeKey, now + cooldown)
      if (recentHits.size > 5000) {
        for (const [k, v] of recentHits) if (v <= now) recentHits.delete(k)
        if (recentHits.size > 5000) recentHits.delete(recentHits.keys().next().value)
      }
      const st = statsMap[id] || { views: 0, clicks: 0, lastViewAt: null, lastClickAt: null }
      if (event === 'view') { st.views++; st.lastViewAt = now }
      else { st.clicks++; st.lastClickAt = now }
      statsMap[id] = st
      scheduleStatsPersist()
      return { ok: true }
    },
    exportData() {
      persistStats()
      const stats = {}
      for (const x of items) {
        stats[x.id] = statsMap[x.id]
          ? { ...statsMap[x.id] }
          : { views: 0, clicks: 0, lastViewAt: null, lastClickAt: null }
      }
      return { items: sortItems(items).map((x) => ({ ...x })), stats }
    },
    validateImport,
    importData(data) {
      const errors = validateImport(data)
      if (errors.length) return { error: errors }
      const nextItems = []
      const nextStats = {}
      for (const raw of data.items) {
        const { _errors, ...clean } = normalize(raw, { keepMeta: true })
        const now = Date.now()
        if (!clean.createdAt) clean.createdAt = now
        if (!clean.updatedAt) clean.updatedAt = now
        nextItems.push(clean)
        const st = data.stats && typeof data.stats === 'object' ? data.stats[clean.id] : null
        nextStats[clean.id] = {
          views: Math.max(0, Math.floor(Number(st?.views) || 0)),
          clicks: Math.max(0, Math.floor(Number(st?.clicks) || 0)),
          lastViewAt: Number(st?.lastViewAt) || null,
          lastClickAt: Number(st?.lastClickAt) || null,
        }
      }
      items = nextItems
      statsMap = nextStats
      recentHits.clear()
      const warning = persist()
      statsDirty = true
      persistStats()
      return { ok: true, count: items.length, warning }
    },
    flushSync() {
      persistStats()
    },
  }
}
