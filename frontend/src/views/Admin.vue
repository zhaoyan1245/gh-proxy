<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useTheme } from '../composables/useTheme'

const { isDark, toggle: toggleTheme } = useTheme()

const RATE_KEYS = ['api', 'registry', 'npm', 'speed', 'download', 'static']
const CAT_ORDER = ['github', 'registry', 'npm', 'speed', 'sourceforge', 'sheet']
const STATUS_ORDER = ['2xx', '3xx', '4xx', '5xx']
const SEC_ORDER = ['hotlink', 'rate', 'busy', 'quota', 'blocked']

const CAT_LABELS = {
  github: 'GitHub 下载',
  registry: 'Docker Registry',
  npm: 'NPM 包',
  speed: '节点测速',
  sourceforge: 'SourceForge',
  sheet: '表格转 JSON',
}
const STATUS_LABELS = { '2xx': '2xx 成功', '3xx': '3xx 重定向', '4xx': '4xx 客户端错误', '5xx': '5xx 服务端错误' }
const SEC_LABELS = { hotlink: '防盗链', rate: '频率限制', busy: '并发限制', quota: '流量配额', blocked: 'IP 黑名单' }
const RATE_FIELDS = [
  { key: 'api', label: 'API 接口', sub: '通用接口 /api/*（统计、仓库解析等）' },
  { key: 'registry', label: 'Docker Registry', sub: '镜像拉取 /v2/*' },
  { key: 'npm', label: 'NPM 镜像', sub: '包元数据与 tarball /npm/*；npm install 并发高，默认较宽松' },
  { key: 'speed', label: '节点测速', sub: '/speedtest 大流量端点，默认收紧' },
  { key: 'download', label: '文件下载', sub: 'Release / Raw / Archive / Gist 等流式下载' },
  { key: 'static', label: '静态站点', sub: '首页与各功能页的 HTML / JS / CSS / 字体' },
]
const ACTION_LABELS = {
  login: '登录',
  logout: '退出登录',
  password_change: '修改密码',
  settings_update: '修改配置',
  stats_reset: '重置统计',
  cache_clear: '清空缓存',
  mail_test: '发送测试邮件',
  ad_create: '新建广告',
  ad_update: '修改广告',
  ad_delete: '删除广告',
  totp_enable: '开启两步验证',
  totp_disable: '关闭两步验证',
  announcement_update: '更新站点设置',
  monitor_config: '修改节点巡检',
  monitor_run: '手动节点巡检',
  backup_export: '导出数据备份',
  backup_restore: '恢复数据备份',
  password_reset_request: '请求重置密码',
  password_reset: '邮箱验证码重置密码',
}
const TABS = [
  { id: 'overview', label: '概览', icon: 'M4 18a8 8 0 1 1 16 0 M12 14l4-4' },
  { id: 'monitor', label: '节点监控', icon: 'M3 12h4l2.5-7 5 14 2.5-7h4' },
  { id: 'ops', label: '运维告警', icon: 'M12 3l9 16H3L12 3z M12 9v5 M12 17h.01' },
  { id: 'security', label: '安全防护', icon: 'M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z M9 12l2 2 4-4' },
  { id: 'rates', label: '速率限制', icon: 'M4 7h9 M17 7h3 M4 12h3 M11 12h9 M4 17h11 M19 17h1' },
  { id: 'ips', label: 'IP 名单', icon: 'M4 6h16 M4 12h16 M4 18h9 M16 17l2 2 3-4' },
  { id: 'mail', label: '邮件通知', icon: 'M3 6h18v12H3z M3 7l9 6 9-6' },
  { id: 'ads', label: '广告管理', icon: 'M4 5h16v14H4z M4 9h16 M9 5v14' },
  { id: 'site', label: '站点设置', icon: 'M4 10v4h3l5 4V6l-5 4H4z M16 8a5 5 0 0 1 0 8' },
  {
    id: 'backup',
    label: '备份恢复',
    icon: 'M4 7c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z M4 7v5c0 1.7 3.6 3 8 3s8-1.3 8-3V7 M4 12v5c0 1.7 3.6 3 8 3s8-1.3 8-3v-5',
  },
  { id: 'account', label: '账号安全', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6' },
  { id: 'audit', label: '操作日志', icon: 'M12 7v5l3 2 M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18z' },
]

const phase = ref('checking') // checking | login | ready
const me = ref(null)
const csrf = ref('')
const tab = ref('overview')

// ---------- 轻提示 ----------
const toast = ref(null)
let toastTimer = 0
function notify(text, type = 'ok') {
  toast.value = { text, type }
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toast.value = null
  }, 3400)
}

// ---------- 统一请求封装 ----------
async function api(path, { method = 'GET', body } = {}) {
  const headers = {}
  if (body !== undefined) headers['content-type'] = 'application/json'
  if (method !== 'GET' && csrf.value) headers['x-admin-csrf'] = csrf.value
  let r
  try {
    r = await fetch('/api/admin/' + path, {
      method,
      headers,
      credentials: 'same-origin',
      cache: 'no-store',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('网络异常，请检查连接后重试')
  }
  let data = null
  try {
    data = await r.json()
  } catch {
    /* ignore */
  }
  if (!r.ok) {
    if (r.status === 401 && path !== 'login') {
      phase.value = 'login'
      me.value = null
      csrf.value = ''
    }
    const e = new Error((data && (data.message || data.error)) || '请求失败（' + r.status + '）')
    e.status = r.status
    e.data = data
    throw e
  }
  return data
}

// ---------- 登录 ----------
const login = reactive({ username: '', password: '', totp: '' })
const loginErr = ref('')
const loginBusy = ref(false)
const showPwd = ref(false)
const totpRequired = ref(false)
const loginView = ref('login') // login | forgot | reset
const loginNotice = ref('')
const forgotForm = reactive({ username: '' })
const forgotErr = ref('')
const forgotBusy = ref(false)
const resetForm = reactive({ username: '', code: '', password: '', confirm: '' })
const resetErr = ref('')
const resetBusy = ref(false)
const resetNotice = ref('')

function openForgot() {
  loginErr.value = ''
  loginNotice.value = ''
  forgotErr.value = ''
  forgotForm.username = login.username.trim()
  loginView.value = 'forgot'
}
function backToLogin() {
  loginView.value = 'login'
  forgotErr.value = ''
  resetErr.value = ''
}
async function requestReset() {
  if (forgotBusy.value) return
  forgotErr.value = ''
  const username = forgotForm.username.trim()
  if (!username) {
    forgotErr.value = '请输入管理员账号'
    return
  }
  forgotBusy.value = true
  try {
    const d = await api('password/forgot', { method: 'POST', body: { username } })
    resetForm.username = username
    resetForm.code = ''
    resetForm.password = ''
    resetForm.confirm = ''
    resetErr.value = ''
    resetNotice.value = d.message || '验证码已发送到后台绑定的通知邮箱，10 分钟内有效'
    loginView.value = 'reset'
  } catch (e) {
    forgotErr.value = e.message
  } finally {
    forgotBusy.value = false
  }
}
async function submitReset() {
  if (resetBusy.value) return
  resetErr.value = ''
  const username = resetForm.username.trim()
  const code = resetForm.code.trim()
  if (!username) {
    resetErr.value = '请输入管理员账号'
    return
  }
  if (!/^\d{6}$/.test(code)) {
    resetErr.value = '请输入 6 位数字验证码'
    return
  }
  if (resetForm.password.length < 8 || resetForm.password.length > 128) {
    resetErr.value = '新密码长度需为 8–128 位'
    return
  }
  if (!/[A-Za-z]/.test(resetForm.password) || !/\d/.test(resetForm.password)) {
    resetErr.value = '新密码需同时包含字母和数字'
    return
  }
  if (resetForm.password !== resetForm.confirm) {
    resetErr.value = '两次输入的新密码不一致'
    return
  }
  resetBusy.value = true
  try {
    const d = await api('password/reset', { method: 'POST', body: { username, code, newPassword: resetForm.password } })
    login.username = username
    login.password = ''
    login.totp = ''
    totpRequired.value = false
    loginErr.value = ''
    loginNotice.value = d.message || '密码已重置，请使用新密码登录'
    resetForm.code = ''
    resetForm.password = ''
    resetForm.confirm = ''
    resetNotice.value = ''
    loginView.value = 'login'
  } catch (e) {
    resetErr.value = e.message
  } finally {
    resetBusy.value = false
  }
}

async function doLogin() {
  if (loginBusy.value) return
  loginErr.value = ''
  loginNotice.value = ''
  if (!login.username.trim() || !login.password) {
    loginErr.value = '请输入账号和密码'
    return
  }
  if (totpRequired.value && !login.totp.trim()) {
    loginErr.value = '请输入两步验证码'
    return
  }
  loginBusy.value = true
  try {
    const body = { username: login.username.trim(), password: login.password }
    if (login.totp.trim()) body.totp = login.totp.trim()
    const d = await api('login', { method: 'POST', body })
    me.value = d
    csrf.value = d.csrf
    login.password = ''
    login.totp = ''
    totpRequired.value = false
    phase.value = 'ready'
    await bootstrapData()
  } catch (e) {
    if (e.data?.totpRequired) totpRequired.value = true
    loginErr.value = e.message
  } finally {
    loginBusy.value = false
  }
}

async function doLogout() {
  try {
    await api('logout', { method: 'POST', body: {} })
  } catch {
    /* 已失效也视为退出成功 */
  }
  me.value = null
  csrf.value = ''
  overview.value = null
  auditItems.value = []
  adsItems.value = []
  adEditing.value = null
  monitorData.value = null
  restorePayload.value = null
  restoreFile.value = ''
  restoreErr.value = ''
  totpSetup.value = null
  totpRecovery.value = []
  totpCodeInput.value = ''
  totpErr.value = ''
  totpDisable.password = ''
  totpDisable.code = ''
  login.totp = ''
  totpRequired.value = false
  loginView.value = 'login'
  loginNotice.value = ''
  forgotErr.value = ''
  resetErr.value = ''
  resetNotice.value = ''
  tab.value = 'overview'
  confirmReset.value = false
  phase.value = 'login'
}

// ---------- 概览 ----------
const overview = ref(null)
const overviewLoading = ref(false)

async function loadOverview(silent = false) {
  if (!silent) overviewLoading.value = true
  try {
    overview.value = await api('overview')
  } catch (e) {
    if (!silent && e.status !== 401) notify(e.message, 'err')
  } finally {
    overviewLoading.value = false
  }
}

const st = computed(() => overview.value?.stats || null)
const sys = computed(() => overview.value?.system || null)
const eff = computed(() => overview.value?.settings || null)
const successRate = computed(() =>
  st.value && st.value.total ? ((st.value.ok / st.value.total) * 100).toFixed(1) + '%' : '—',
)
const peakSeries = computed(() => Math.max(0, ...(st.value?.series || []).map((x) => x.count)))
const maxSeries = computed(() => Math.max(1, peakSeries.value))
const catRows = computed(() =>
  CAT_ORDER.map((k) => ({ key: k, label: CAT_LABELS[k], count: st.value?.byCategory?.[k] || 0 })),
)
const catMax = computed(() => Math.max(1, ...catRows.value.map((r) => r.count)))
const statusRows = computed(() =>
  STATUS_ORDER.map((k) => ({ key: k, label: STATUS_LABELS[k], count: st.value?.byStatus?.[k] || 0 })),
)
const statusMax = computed(() => Math.max(1, ...statusRows.value.map((r) => r.count)))
const secRows = computed(() =>
  SEC_ORDER.map((k) => ({ key: k, label: SEC_LABELS[k], count: st.value?.security?.[k] || 0 })),
)
const totalBlocks = computed(() => SEC_ORDER.reduce((a, k) => a + (st.value?.security?.[k] || 0), 0))
const trend = computed(() => st.value?.series || [])
const dailyRange = ref(7)
const daily = computed(() => (st.value?.daily || []).slice(-dailyRange.value))
const maxDaily = computed(() => Math.max(1, ...daily.value.map((d) => d.total)))
const showDailyLabel = (i) =>
  daily.value.length <= 7 || i === 0 || i === daily.value.length - 1 || i % 5 === daily.value.length % 5

const confirmReset = ref(false)
const acting = ref('')

async function resetStats() {
  if (acting.value) return
  acting.value = 'reset'
  try {
    const d = await api('reset-stats', { method: 'POST', body: {} })
    if (overview.value && d.stats) overview.value = { ...overview.value, stats: d.stats }
    confirmReset.value = false
    notify('当前进程统计已重置，运行时长重新计时；每日历史聚合仍保留')
    if (tab.value === 'audit') loadAudit()
  } catch (e) {
    notify(e.message, 'err')
  } finally {
    acting.value = ''
  }
}

async function clearCache() {
  if (acting.value) return
  acting.value = 'cache'
  try {
    const d = await api('clear-cache', { method: 'POST', body: {} })
    notify(`已清空内存缓存（${d.cleared} 条）`)
    loadOverview(true)
    if (tab.value === 'audit') loadAudit()
  } catch (e) {
    notify(e.message, 'err')
  } finally {
    acting.value = ''
  }
}

// ---------- 运行配置（安全 / 限流 / IP 名单共用一份表单） ----------
const form = reactive({
  securityEnabled: true,
  hotlinkEnabled: true,
  hotlinkMode: 'block',
  hotlinkAllowText: '',
  ratePerMin: { api: 60, registry: 240, npm: 1200, speed: 20, download: 300, static: 600 },
  burstFactor: 1.5,
  maxConnPerIp: 24,
  maxGlobalStreams: 256,
  dailyMb: 0,
  whitelistText: '',
  blockedText: '',
  notifyEnabled: true,
  notifyToText: '',
  notifyLogin: true,
  notifyPassword: true,
  notifySecurity: true,
  notifyMonitor: true,
  notifyOps: true,
  backupEnabled: true,
  backupHour: 3,
  backupKeep: 14,
  opsAlertEnabled: true,
  opsTlsWarnDays: 14,
  opsDiskWarnPercent: 85,
  opsMemWarnPercent: 85,
  opsTrafficWarnGB: 0,
  opsCooldownMin: 360,
})
const defaults = ref(null)
const baseline = ref('')
const saving = ref(false)

function splitLines(s) {
  return String(s || '')
    .split(/[\n,]/)
    .map((x) => x.trim())
    .filter(Boolean)
}
function toPayload() {
  return {
    securityEnabled: !!form.securityEnabled,
    hotlinkEnabled: !!form.hotlinkEnabled,
    hotlinkMode: form.hotlinkMode === 'log' ? 'log' : 'block',
    hotlinkAllow: splitLines(form.hotlinkAllowText).map((s) => s.toLowerCase()),
    ratePerMin: Object.fromEntries(RATE_KEYS.map((k) => [k, Math.round(Number(form.ratePerMin[k]) || 0)])),
    burstFactor: Number(form.burstFactor),
    maxConnPerIp: Math.round(Number(form.maxConnPerIp) || 0),
    maxGlobalStreams: Math.round(Number(form.maxGlobalStreams) || 0),
    dailyBytesPerIp: Math.round((Number(form.dailyMb) || 0) * 1024 * 1024),
    whitelistIps: splitLines(form.whitelistText),
    blockedIps: splitLines(form.blockedText),
    notifyEnabled: !!form.notifyEnabled,
    notifyTo: splitLines(form.notifyToText),
    notifyLogin: !!form.notifyLogin,
    notifyPassword: !!form.notifyPassword,
    notifySecurity: !!form.notifySecurity,
    notifyMonitor: !!form.notifyMonitor,
    notifyOps: !!form.notifyOps,
    backupEnabled: !!form.backupEnabled,
    backupHour: Math.round(Number(form.backupHour) || 0),
    backupKeep: Math.round(Number(form.backupKeep) || 14),
    opsAlertEnabled: !!form.opsAlertEnabled,
    opsTlsWarnDays: Math.round(Number(form.opsTlsWarnDays) || 14),
    opsDiskWarnPercent: Math.round(Number(form.opsDiskWarnPercent) || 85),
    opsMemWarnPercent: Math.round(Number(form.opsMemWarnPercent) || 85),
    opsTrafficWarnGB: Number(form.opsTrafficWarnGB) || 0,
    opsCooldownMin: Math.round(Number(form.opsCooldownMin) || 360),
  }
}
function fillForm(s) {
  form.securityEnabled = !!s.securityEnabled
  form.hotlinkEnabled = !!s.hotlinkEnabled
  form.hotlinkMode = s.hotlinkMode === 'log' ? 'log' : 'block'
  form.hotlinkAllowText = (s.hotlinkAllow || []).join('\n')
  for (const k of RATE_KEYS) form.ratePerMin[k] = s.ratePerMin?.[k] ?? 0
  form.burstFactor = s.burstFactor
  form.maxConnPerIp = s.maxConnPerIp
  form.maxGlobalStreams = s.maxGlobalStreams
  form.dailyMb = Math.round(((s.dailyBytesPerIp || 0) / 1024 / 1024) * 100) / 100
  form.whitelistText = (s.whitelistIps || []).join('\n')
  form.blockedText = (s.blockedIps || []).join('\n')
  form.notifyEnabled = s.notifyEnabled !== false
  form.notifyToText = (s.notifyTo || []).join('\n')
  form.notifyLogin = s.notifyLogin !== false
  form.notifyPassword = s.notifyPassword !== false
  form.notifySecurity = s.notifySecurity !== false
  form.notifyMonitor = s.notifyMonitor !== false
  form.notifyOps = s.notifyOps !== false
  form.backupEnabled = s.backupEnabled !== false
  form.backupHour = Number.isFinite(Number(s.backupHour)) ? Number(s.backupHour) : 3
  form.backupKeep = Number.isFinite(Number(s.backupKeep)) ? Number(s.backupKeep) : 14
  form.opsAlertEnabled = s.opsAlertEnabled !== false
  form.opsTlsWarnDays = Number.isFinite(Number(s.opsTlsWarnDays)) ? Number(s.opsTlsWarnDays) : 14
  form.opsDiskWarnPercent = Number.isFinite(Number(s.opsDiskWarnPercent)) ? Number(s.opsDiskWarnPercent) : 85
  form.opsMemWarnPercent = Number.isFinite(Number(s.opsMemWarnPercent)) ? Number(s.opsMemWarnPercent) : 85
  form.opsTrafficWarnGB = Number.isFinite(Number(s.opsTrafficWarnGB)) ? Number(s.opsTrafficWarnGB) : 0
  form.opsCooldownMin = Number.isFinite(Number(s.opsCooldownMin)) ? Number(s.opsCooldownMin) : 360
  baseline.value = JSON.stringify(toPayload())
}
const dirty = computed(() => JSON.stringify(toPayload()) !== baseline.value)
const isConfigTab = computed(() => ['security', 'rates', 'ips', 'mail', 'backup', 'ops'].includes(tab.value))
const blockedCount = computed(() => splitLines(form.blockedText).length)
const whitelistCount = computed(() => splitLines(form.whitelistText).length)

async function loadSettings() {
  try {
    const d = await api('settings')
    defaults.value = d.defaults
    fillForm(d.settings)
  } catch (e) {
    if (e.status !== 401) notify(e.message, 'err')
  }
}

async function saveSettings() {
  if (saving.value) return
  saving.value = true
  try {
    const d = await api('settings', { method: 'PUT', body: { settings: toPayload() } })
    const fresh = await api('settings')
    defaults.value = fresh.defaults
    fillForm(fresh.settings)
    if (d.warning) notify(d.warning, 'err')
    else notify('配置已保存并立即生效')
    loadOverview(true)
  } catch (e) {
    notify(e.message, 'err')
  } finally {
    saving.value = false
  }
}

function discardChanges() {
  if (!baseline.value) return
  try {
    fillForm(JSON.parse(baseline.value))
  } catch {
    /* ignore */
  }
}

function restoreDefaults() {
  if (!defaults.value) return
  fillForm(defaults.value)
  notify('已填入环境默认值，点击“保存并应用”后才会生效')
}

// ---------- 邮件通知 ----------
const mailInfo = computed(() => overview.value?.mail || null)
const mailTesting = ref(false)
async function sendTestMail() {
  if (mailTesting.value) return
  const to = splitLines(form.notifyToText)
  if (!to.length) {
    notify('请先填写收件邮箱', 'err')
    return
  }
  mailTesting.value = true
  try {
    await api('mail/test', { method: 'POST', body: { to } })
    notify('测试邮件已发送，请查收邮箱')
    loadOverview(true)
  } catch (e) {
    notify(e.message, 'err')
  } finally {
    mailTesting.value = false
  }
}

// ---------- 广告管理 ----------
const adsItems = ref([])
const adsMeta = ref({
  slots: [
    { id: 'home_top', label: '首页顶部', desc: 'Hero 标题下方、链接转换器上方' },
    { id: 'home_mid', label: '首页中部', desc: '节点测速与仓库解析之间' },
    { id: 'global_footer', label: '全站页脚上方', desc: '所有公开页面的页脚之前' },
  ],
  types: [
    { id: 'image', label: '图片广告', desc: '展示图片横幅，可点击跳转' },
    { id: 'text', label: '文字广告', desc: '标题 + 描述 + 按钮样式卡片' },
    { id: 'html', label: 'HTML 代码', desc: '自定义 HTML / 广告脚本，在沙箱 iframe 中渲染' },
  ],
})
const adsLoading = ref(false)
const adSaving = ref(false)
const adEditing = ref(null)

function blankAd() {
  return {
    name: '',
    type: 'image',
    slot: 'home_top',
    enabled: true,
    newTab: true,
    sort: 100,
    imageUrl: '',
    linkUrl: '',
    alt: '',
    textTitle: '',
    textBody: '',
    cta: '',
    html: '',
    height: 120,
  }
}
function editAd(ad) {
  adEditing.value = { ...blankAd(), ...ad }
}

async function loadAds() {
  if (adsLoading.value) return
  adsLoading.value = true
  try {
    const d = await api('ads')
    adsItems.value = d.items || []
    adsMeta.value = { slots: d.slots || [], types: d.types || [] }
  } catch (e) {
    if (e.status !== 401) notify(e.message, 'err')
  } finally {
    adsLoading.value = false
  }
}

async function saveAd() {
  if (adSaving.value || !adEditing.value) return
  adSaving.value = true
  try {
    const f = adEditing.value
    const payload = {
      ...f,
      sort: Math.round(Number(f.sort) || 0),
      height: Math.round(Number(f.height) || 120),
    }
    let d
    if (f.id) d = await api('ads/' + f.id, { method: 'PUT', body: payload })
    else d = await api('ads', { method: 'POST', body: payload })
    await loadAds()
    adEditing.value = null
    notify(f.id ? '广告已更新' : '广告已创建')
    if (d.warning) notify(d.warning, 'err')
    loadOverview(true)
  } catch (e) {
    notify(e.message, 'err')
  } finally {
    adSaving.value = false
  }
}

async function toggleAd(ad) {
  if (adSaving.value) return
  adSaving.value = true
  try {
    await api('ads/' + ad.id, { method: 'PUT', body: { ...ad, enabled: !ad.enabled } })
    await loadAds()
    notify(ad.enabled ? '广告已停用' : '广告已启用')
  } catch (e) {
    notify(e.message, 'err')
  } finally {
    adSaving.value = false
  }
}

async function removeAd(ad) {
  if (adSaving.value) return
  if (!window.confirm(`确定删除广告「${ad.name}」吗？删除后不可恢复。`)) return
  adSaving.value = true
  try {
    await api('ads/' + ad.id, { method: 'DELETE' })
    if (adEditing.value && adEditing.value.id === ad.id) adEditing.value = null
    await loadAds()
    notify('广告已删除')
  } catch (e) {
    notify(e.message, 'err')
  } finally {
    adSaving.value = false
  }
}

const adSlotLabel = (id) => adsMeta.value.slots.find((x) => x.id === id)?.label || id
const adSlotDesc = (id) => adsMeta.value.slots.find((x) => x.id === id)?.desc || ''
const adTypeLabel = (id) => adsMeta.value.types.find((x) => x.id === id)?.label || id
function adClickRate(ad) {
  const views = Number(ad.stats?.views || 0)
  const clicks = Number(ad.stats?.clicks || 0)
  if (!views) return '—'
  return ((clicks / views) * 100).toFixed(1) + '%'
}
function adSummary(ad) {
  if (ad.type === 'image') return ad.imageUrl || '未填写图片地址'
  if (ad.type === 'text') return [ad.textTitle, ad.textBody].filter(Boolean).join(' — ') || '未填写文案'
  return (ad.html || '').replace(/\s+/g, ' ').slice(0, 140) || '未填写 HTML'
}

// ---------- 节点自动巡检 ----------
const monitorData = ref(null)
const monitorLoading = ref(false)
const monitorSaving = ref(false)
const monitorRunning = ref(false)
const monitorForm = reactive({
  enabled: true,
  intervalSec: 300,
  timeoutMs: 8000,
  failureThreshold: 2,
  recoveryNotify: true,
  nodes: [],
})

function fillMonitorForm(cfg) {
  const c = cfg || {}
  monitorForm.enabled = c.enabled !== false
  monitorForm.intervalSec = c.intervalSec ?? 300
  monitorForm.timeoutMs = c.timeoutMs ?? 8000
  monitorForm.failureThreshold = c.failureThreshold ?? 2
  monitorForm.recoveryNotify = c.recoveryNotify !== false
  monitorForm.nodes = (c.nodes || []).map((n) => ({ id: n.id, name: n.name, url: n.url, enabled: n.enabled !== false }))
}
async function loadMonitor() {
  if (monitorLoading.value) return
  monitorLoading.value = true
  try {
    const d = await api('monitor')
    monitorData.value = d
    fillMonitorForm(d.config)
  } catch (e) {
    if (e.status !== 401) notify(e.message, 'err')
  } finally {
    monitorLoading.value = false
  }
}
function monitorPayload() {
  return {
    enabled: !!monitorForm.enabled,
    intervalSec: Math.round(Number(monitorForm.intervalSec) || 0),
    timeoutMs: Math.round(Number(monitorForm.timeoutMs) || 0),
    failureThreshold: Math.round(Number(monitorForm.failureThreshold) || 0),
    recoveryNotify: !!monitorForm.recoveryNotify,
    nodes: monitorForm.nodes.map((n) => ({
      id: n.id,
      name: String(n.name || '').trim(),
      url: String(n.url || '').trim(),
      enabled: !!n.enabled,
    })),
  }
}
async function saveMonitor() {
  if (monitorSaving.value) return
  monitorSaving.value = true
  try {
    const d = await api('monitor', { method: 'PUT', body: { config: monitorPayload() } })
    monitorData.value = d
    fillMonitorForm(d.config)
    notify('节点巡检配置已保存并重新计时')
    loadAudit()
  } catch (e) {
    notify(e.message, 'err')
  } finally {
    monitorSaving.value = false
  }
}
async function runMonitorNow() {
  if (monitorRunning.value) return
  monitorRunning.value = true
  try {
    const d = await api('monitor/run', { method: 'POST', body: {} })
    monitorData.value = d
    notify('节点巡检已完成')
    loadAudit()
  } catch (e) {
    notify(e.message, 'err')
  } finally {
    monitorRunning.value = false
  }
}
const monitorNodes = computed(() => monitorData.value?.nodes || [])
function monitorStatusText(st) {
  if (st === 'up') return '正常'
  if (st === 'down') return '不可用'
  return '待检测'
}
function monitorUptime(n) {
  const s = n?.state
  if (!s || !s.checks) return '—'
  return Math.round((s.ok / s.checks) * 100) + '%'
}

// ---------- 站点字体 / 公告 / 维护模式 ----------
const SITE_FONT_OPTIONS = [
  {
    id: 'harmony',
    name: '鸿蒙字体',
    sub: 'HarmonyOS Sans SC',
    family: "'HarmonyOS Sans SC', sans-serif",
    note: '均衡清晰，默认字体',
  },
  { id: 'misans', name: '小米字体', sub: 'MiSans', family: "'MiSans', sans-serif", note: '简洁现代，字面开阔' },
  {
    id: 'oppo',
    name: 'OPPO 字体',
    sub: 'OPPO Sans 4.0',
    family: "'OPPO Sans 4.0', sans-serif",
    note: '圆润几何，阅读轻盈',
  },
]
const annLoading = ref(false)
const annSaving = ref(false)
const annForm = reactive({
  siteFont: 'harmony',
  announcementEnabled: false,
  announcementLevel: 'info',
  announcementTitle: '',
  announcementBody: '',
  announcementLink: '',
  maintenanceEnabled: false,
  maintenanceMessage: '站点正在维护，部分功能可能暂时不可用，请稍后重试。',
})
async function loadAnnouncement() {
  if (annLoading.value) return
  annLoading.value = true
  try {
    const d = await api('announcement')
    Object.assign(annForm, { ...annForm, ...(d.config || {}) })
  } catch (e) {
    if (e.status !== 401) notify(e.message, 'err')
  } finally {
    annLoading.value = false
  }
}
async function saveAnnouncement() {
  if (annSaving.value) return
  annSaving.value = true
  try {
    const d = await api('announcement', { method: 'PUT', body: { config: { ...annForm } } })
    Object.assign(annForm, d.config || {})
    if (d.warning) notify(d.warning, 'err')
    else notify('站点设置已更新，前台刷新后生效')
    loadAudit()
  } catch (e) {
    notify(e.message, 'err')
  } finally {
    annSaving.value = false
  }
}

// ---------- 备份恢复 ----------
const backupBusy = ref(false)
const backupList = ref([])
const backupLoading = ref(false)
const backupCreating = ref(false)
const backupMeta = ref({ enabled: true, hour: 3, keep: 14, lastAutoAt: null })
const opsStatus = ref(null)
const opsLoading = ref(false)
const opsChecking = ref(false)

async function loadBackups() {
  if (backupLoading.value) return
  backupLoading.value = true
  try {
    const d = await api('backups')
    backupList.value = d.items || []
    backupMeta.value = { enabled: !!d.enabled, hour: d.hour, keep: d.keep, lastAutoAt: d.lastAutoAt || null }
  } catch (e) {
    if (e.status !== 401) notify(e.message, 'err')
  } finally {
    backupLoading.value = false
  }
}
async function createBackupNow() {
  if (backupCreating.value) return
  backupCreating.value = true
  try {
    const d = await api('backups', { method: 'POST', body: {} })
    backupList.value = d.items || []
    notify('已创建手动备份：' + d.item.name)
    loadAudit()
  } catch (e) {
    notify(e.message, 'err')
  } finally {
    backupCreating.value = false
  }
}
async function downloadBackupFile(name) {
  try {
    const r = await fetch('/api/admin/backups/' + encodeURIComponent(name), { credentials: 'same-origin', cache: 'no-store' })
    if (!r.ok) throw new Error('下载失败（HTTP ' + r.status + '）')
    const blob = await r.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1500)
  } catch (e) {
    notify(e.message, 'err')
  }
}
async function restoreBackupFile(name) {
  if (restoreBusy.value) return
  if (!window.confirm(`确定用备份「${name}」覆盖当前的站点配置、广告、公告、节点监控与操作日志吗？此操作不可撤销。`)) return
  restoreBusy.value = true
  try {
    const d = await api('backups/' + encodeURIComponent(name) + '/restore', { method: 'POST', body: {} })
    notify('备份恢复成功：' + (d.summary || []).join('、'))
    if (d.warning) notify(d.warning, 'err')
    await bootstrapData()
    await Promise.all([loadAds(), loadAnnouncement(), loadMonitor(), loadAudit(), loadBackups()])
  } catch (e) {
    notify(e.message, 'err')
  } finally {
    restoreBusy.value = false
  }
}
async function deleteBackupFile(name) {
  if (!window.confirm(`确定删除备份「${name}」吗？删除后无法恢复。`)) return
  try {
    const d = await api('backups/' + encodeURIComponent(name), { method: 'DELETE' })
    backupList.value = d.items || []
    notify('备份已删除')
    loadAudit()
  } catch (e) {
    notify(e.message, 'err')
  }
}
async function loadOps() {
  if (opsLoading.value) return
  opsLoading.value = true
  try {
    opsStatus.value = await api('ops')
  } catch (e) {
    if (e.status !== 401) notify(e.message, 'err')
  } finally {
    opsLoading.value = false
  }
}
async function runOpsCheck() {
  if (opsChecking.value) return
  opsChecking.value = true
  try {
    const d = await api('ops/check', { method: 'POST', body: {} })
    opsStatus.value = d
    const n = (d.alerts || []).length
    notify(n ? `检查完成：当前有 ${n} 项异常` : '检查完成：所有指标正常', n ? 'err' : 'ok')
    loadAudit()
  } catch (e) {
    notify(e.message, 'err')
  } finally {
    opsChecking.value = false
  }
}

const restoreBusy = ref(false)
const restoreFile = ref('')
const restorePayload = ref(null)
const restoreErr = ref('')
const backupInputKey = ref(0)
async function exportBackup() {
  if (backupBusy.value) return
  backupBusy.value = true
  try {
    const d = await api('backup')
    const blob = new Blob([JSON.stringify(d, null, 2)], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    const p = (n) => String(n).padStart(2, '0')
    const now = new Date()
    const stamp = `${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}`
    a.href = url
    a.download = `gh-proxy-backup-${stamp}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1500)
    notify('备份文件已导出（不含管理员密码、TOTP 密钥与 Mailgun 密钥）')
    loadAudit()
  } catch (e) {
    notify(e.message, 'err')
  } finally {
    backupBusy.value = false
  }
}
function onRestoreFile(e) {
  const f = e.target.files && e.target.files[0]
  restoreFile.value = f ? f.name : ''
  restorePayload.value = null
  restoreErr.value = ''
  if (!f) return
  if (f.size > 4 * 1024 * 1024) {
    restoreErr.value = '备份文件过大（上限 4MB）'
    return
  }
  const reader = new FileReader()
  reader.onload = () => {
    try {
      const p = JSON.parse(String(reader.result || ''))
      if (!p || p.app !== 'gh-proxy' || !p.data || typeof p.data !== 'object') {
        throw new Error('不是 GH-Proxy 导出的备份文件')
      }
      restorePayload.value = p
    } catch (err) {
      restoreErr.value = err.message || 'JSON 解析失败'
    }
  }
  reader.onerror = () => {
    restoreErr.value = '读取文件失败'
  }
  reader.readAsText(f)
}
async function restoreBackup() {
  if (!restorePayload.value || restoreBusy.value) return
  if (!window.confirm('确定用该备份覆盖当前的站点配置、广告、公告、节点监控与审计日志吗？此操作不可撤销。')) return
  restoreBusy.value = true
  restoreErr.value = ''
  try {
    const d = await api('backup/restore', { method: 'POST', body: { backup: restorePayload.value } })
    notify('备份恢复成功：' + (d.summary || []).join('、'))
    if (d.warning) notify(d.warning, 'err')
    restorePayload.value = null
    restoreFile.value = ''
    restoreErr.value = ''
    backupInputKey.value++
    await bootstrapData()
    await Promise.all([loadAds(), loadAnnouncement(), loadMonitor(), loadAudit()])
  } catch (e) {
    restoreErr.value = e.message
    notify(e.message, 'err')
  } finally {
    restoreBusy.value = false
  }
}

// ---------- 两步验证 TOTP ----------
const totpSetup = ref(null)
const totpCodeInput = ref('')
const totpBusy = ref(false)
const totpErr = ref('')
const totpRecovery = ref([])
const totpDisable = reactive({ password: '', code: '' })
const copiedKey = ref('')
async function copyText(text, key) {
  if (!text) return
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    ta.remove()
  }
  copiedKey.value = key
  setTimeout(() => {
    if (copiedKey.value === key) copiedKey.value = ''
  }, 1600)
}
async function startTotp() {
  if (totpBusy.value) return
  totpBusy.value = true
  totpErr.value = ''
  totpRecovery.value = []
  try {
    const d = await api('totp/setup', { method: 'POST', body: {} })
    totpSetup.value = d
    totpCodeInput.value = ''
  } catch (e) {
    totpErr.value = e.message
  } finally {
    totpBusy.value = false
  }
}
async function enableTotp() {
  if (totpBusy.value || !totpSetup.value) return
  totpErr.value = ''
  const code = String(totpCodeInput.value || '').replace(/\s+/g, '')
  if (!/^\d{6}$/.test(code)) {
    totpErr.value = '请输入 6 位数字验证码'
    return
  }
  totpBusy.value = true
  try {
    const d = await api('totp/enable', { method: 'POST', body: { code } })
    me.value = d
    csrf.value = d.csrf
    totpRecovery.value = d.recoveryCodes || []
    totpSetup.value = null
    totpCodeInput.value = ''
    totpErr.value = ''
    notify('两步验证已开启，请妥善保存恢复码')
  } catch (e) {
    totpErr.value = e.message
  } finally {
    totpBusy.value = false
  }
}
async function disableTotp() {
  if (totpBusy.value) return
  totpErr.value = ''
  if (!totpDisable.password || !totpDisable.code) {
    totpErr.value = '请输入当前密码与两步验证码（或恢复码）'
    return
  }
  totpBusy.value = true
  try {
    const d = await api('totp/disable', {
      method: 'POST',
      body: { password: totpDisable.password, code: totpDisable.code.trim() },
    })
    me.value = d
    csrf.value = d.csrf
    totpDisable.password = ''
    totpDisable.code = ''
    totpRecovery.value = []
    totpSetup.value = null
    totpErr.value = ''
    notify('两步验证已关闭')
  } catch (e) {
    totpErr.value = e.message
  } finally {
    totpBusy.value = false
  }
}

// ---------- 账号安全 ----------
const pwd = reactive({ current: '', next: '', confirm: '' })
const pwdErr = ref('')
const pwdBusy = ref(false)

async function changePassword() {
  if (pwdBusy.value) return
  pwdErr.value = ''
  if (!pwd.current || !pwd.next) {
    pwdErr.value = '请填写当前密码和新密码'
    return
  }
  if (pwd.next.length < 8 || pwd.next.length > 128) {
    pwdErr.value = '新密码长度需为 8–128 位'
    return
  }
  if (!/[A-Za-z]/.test(pwd.next) || !/\d/.test(pwd.next)) {
    pwdErr.value = '新密码需同时包含字母和数字'
    return
  }
  if (pwd.next === pwd.current) {
    pwdErr.value = '新密码不能与当前密码相同'
    return
  }
  if (pwd.next !== pwd.confirm) {
    pwdErr.value = '两次输入的新密码不一致'
    return
  }
  pwdBusy.value = true
  try {
    const d = await api('password', { method: 'POST', body: { currentPassword: pwd.current, newPassword: pwd.next } })
    me.value = d
    csrf.value = d.csrf
    pwd.current = ''
    pwd.next = ''
    pwd.confirm = ''
    notify('密码已修改，其他已登录会话已失效')
  } catch (e) {
    pwdErr.value = e.message
  } finally {
    pwdBusy.value = false
  }
}

// ---------- 操作日志 ----------
const auditItems = ref([])
const auditLoading = ref(false)

async function loadAudit() {
  auditLoading.value = true
  try {
    const d = await api('audit?limit=100')
    auditItems.value = d.items || []
  } catch (e) {
    if (e.status !== 401) notify(e.message, 'err')
  } finally {
    auditLoading.value = false
  }
}

// ---------- 初始化与轮询 ----------
let poll = 0
function syncPoll() {
  clearInterval(poll)
  poll = 0
  if (phase.value === 'ready' && tab.value === 'overview') {
    poll = setInterval(() => {
      loadOverview(true)
    }, 15000)
  }
}

async function bootstrapData() {
  await Promise.all([loadOverview(), loadSettings()])
  if (tab.value === 'audit') loadAudit()
  syncPoll()
}

watch([phase, tab], ([p, t], [oldP, oldT]) => {
  syncPoll()
  if (p === 'ready' && t === 'audit' && oldT !== 'audit') loadAudit()
  if (p === 'ready' && t === 'ads' && oldT !== 'ads') loadAds()
  if (p === 'ready' && t === 'site' && oldT !== 'site') loadAnnouncement()
  if (p === 'ready' && t === 'monitor' && oldT !== 'monitor') loadMonitor()
  if (p === 'ready' && t === 'backup' && oldT !== 'backup') loadBackups()
  if (p === 'ready' && t === 'ops' && oldT !== 'ops') loadOps()
})

onMounted(async () => {
  try {
    const d = await api('me')
    me.value = d
    csrf.value = d.csrf
    phase.value = 'ready'
    await bootstrapData()
  } catch {
    phase.value = 'login'
  }
  syncPoll()
})

onBeforeUnmount(() => {
  clearInterval(poll)
  clearTimeout(toastTimer)
})

// ---------- 格式化 ----------
const fmtNum = (n) => Number(n || 0).toLocaleString('en-US')
function fmtBytes(b) {
  b = Number(b || 0)
  if (b < 1024) return b + ' B'
  const u = ['KB', 'MB', 'GB', 'TB']
  let i = -1
  do {
    b /= 1024
    i++
  } while (b >= 1024 && i < u.length - 1)
  return b.toFixed(b >= 100 ? 0 : 1) + ' ' + u[i]
}
function fmtUptime(ms) {
  const s = Math.max(0, Math.floor((ms || 0) / 1000))
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  if (d) return `${d} 天 ${h} 小时`
  if (h) return `${h} 小时 ${m} 分`
  if (m) return `${m} 分 ${s % 60} 秒`
  return `${s} 秒`
}
function fmtTime(t) {
  if (!t) return '—'
  const d = new Date(t)
  if (Number.isNaN(d.getTime())) return '—'
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}
function fmtClock(t) {
  const d = new Date(t)
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')
}
</script>

<template>
  <!-- 登录状态检查中 -->
  <div v-if="phase === 'checking'" class="admin-wrap login-mode">
    <div class="adm-checking">正在验证登录状态…</div>
  </div>

  <!-- 登录页 -->
  <div v-else-if="phase === 'login'" class="admin-wrap login-mode">
    <button
      type="button"
      class="login-theme-btn"
      :title="isDark ? '切换浅色' : '切换深色'"
      :aria-label="isDark ? '切换浅色' : '切换深色'"
      @click="toggleTheme"
    >
      <svg
        v-if="isDark"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        width="18"
        height="18"
        aria-hidden="true"
      >
        <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z" />
      </svg>
      <svg
        v-else
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        width="18"
        height="18"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    </button>
    <form v-if="loginView === 'login'" class="adm-login-card" @submit.prevent="doLogin">
      <div class="adm-login-brand">
        <svg viewBox="0 0 32 32" width="40" height="40" aria-hidden="true">
          <defs>
            <linearGradient id="admBrandGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="var(--brand-3)" />
              <stop offset="1" stop-color="var(--brand-1)" />
            </linearGradient>
          </defs>
          <rect
            x="2.5"
            y="2.5"
            width="27"
            height="27"
            rx="8"
            fill="var(--icon-bg)"
            stroke="url(#admBrandGrad)"
            stroke-width="1.6"
          />
          <path d="M17.2 7 11 17.4h4.1l-1.1 7.6L20.9 14.6h-4.1l.4-7.6z" fill="url(#admBrandGrad)" />
        </svg>
        <div>
          <h1>GH-Proxy 管理后台</h1>
          <p>管理员登录后可查看运行统计并调整站点配置</p>
        </div>
      </div>

      <div class="field">
        <label for="adm-user">管理员账号</label>
        <input
          id="adm-user"
          v-model="login.username"
          class="adm-input"
          type="text"
          autocomplete="username"
          spellcheck="false"
          placeholder="请输入账号"
        />
      </div>
      <div class="field">
        <div class="field-head">
          <label for="adm-pass">登录密码</label>
          <button type="button" class="linklike" @click="openForgot">忘记密码？</button>
        </div>
        <div class="pwd-wrap">
          <input
            id="adm-pass"
            v-model="login.password"
            class="adm-input"
            :type="showPwd ? 'text' : 'password'"
            autocomplete="current-password"
            placeholder="请输入密码"
          />
          <button
            type="button"
            class="pwd-eye"
            :aria-label="showPwd ? '隐藏密码' : '显示密码'"
            @click="showPwd = !showPwd"
          >
            <svg
              v-if="showPwd"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              width="17"
              height="17"
            >
              <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            <svg
              v-else
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              width="17"
              height="17"
            >
              <path
                d="M3 3l18 18 M10.6 6.2A10.4 10.4 0 0 1 12 6c6.4 0 10 6 10 6a17 17 0 0 1-3 3.7 M6.6 6.8A17 17 0 0 0 2 12s3.6 6 10 6a9.6 9.6 0 0 0 4.2-.9 M9.9 9.9a3 3 0 0 0 4.2 4.2"
              />
            </svg>
          </button>
        </div>
      </div>

      <div v-if="totpRequired" class="field">
        <label for="adm-totp">两步验证码</label>
        <input
          id="adm-totp"
          v-model="login.totp"
          class="adm-input"
          type="text"
          inputmode="numeric"
          autocomplete="one-time-code"
          spellcheck="false"
          maxlength="20"
          placeholder="6 位动态码或恢复码"
        />
      </div>

      <p v-if="loginNotice" class="adm-ok-box" role="status">{{ loginNotice }}</p>
      <p v-if="loginErr" class="adm-err" role="alert">{{ loginErr }}</p>

      <button class="adm-btn primary block" type="submit" :disabled="loginBusy">
        {{ loginBusy ? '正在登录…' : '登录' }}
      </button>

      <div class="adm-login-foot">
        <router-link to="/">返回站点首页</router-link>
      </div>
    </form>

    <form v-else-if="loginView === 'forgot'" class="adm-login-card" @submit.prevent="requestReset">
      <div class="adm-login-brand">
        <svg viewBox="0 0 32 32" width="40" height="40" aria-hidden="true">
          <defs>
            <linearGradient id="admBrandGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="var(--brand-3)" />
              <stop offset="1" stop-color="var(--brand-1)" />
            </linearGradient>
          </defs>
          <rect
            x="2.5"
            y="2.5"
            width="27"
            height="27"
            rx="8"
            fill="var(--icon-bg)"
            stroke="url(#admBrandGrad)"
            stroke-width="1.6"
          />
          <path d="M17.2 7 11 17.4h4.1l-1.1 7.6L20.9 14.6h-4.1l.4-7.6z" fill="url(#admBrandGrad)" />
        </svg>
        <div>
          <h1>找回登录密码</h1>
          <p>通过后台绑定的通知邮箱接收一次性验证码</p>
        </div>
      </div>

      <div class="field">
        <label for="forgot-user">管理员账号</label>
        <input
          id="forgot-user"
          v-model="forgotForm.username"
          class="adm-input"
          type="text"
          autocomplete="username"
          spellcheck="false"
          placeholder="请输入管理员账号"
        />
        <em>验证码将发送到后台“邮件通知”中配置的收件邮箱，10 分钟内有效；每 60 秒可重新发送一次。</em>
      </div>

      <p v-if="forgotErr" class="adm-err" role="alert">{{ forgotErr }}</p>

      <button class="adm-btn primary block" type="submit" :disabled="forgotBusy">
        {{ forgotBusy ? '正在发送…' : '发送重置验证码' }}
      </button>

      <div class="adm-login-foot">
        <button type="button" class="linklike" @click="backToLogin">← 返回登录</button>
      </div>
    </form>

    <form v-else class="adm-login-card" @submit.prevent="submitReset">
      <div class="adm-login-brand">
        <svg viewBox="0 0 32 32" width="40" height="40" aria-hidden="true">
          <defs>
            <linearGradient id="admBrandGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="var(--brand-3)" />
              <stop offset="1" stop-color="var(--brand-1)" />
            </linearGradient>
          </defs>
          <rect
            x="2.5"
            y="2.5"
            width="27"
            height="27"
            rx="8"
            fill="var(--icon-bg)"
            stroke="url(#admBrandGrad)"
            stroke-width="1.6"
          />
          <path d="M17.2 7 11 17.4h4.1l-1.1 7.6L20.9 14.6h-4.1l.4-7.6z" fill="url(#admBrandGrad)" />
        </svg>
        <div>
          <h1>重置登录密码</h1>
          <p>输入邮箱验证码并设置新密码</p>
        </div>
      </div>

      <p v-if="resetNotice" class="adm-ok-box" role="status">{{ resetNotice }}</p>

      <div class="field">
        <label for="reset-user">管理员账号</label>
        <input
          id="reset-user"
          v-model="resetForm.username"
          class="adm-input"
          type="text"
          autocomplete="username"
          spellcheck="false"
          placeholder="管理员账号"
        />
      </div>
      <div class="field">
        <label for="reset-code">邮箱验证码</label>
        <input
          id="reset-code"
          v-model="resetForm.code"
          class="adm-input"
          type="text"
          inputmode="numeric"
          autocomplete="one-time-code"
          spellcheck="false"
          maxlength="6"
          placeholder="6 位数字验证码"
        />
      </div>
      <div class="field">
        <label for="reset-pass">新密码</label>
        <input
          id="reset-pass"
          v-model="resetForm.password"
          class="adm-input"
          type="password"
          autocomplete="new-password"
          placeholder="8–128 位，需包含字母和数字"
        />
      </div>
      <div class="field">
        <label for="reset-pass2">确认新密码</label>
        <input
          id="reset-pass2"
          v-model="resetForm.confirm"
          class="adm-input"
          type="password"
          autocomplete="new-password"
          placeholder="再次输入新密码"
        />
        <em>重置后所有已登录后台的会话都会失效；若已开启两步验证，登录时仍需输入动态码。</em>
      </div>

      <p v-if="resetErr" class="adm-err" role="alert">{{ resetErr }}</p>

      <button class="adm-btn primary block" type="submit" :disabled="resetBusy">
        {{ resetBusy ? '正在重置…' : '重置密码' }}
      </button>

      <div class="adm-login-foot">
        <button type="button" class="linklike" @click="backToLogin">← 返回登录</button>
      </div>
    </form>
  </div>

  <!-- 管理台 -->
  <div v-else class="admin-wrap">
    <header class="adm-top">
      <div class="adm-brand">
        <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
          <rect
            x="2.5"
            y="2.5"
            width="27"
            height="27"
            rx="8"
            fill="var(--icon-bg)"
            stroke="var(--brand-2)"
            stroke-width="1.6"
          />
          <path d="M17.2 7 11 17.4h4.1l-1.1 7.6L20.9 14.6h-4.1l.4-7.6z" fill="var(--brand-1)" />
        </svg>
        <span>GH-Proxy</span>
        <span class="tag">管理后台</span>
      </div>
      <div class="adm-head-actions">
        <span class="adm-user">{{ me?.username }}</span>
        <router-link to="/" class="adm-ghost">返回站点</router-link>
        <button type="button" class="adm-ghost adm-icon" :title="isDark ? '切换浅色' : '切换深色'" @click="toggleTheme">
          <svg
            v-if="isDark"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            width="16"
            height="16"
          >
            <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z" />
          </svg>
          <svg
            v-else
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            width="16"
            height="16"
          >
            <circle cx="12" cy="12" r="4" />
            <path
              d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
            />
          </svg>
        </button>
        <button type="button" class="adm-ghost" @click="doLogout">退出登录</button>
      </div>
    </header>

    <div class="adm-body">
      <aside class="adm-side">
        <button
          v-for="t in TABS"
          :key="t.id"
          type="button"
          class="adm-tab"
          :class="{ on: tab === t.id }"
          @click="tab = t.id"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            width="17"
            height="17"
            aria-hidden="true"
          >
            <path :d="t.icon" />
          </svg>
          <span>{{ t.label }}</span>
        </button>
      </aside>

      <main class="adm-main">
        <!-- ============ 概览 ============ -->
        <template v-if="tab === 'overview'">
          <div class="adm-title-row">
            <div>
              <h2>运行概览</h2>
              <p>当前进程数据每 15 秒自动刷新；每日请求聚合按天落盘保留 90 天</p>
            </div>
            <button type="button" class="adm-btn ghost sm" :disabled="overviewLoading" @click="loadOverview()">
              {{ overviewLoading ? '刷新中…' : '立即刷新' }}
            </button>
          </div>

          <div v-if="!st" class="adm-card adm-empty">暂无统计数据</div>

          <template v-else>
            <div class="adm-stats">
              <div class="adm-stat">
                <span class="s-label">请求总数</span>
                <span class="s-value">{{ fmtNum(st.total) }}</span>
                <span class="s-sub">成功 {{ fmtNum(st.ok) }} · 失败 {{ fmtNum(st.error) }}</span>
              </div>
              <div class="adm-stat">
                <span class="s-label">请求成功率</span>
                <span class="s-value">{{ successRate }}</span>
                <span class="s-sub">按 HTTP 状态码 &lt; 400 统计</span>
              </div>
              <div class="adm-stat">
                <span class="s-label">累计出站流量</span>
                <span class="s-value">{{ fmtBytes(st.bytes) }}</span>
                <span class="s-sub">含下载、Registry、NPM 与测速</span>
              </div>
              <div class="adm-stat">
                <span class="s-label">运行时长</span>
                <span class="s-value">{{ fmtUptime(st.uptime) }}</span>
                <span class="s-sub">启动于 {{ fmtTime(st.startedAt) }}</span>
              </div>
            </div>

            <div class="adm-grid2">
              <section class="adm-card">
                <h3>流量分类分布</h3>
                <div v-for="r in catRows" :key="r.key" class="bar-row">
                  <span class="bar-label">{{ r.label }}</span>
                  <span class="bar-track"
                    ><span
                      class="bar-fill"
                      :style="{ width: Math.max(r.count ? 2 : 0, (r.count / catMax) * 100) + '%' }"
                    ></span
                  ></span>
                  <span class="bar-num">{{ fmtNum(r.count) }}</span>
                </div>
              </section>

              <section class="adm-card">
                <h3>响应状态分布</h3>
                <div v-for="r in statusRows" :key="r.key" class="bar-row">
                  <span class="bar-label">{{ r.label }}</span>
                  <span class="bar-track"
                    ><span
                      class="bar-fill"
                      :style="{ width: Math.max(r.count ? 2 : 0, (r.count / statusMax) * 100) + '%' }"
                    ></span
                  ></span>
                  <span class="bar-num">{{ fmtNum(r.count) }}</span>
                </div>
              </section>
            </div>

            <section class="adm-card">
              <h3>
                近 60 分钟请求趋势 <span class="h3-extra">峰值 {{ fmtNum(peakSeries) }} 次/分</span>
              </h3>
              <div class="trend">
                <div
                  v-for="(p, i) in trend"
                  :key="i"
                  class="trend-col"
                  :title="fmtNum(p.count) + ' 次 · ' + fmtClock(p.t)"
                >
                  <div class="trend-bar" :style="{ height: Math.max(3, (p.count / maxSeries) * 100) + '%' }"></div>
                </div>
              </div>
              <div class="trend-axis">
                <span>{{ trend.length ? fmtClock(trend[0].t) : '' }}</span>
                <span>每根柱为 1 分钟</span>
                <span>{{ trend.length ? fmtClock(trend[trend.length - 1].t) : '' }}</span>
              </div>
            </section>

            <section class="adm-card">
              <h3>近 7 / 30 天请求趋势 <span class="h3-extra">主站每日聚合 · Asia/Shanghai 自然日</span></h3>
              <div class="daily-toolbar">
                <span class="adm-desc" style="margin: 0">每日请求数（悬停柱子查看请求、错误与流量）</span>
                <div class="seg" role="radiogroup" aria-label="每日趋势范围">
                  <button type="button" :class="{ on: dailyRange === 7 }" @click="dailyRange = 7">近 7 天</button>
                  <button type="button" :class="{ on: dailyRange === 30 }" @click="dailyRange = 30">近 30 天</button>
                </div>
              </div>
              <div class="daily-chart" :class="{ dense: dailyRange === 30 }">
                <div
                  v-for="(d, i) in daily"
                  :key="d.date"
                  class="daily-col"
                  :title="`${d.date} · 请求 ${fmtNum(d.total)} · 错误 ${fmtNum(d.error)} · ${fmtBytes(d.bytes)}`"
                >
                  <div class="daily-bar-wrap">
                    <div class="daily-bar" :style="{ height: Math.max(2, (d.total / maxDaily) * 100) + '%' }"></div>
                  </div>
                  <span v-if="showDailyLabel(i)" class="daily-x">{{ d.date.slice(5) }}</span>
                </div>
              </div>
              <div class="trend-axis">
                <span>{{ daily.length ? daily[0].date : '' }}</span>
                <span>仅保存每日聚合计数，不记录访客信息</span>
                <span>{{ daily.length ? daily[daily.length - 1].date : '' }}</span>
              </div>
            </section>

            <div class="adm-grid2">
              <section class="adm-card">
                <h3>
                  安全拦截 <span class="h3-extra">合计 {{ fmtNum(totalBlocks) }}</span>
                </h3>
                <div class="sec-grid">
                  <div v-for="r in secRows" :key="r.key" class="sec-item">
                    <span class="sec-num">{{ fmtNum(r.count) }}</span>
                    <span class="sec-name">{{ r.label }}</span>
                  </div>
                </div>
              </section>

              <section class="adm-card">
                <h3>当前防护策略</h3>
                <div class="kv">
                  <div class="kv-item">
                    <span class="kv-label">安全防护总开关</span>
                    <span class="kv-value" :class="eff?.securityEnabled ? 'ok' : 'off'">{{
                      eff?.securityEnabled ? '已开启' : '已关闭'
                    }}</span>
                  </div>
                  <div class="kv-item">
                    <span class="kv-label">防盗链</span>
                    <span class="kv-value" :class="eff?.hotlinkEnabled ? 'ok' : 'off'">
                      {{ eff?.hotlinkEnabled ? (eff.hotlinkMode === 'log' ? '仅观察' : '拦截') : '已关闭' }}
                    </span>
                  </div>
                  <div class="kv-item">
                    <span class="kv-label">文件下载限流</span>
                    <span class="kv-value">{{ fmtNum(eff?.ratePerMin?.download) }} 次/分/IP</span>
                  </div>
                  <div class="kv-item">
                    <span class="kv-label">单 IP 每日流量上限</span>
                    <span class="kv-value">{{ eff?.dailyBytesPerIp ? fmtBytes(eff.dailyBytesPerIp) : '未设置' }}</span>
                  </div>
                  <div class="kv-item">
                    <span class="kv-label">IP 黑名单 / 白名单</span>
                    <span class="kv-value">{{ eff?.blockedCount || 0 }} / {{ eff?.whitelistCount || 0 }}</span>
                  </div>
                  <div class="kv-item">
                    <span class="kv-label">内存缓存条目</span>
                    <span class="kv-value">{{
                      (sys?.cache?.api || 0) + (sys?.cache?.token || 0) + (sys?.cache?.manifest || 0)
                    }}</span>
                  </div>
                </div>
              </section>
            </div>

            <div class="adm-grid2">
              <section class="adm-card">
                <h3>进程与系统</h3>
                <div class="kv">
                  <div class="kv-item">
                    <span class="kv-label">Node 版本</span><span class="kv-value">{{ sys?.node }}</span>
                  </div>
                  <div class="kv-item">
                    <span class="kv-label">进程运行时长</span
                    ><span class="kv-value">{{ fmtUptime(sys?.processUptime) }}</span>
                  </div>
                  <div class="kv-item">
                    <span class="kv-label">常驻内存 RSS</span><span class="kv-value">{{ fmtBytes(sys?.rss) }}</span>
                  </div>
                  <div class="kv-item">
                    <span class="kv-label">堆内存（已用 / 总量）</span
                    ><span class="kv-value">{{ fmtBytes(sys?.heapUsed) }} / {{ fmtBytes(sys?.heapTotal) }}</span>
                  </div>
                  <div class="kv-item">
                    <span class="kv-label">CPU 核数 / 1 分钟负载</span
                    ><span class="kv-value">{{ sys?.cpus }} 核 / {{ sys?.load1 }}</span>
                  </div>
                  <div class="kv-item">
                    <span class="kv-label">容器可用内存</span
                    ><span class="kv-value">{{ fmtBytes(sys?.memFree) }} / {{ fmtBytes(sys?.memTotal) }}</span>
                  </div>
                </div>
              </section>

              <section class="adm-card">
                <h3>快捷操作</h3>
                <p class="adm-desc">
                  当前进程计数与缓存位于内存，重启容器会清零；每日统计历史已落盘保留 90
                  天。以下操作立即生效且不重启服务。
                </p>
                <div class="quick-actions">
                  <button type="button" class="adm-btn ghost" :disabled="acting === 'cache'" @click="clearCache">
                    {{ acting === 'cache' ? '正在清理…' : '清空内存缓存' }}
                  </button>
                  <button
                    v-if="!confirmReset"
                    type="button"
                    class="adm-btn danger"
                    :disabled="acting === 'reset'"
                    @click="confirmReset = true"
                  >
                    重置统计数据
                  </button>
                  <template v-else>
                    <span class="confirm-tip">确认重置当前进程计数？（每日历史保留）</span>
                    <button type="button" class="adm-btn danger" :disabled="acting === 'reset'" @click="resetStats">
                      {{ acting === 'reset' ? '处理中…' : '确认重置' }}
                    </button>
                    <button type="button" class="adm-btn ghost" @click="confirmReset = false">取消</button>
                  </template>
                </div>
              </section>
            </div>
          </template>
        </template>

        <!-- ============ 安全防护 ============ -->
        <template v-else-if="tab === 'security'">
          <div class="adm-title-row">
            <div>
              <h2>安全防护</h2>
              <p>调整后点击底部“保存并应用”，立即生效并持久化到数据目录</p>
            </div>
          </div>

          <section class="adm-card">
            <h3>防护开关</h3>
            <div class="frow">
              <div>
                <div class="frow-title">安全防护总开关</div>
                <div class="frow-sub">
                  关闭后，限流、防盗链、并发上限、流量配额与 IP 黑白名单会全部停止生效，仅建议排障时临时关闭。
                </div>
              </div>
              <label class="switch"
                ><input v-model="form.securityEnabled" type="checkbox" aria-label="安全防护总开关" /><span
                  class="switch-track"
                ></span
              ></label>
            </div>

            <div class="frow">
              <div>
                <div class="frow-title">防盗链</div>
                <div class="frow-sub">
                  仅拦截外站把本站文件当作图片、视频、脚本等子资源嵌入的请求；空 Referer、页面导航、git / docker / curl
                  均放行。
                </div>
              </div>
              <label class="switch"
                ><input v-model="form.hotlinkEnabled" type="checkbox" aria-label="防盗链" /><span
                  class="switch-track"
                ></span
              ></label>
            </div>

            <div class="frow">
              <div>
                <div class="frow-title">防盗链处理方式</div>
                <div class="frow-sub">仅观察模式不会拦截请求，但会计入“防盗链”拦截统计，便于先观察是否误伤。</div>
              </div>
              <div class="seg" role="radiogroup" aria-label="防盗链处理方式">
                <button type="button" :class="{ on: form.hotlinkMode === 'block' }" @click="form.hotlinkMode = 'block'">
                  拦截
                </button>
                <button type="button" :class="{ on: form.hotlinkMode === 'log' }" @click="form.hotlinkMode = 'log'">
                  仅观察
                </button>
              </div>
            </div>

            <div class="frow col">
              <div>
                <div class="frow-title">允许嵌入的 Referer 域名</div>
                <div class="frow-sub">
                  每行一个域名；<code>.example.com</code> 匹配其所有子域名并包含 <code>example.com</code> 本身，<code
                    >example.com</code
                  >
                  为精确匹配。本站域名默认放行，无需填写。
                </div>
              </div>
              <textarea
                v-model="form.hotlinkAllowText"
                class="adm-textarea"
                rows="4"
                spellcheck="false"
                placeholder=".example.com&#10;blog.example.org"
              ></textarea>
            </div>
          </section>

          <section class="adm-card">
            <h3>并发与流量配额</h3>
            <p class="adm-desc">
              并发槽按“单 IP”和“全局”两层限制长连接流式下载；单 IP 每日流量按 UTC 日累计，超出后该 IP 当日会被拒绝并返回
              429。
            </p>
            <div class="grid-fields">
              <label class="field">
                <span>单 IP 并发上限</span>
                <input
                  v-model.number="form.maxConnPerIp"
                  class="adm-input"
                  type="number"
                  min="1"
                  max="10000"
                  step="1"
                />
                <em>同时进行的下载 / 镜像 / 测速流数量</em>
              </label>
              <label class="field">
                <span>全局并发上限</span>
                <input
                  v-model.number="form.maxGlobalStreams"
                  class="adm-input"
                  type="number"
                  min="1"
                  max="100000"
                  step="1"
                />
                <em>所有来源合计的流式连接上限</em>
              </label>
              <label class="field">
                <span>单 IP 每日流量上限（MB）</span>
                <input v-model.number="form.dailyMb" class="adm-input" type="number" min="0" step="1" />
                <em>填 0 表示关闭；例如 51200 即 50 GB</em>
              </label>
            </div>
          </section>
        </template>

        <!-- ============ 速率限制 ============ -->
        <template v-else-if="tab === 'rates'">
          <div class="adm-title-row">
            <div>
              <h2>速率限制</h2>
              <p>按来源 IP 的令牌桶限流，单位为“次 / 分钟”；填 0 表示该类不限制</p>
            </div>
          </div>

          <section class="adm-card">
            <h3>分类限流阈值</h3>
            <div v-for="f in RATE_FIELDS" :key="f.key" class="rate-row">
              <div>
                <div class="frow-title">{{ f.label }}</div>
                <div class="frow-sub">{{ f.sub }}</div>
              </div>
              <div class="rate-input">
                <input
                  v-model.number="form.ratePerMin[f.key]"
                  class="adm-input"
                  type="number"
                  min="0"
                  max="1000000"
                  step="1"
                  :aria-label="f.label + '每分钟请求数'"
                />
                <span>次/分</span>
              </div>
            </div>
          </section>

          <section class="adm-card">
            <h3>令牌桶突发系数</h3>
            <p class="adm-desc">
              允许短时间内的突发请求量 = 每分钟阈值 × 突发系数。例如阈值 60、系数 1.5，则桶容量为
              90，突发下载不会立刻被拒。
            </p>
            <div class="rate-row no-border">
              <div>
                <div class="frow-title">突发系数</div>
                <div class="frow-sub">取值 1–10，保留两位小数；改小更严格，改大更宽松</div>
              </div>
              <div class="rate-input">
                <input
                  v-model.number="form.burstFactor"
                  class="adm-input"
                  type="number"
                  min="1"
                  max="10"
                  step="0.1"
                  aria-label="突发系数"
                />
                <span>倍</span>
              </div>
            </div>
          </section>
        </template>

        <!-- ============ IP 名单 ============ -->
        <template v-else-if="tab === 'ips'">
          <div class="adm-title-row">
            <div>
              <h2>IP 名单</h2>
              <p>
                每行一个 IPv4 / IPv6 地址（不支持网段），保存后立即生效；IP 名单由管理员手动维护，系统不会自动记录访客
                IP
              </p>
            </div>
          </div>

          <div class="adm-grid2">
            <section class="adm-card">
              <h3>
                IP 黑名单 <span class="h3-extra">{{ blockedCount }} 个</span>
              </h3>
              <p class="adm-desc">
                命中黑名单的来源会直接收到 403（<code>ip_blocked</code>），并计入“IP
                黑名单”拦截统计。回环地址与白名单地址不受影响。
              </p>
              <textarea
                v-model="form.blockedText"
                class="adm-textarea mono"
                rows="10"
                spellcheck="false"
                placeholder="203.0.113.10&#10;2001:db8::1"
              ></textarea>
            </section>

            <section class="adm-card">
              <h3>
                IP 白名单 <span class="h3-extra">{{ whitelistCount }} 个</span>
              </h3>
              <p class="adm-desc">
                白名单来源跳过全部限流、并发、配额与防盗链检查，也不会被黑名单拦截；请只填写可信 IP。
              </p>
              <textarea
                v-model="form.whitelistText"
                class="adm-textarea mono"
                rows="10"
                spellcheck="false"
                placeholder="198.51.100.20"
              ></textarea>
            </section>
          </div>
        </template>

        <!-- ============ 邮件通知 ============ -->
        <template v-else-if="tab === 'mail'">
          <div class="adm-title-row">
            <div>
              <h2>邮件通知</h2>
              <p>通过 Mailgun HTTP API 发送登录提醒、密码修改提醒、安全拦截告警与节点监控通知，发送域名 gpt6666.org</p>
            </div>
          </div>

          <section class="adm-card">
            <h3>
              发信配置
              <span class="h3-extra" :class="{ 'mail-ok': mailInfo?.ready }">{{
                mailInfo?.ready ? '已就绪' : mailInfo?.configured ? '等待启用/收件人' : 'Mailgun 未配置'
              }}</span>
            </h3>
            <div class="kv">
              <div class="kv-item">
                <span class="kv-label">发送通道</span
                ><span class="kv-value">Mailgun（{{ mailInfo?.region || 'us' }} 区域）</span>
              </div>
              <div class="kv-item">
                <span class="kv-label">发送域名</span
                ><span class="kv-value">{{ mailInfo?.domain || 'gpt6666.org' }}</span>
              </div>
              <div class="kv-item">
                <span class="kv-label">发件人</span><span class="kv-value">{{ mailInfo?.from || '—' }}</span>
              </div>
              <div class="kv-item">
                <span class="kv-label">API 密钥</span
                ><span class="kv-value" :class="mailInfo?.configured ? 'ok' : 'off'">{{
                  mailInfo?.configured ? '已配置（环境变量）' : '未配置'
                }}</span>
              </div>
              <div class="kv-item">
                <span class="kv-label">当前收件人</span
                ><span class="kv-value">{{ (mailInfo?.to || []).length ? mailInfo.to.join(', ') : '未设置' }}</span>
              </div>
              <div class="kv-item">
                <span class="kv-label">最近发送</span
                ><span class="kv-value">{{
                  mailInfo?.lastSentAt
                    ? fmtTime(mailInfo.lastSentAt) + (mailInfo.lastOk ? ' · 成功' : ' · 失败')
                    : '暂无记录'
                }}</span>
              </div>
            </div>
            <p v-if="mailInfo?.lastError" class="adm-err" style="margin-top: 12px">
              最近一次发送错误：{{ mailInfo.lastError }}
            </p>
          </section>

          <section class="adm-card">
            <h3>通知开关与收件人</h3>
            <div class="frow">
              <div>
                <div class="frow-title">启用邮件通知</div>
                <div class="frow-sub">
                  总开关；关闭后登录、改密与安全告警均不再发信。Mailgun 密钥只从容器环境变量读取，不写入配置文件。
                </div>
              </div>
              <label class="switch"
                ><input v-model="form.notifyEnabled" type="checkbox" aria-label="启用邮件通知" /><span
                  class="switch-track"
                ></span
              ></label>
            </div>
            <div class="frow">
              <div>
                <div class="frow-title">登录与锁定提醒</div>
                <div class="frow-sub">
                  管理员登录成功时发送登录提醒；连续失败 5 次触发锁定时发送一次告警（来源 IP 脱敏）。
                </div>
              </div>
              <label class="switch"
                ><input v-model="form.notifyLogin" type="checkbox" aria-label="登录与锁定提醒" /><span
                  class="switch-track"
                ></span
              ></label>
            </div>
            <div class="frow">
              <div>
                <div class="frow-title">密码修改提醒</div>
                <div class="frow-sub">后台密码修改成功后发送安全确认邮件，便于及时发现异常改密。</div>
              </div>
              <label class="switch"
                ><input v-model="form.notifyPassword" type="checkbox" aria-label="密码修改提醒" /><span
                  class="switch-track"
                ></span
              ></label>
            </div>
            <div class="frow">
              <div>
                <div class="frow-title">节点异常 / 恢复通知</div>
                <div class="frow-sub">
                  节点自动巡检连续失败达到阈值时发送告警，状态恢复后发送恢复通知；可在「节点监控」中调整节点与阈值。
                </div>
              </div>
              <label class="switch"
                ><input v-model="form.notifyMonitor" type="checkbox" aria-label="节点异常恢复通知" /><span
                  class="switch-track"
                ></span
              ></label>
            </div>
            <div class="frow">
              <div>
                <div class="frow-title">运维与资源告警</div>
                <div class="frow-sub">
                  TLS 证书到期、磁盘/内存使用率过高、每日出站流量超阈值时发送告警；阈值与冷却时间在「运维告警」中设置。
                </div>
              </div>
              <label class="switch"
                ><input v-model="form.notifyOps" type="checkbox" aria-label="运维与资源告警邮件" /><span
                  class="switch-track"
                ></span
              ></label>
            </div>
            <div class="frow">
              <div>
                <div class="frow-title">安全拦截聚合告警</div>
                <div class="frow-sub">
                  限流、防盗链、黑名单等拦截在 {{ mailInfo?.threshold || 30 }} 次/60 秒达到阈值时聚合发送；{{
                    mailInfo?.cooldownMin || 30
                  }}
                  分钟内同类告警只发一次，避免邮件轰炸。
                </div>
              </div>
              <label class="switch"
                ><input v-model="form.notifySecurity" type="checkbox" aria-label="安全拦截聚合告警" /><span
                  class="switch-track"
                ></span
              ></label>
            </div>
            <div class="frow col">
              <div>
                <div class="frow-title">收件邮箱</div>
                <div class="frow-sub">每行一个邮箱，最多 10 个；修改后点击底部“保存并应用”生效。</div>
              </div>
              <textarea
                v-model="form.notifyToText"
                class="adm-textarea"
                rows="3"
                spellcheck="false"
                placeholder="you@example.com"
              ></textarea>
            </div>
          </section>

          <section class="adm-card">
            <h3>测试发送</h3>
            <p class="adm-desc">
              使用上方填写的收件邮箱发送一封测试邮件，无需先保存；测试发送不受总开关限制，但需要服务端已配置 Mailgun
              密钥。
            </p>
            <button
              type="button"
              class="adm-btn primary"
              :disabled="mailTesting || !splitLines(form.notifyToText).length"
              @click="sendTestMail"
            >
              {{ mailTesting ? '发送中…' : '发送测试邮件' }}
            </button>
          </section>
        </template>

        <!-- ============ 广告管理 ============ -->
        <template v-else-if="tab === 'ads'">
          <div class="adm-title-row">
            <div>
              <h2>广告管理</h2>
              <p>管理图片、文字与 HTML 广告；启用状态、排序与内容保存后立即生效</p>
            </div>
            <div class="ad-head-actions">
              <button type="button" class="adm-btn ghost sm" :disabled="adsLoading" @click="loadAds">
                {{ adsLoading ? '刷新中…' : '刷新' }}
              </button>
              <button type="button" class="adm-btn primary sm" @click="editAd(blankAd())">新建广告</button>
            </div>
          </div>

          <section v-if="adEditing" class="adm-card ad-editor">
            <div class="ad-editor-head">
              <h3>{{ adEditing.id ? '编辑广告' : '新建广告' }}</h3>
              <button type="button" class="adm-btn ghost sm" :disabled="adSaving" @click="adEditing = null">
                取消
              </button>
            </div>

            <div class="ad-form-grid">
              <div class="field">
                <label for="ad-name">广告名称</label>
                <input
                  id="ad-name"
                  v-model="adEditing.name"
                  class="adm-input"
                  type="text"
                  maxlength="80"
                  placeholder="内部备注名称，如：首页顶部活动"
                />
                <em>仅后台可见，用于识别这条广告</em>
              </div>
              <div class="field">
                <label for="ad-type">广告类型</label>
                <select id="ad-type" v-model="adEditing.type" class="adm-input">
                  <option v-for="x in adsMeta.types" :key="x.id" :value="x.id">{{ x.label }}</option>
                </select>
                <em>{{ adsMeta.types.find((x) => x.id === adEditing.type)?.desc || '' }}</em>
              </div>
              <div class="field">
                <label for="ad-slot">展示位置</label>
                <select id="ad-slot" v-model="adEditing.slot" class="adm-input">
                  <option v-for="x in adsMeta.slots" :key="x.id" :value="x.id">{{ x.label }}</option>
                </select>
                <em>{{ adSlotDesc(adEditing.slot) }}</em>
              </div>
              <div class="field">
                <label for="ad-sort">排序权重</label>
                <input
                  id="ad-sort"
                  v-model.number="adEditing.sort"
                  class="adm-input"
                  type="number"
                  min="0"
                  max="9999"
                  step="1"
                />
                <em>数字越小越靠前，默认 100</em>
              </div>
            </div>

            <div class="ad-switch-row">
              <div class="frow">
                <div>
                  <div class="frow-title">启用广告</div>
                  <div class="frow-sub">关闭后公开页面不再展示这条广告</div>
                </div>
                <label class="switch"
                  ><input v-model="adEditing.enabled" type="checkbox" aria-label="启用广告" /><span
                    class="switch-track"
                  ></span
                ></label>
              </div>
              <div v-if="adEditing.type !== 'html'" class="frow">
                <div>
                  <div class="frow-title">在新窗口打开</div>
                  <div class="frow-sub">点击跳转时使用 target=&quot;_blank&quot;</div>
                </div>
                <label class="switch"
                  ><input v-model="adEditing.newTab" type="checkbox" aria-label="在新窗口打开" /><span
                    class="switch-track"
                  ></span
                ></label>
              </div>
            </div>

            <!-- 图片广告 -->
            <template v-if="adEditing.type === 'image'">
              <div class="field">
                <label for="ad-image">图片地址</label>
                <input
                  id="ad-image"
                  v-model="adEditing.imageUrl"
                  class="adm-input"
                  type="text"
                  placeholder="https://example.com/banner.png 或 /assets/banner.png"
                  spellcheck="false"
                />
                <em>仅支持 https:// 或站内 / 开头的路径；建议宽度 1080px 以内的横版图片</em>
              </div>
              <div class="ad-form-grid two">
                <div class="field">
                  <label for="ad-link">点击跳转链接（可选）</label>
                  <input
                    id="ad-link"
                    v-model="adEditing.linkUrl"
                    class="adm-input"
                    type="text"
                    placeholder="https://example.com/landing"
                    spellcheck="false"
                  />
                </div>
                <div class="field">
                  <label for="ad-alt">图片替代文本（alt）</label>
                  <input
                    id="ad-alt"
                    v-model="adEditing.alt"
                    class="adm-input"
                    type="text"
                    maxlength="160"
                    placeholder="图片加载失败或读屏时显示"
                  />
                </div>
              </div>
            </template>

            <!-- 文字广告 -->
            <template v-else-if="adEditing.type === 'text'">
              <div class="ad-form-grid two">
                <div class="field">
                  <label for="ad-text-title">标题</label>
                  <input
                    id="ad-text-title"
                    v-model="adEditing.textTitle"
                    class="adm-input"
                    type="text"
                    maxlength="120"
                    placeholder="一句话广告标题"
                  />
                </div>
                <div class="field">
                  <label for="ad-text-cta">按钮文字（可选）</label>
                  <input
                    id="ad-text-cta"
                    v-model="adEditing.cta"
                    class="adm-input"
                    type="text"
                    maxlength="30"
                    placeholder="了解详情"
                  />
                </div>
              </div>
              <div class="field">
                <label for="ad-text-body">描述（可选）</label>
                <textarea
                  id="ad-text-body"
                  v-model="adEditing.textBody"
                  class="adm-textarea"
                  rows="2"
                  maxlength="400"
                  placeholder="补充说明产品或活动内容"
                ></textarea>
              </div>
              <div class="field">
                <label for="ad-text-link">点击跳转链接</label>
                <input
                  id="ad-text-link"
                  v-model="adEditing.linkUrl"
                  class="adm-input"
                  type="text"
                  placeholder="https://example.com/landing 或 /guide"
                  spellcheck="false"
                />
              </div>
            </template>

            <!-- HTML 代码广告 -->
            <template v-else-if="adEditing.type === 'html'">
              <div class="field">
                <label for="ad-html">HTML 代码</label>
                <textarea
                  id="ad-html"
                  v-model="adEditing.html"
                  class="adm-textarea mono"
                  rows="8"
                  maxlength="20000"
                  placeholder="可粘贴广告网络代码或自定义 HTML / CSS / JS"
                  spellcheck="false"
                ></textarea>
                <em
                  >HTML 在隔离的沙箱 iframe 中渲染，可执行脚本但无法访问本站 Cookie / DOM；宽度自适应
                  100%，透明背景。</em
                >
              </div>
              <div class="field ad-height-field">
                <label for="ad-height">广告高度（px）</label>
                <input
                  id="ad-height"
                  v-model.number="adEditing.height"
                  class="adm-input"
                  type="number"
                  min="40"
                  max="1000"
                  step="1"
                />
                <em>40–1000，高度不够会裁掉下方内容</em>
              </div>
            </template>

            <div class="ad-editor-actions">
              <button type="button" class="adm-btn ghost" :disabled="adSaving" @click="adEditing = null">取消</button>
              <button type="button" class="adm-btn primary" :disabled="adSaving" @click="saveAd">
                {{ adSaving ? '保存中…' : adEditing.id ? '保存修改' : '创建广告' }}
              </button>
            </div>
          </section>

          <section class="adm-card">
            <div v-if="adsLoading && !adsItems.length" class="adm-empty">正在加载广告配置…</div>
            <div v-else-if="!adsItems.length" class="adm-empty">暂无广告，点击右上角「新建广告」创建第一条。</div>
            <div v-else class="ad-admin-list">
              <div v-for="ad in adsItems" :key="ad.id" class="ad-admin-item" :class="{ off: !ad.enabled }">
                <div class="ad-admin-main">
                  <div class="ad-admin-title">
                    <strong>{{ ad.name }}</strong>
                    <span class="ad-badge type">{{ adTypeLabel(ad.type) }}</span>
                    <span class="ad-badge slot">{{ adSlotLabel(ad.slot) }}</span>
                    <span class="ad-badge" :class="ad.enabled ? 'on' : 'off'">{{
                      ad.enabled ? '已启用' : '已停用'
                    }}</span>
                  </div>
                  <div class="ad-admin-meta">
                    排序 {{ ad.sort }} · 更新于 {{ fmtTime(ad.updatedAt) }} ·
                    {{ ad.newTab ? '新窗口打开' : '当前窗口打开' }}
                  </div>
                  <div class="ad-admin-stats">
                    <span
                      >曝光 <b>{{ fmtNum(ad.stats?.views || 0) }}</b></span
                    >
                    <span
                      >点击 <b>{{ fmtNum(ad.stats?.clicks || 0) }}</b></span
                    >
                    <span
                      >点击率 <b>{{ adClickRate(ad) }}</b></span
                    >
                    <em v-if="ad.type === 'html'">HTML 广告暂只统计曝光</em>
                  </div>
                  <div class="ad-admin-summary">{{ adSummary(ad) }}</div>
                </div>
                <div class="ad-admin-actions">
                  <button type="button" class="adm-btn ghost sm" :disabled="adSaving" @click="editAd(ad)">编辑</button>
                  <button type="button" class="adm-btn ghost sm" :disabled="adSaving" @click="toggleAd(ad)">
                    {{ ad.enabled ? '停用' : '启用' }}
                  </button>
                  <button type="button" class="adm-btn danger sm" :disabled="adSaving" @click="removeAd(ad)">
                    删除
                  </button>
                </div>
              </div>
            </div>
          </section>
        </template>

        <!-- ============ 节点监控 ============ -->
        <template v-else-if="tab === 'monitor'">
          <div class="adm-title-row">
            <div>
              <h2>节点监控</h2>
              <p>定时巡检主站与 CF 边缘节点的 /health；连续失败达到阈值后发送邮件告警，恢复时发送恢复通知</p>
            </div>
            <div class="ad-head-actions">
              <button type="button" class="adm-btn ghost sm" :disabled="monitorLoading" @click="loadMonitor">
                {{ monitorLoading ? '刷新中…' : '刷新状态' }}
              </button>
              <button type="button" class="adm-btn primary sm" :disabled="monitorRunning" @click="runMonitorNow">
                {{ monitorRunning ? '巡检中…' : '立即巡检' }}
              </button>
            </div>
          </div>

          <div v-if="!monitorData" class="adm-card adm-empty">
            {{ monitorLoading ? '正在加载节点状态…' : '暂无节点监控数据' }}
          </div>
          <template v-else>
            <div class="monitor-grid">
              <div v-for="n in monitorNodes" :key="n.id" class="monitor-card" :class="n.state.status">
                <div class="monitor-card-head">
                  <div>
                    <strong>{{ n.name }}</strong>
                    <span class="monitor-id">#{{ n.id }}</span>
                  </div>
                  <span class="monitor-state" :class="n.state.status">{{ monitorStatusText(n.state.status) }}</span>
                </div>
                <div class="monitor-url">{{ n.url }}</div>
                <div class="monitor-metrics">
                  <div>
                    <span>延迟</span><b>{{ n.state.latencyMs != null ? n.state.latencyMs + ' ms' : '—' }}</b>
                  </div>
                  <div>
                    <span>最近检查</span><b>{{ fmtTime(n.state.lastCheckAt) }}</b>
                  </div>
                  <div>
                    <span>探测成功率</span><b>{{ monitorUptime(n) }}</b>
                  </div>
                  <div>
                    <span>连续失败</span><b>{{ n.state.consecutiveFail }} 次</b>
                  </div>
                </div>
                <div v-if="n.state.error" class="monitor-error">最近错误：{{ n.state.error }}</div>
                <div
                  v-if="n.state.samples && n.state.samples.length"
                  class="monitor-spark"
                  :aria-label="n.name + ' 最近探测结果'"
                >
                  <span
                    v-for="(sp, si) in n.state.samples.slice(-30)"
                    :key="si"
                    :class="{ bad: !sp.ok }"
                    :style="{ height: sp.ms != null ? Math.max(14, Math.min(100, sp.ms / 2)) + '%' : '20%' }"
                    :title="fmtTime(sp.t) + ' · ' + (sp.ok ? sp.ms + ' ms' : '失败')"
                  ></span>
                </div>
                <div v-else class="adm-desc" style="margin: 0">尚未产生探测记录</div>
              </div>
            </div>

            <section class="adm-card">
              <h3>巡检设置</h3>
              <div class="frow">
                <div>
                  <div class="frow-title">启用自动巡检</div>
                  <div class="frow-sub">服务端按设定间隔自动探测；关闭后仅保留手动「立即巡检」。</div>
                </div>
                <label class="switch"
                  ><input v-model="monitorForm.enabled" type="checkbox" aria-label="启用自动巡检" /><span
                    class="switch-track"
                  ></span
                ></label>
              </div>
              <div class="frow">
                <div>
                  <div class="frow-title">恢复后发送通知</div>
                  <div class="frow-sub">节点从不可用恢复为正常时发送恢复邮件；关闭后仅发送异常告警。</div>
                </div>
                <label class="switch"
                  ><input v-model="monitorForm.recoveryNotify" type="checkbox" aria-label="恢复后发送通知" /><span
                    class="switch-track"
                  ></span
                ></label>
              </div>
              <div class="grid-fields" style="margin-top: 14px">
                <label class="field">
                  <span>巡检间隔（秒）</span>
                  <input
                    v-model.number="monitorForm.intervalSec"
                    class="adm-input"
                    type="number"
                    min="60"
                    max="3600"
                    step="1"
                  />
                  <em>60–3600 秒，默认 300 秒</em>
                </label>
                <label class="field">
                  <span>单次请求超时（毫秒）</span>
                  <input
                    v-model.number="monitorForm.timeoutMs"
                    class="adm-input"
                    type="number"
                    min="2000"
                    max="20000"
                    step="500"
                  />
                  <em>2000–20000 毫秒，默认 8000</em>
                </label>
                <label class="field">
                  <span>连续失败阈值</span>
                  <input
                    v-model.number="monitorForm.failureThreshold"
                    class="adm-input"
                    type="number"
                    min="1"
                    max="5"
                    step="1"
                  />
                  <em>1–5 次，达到后判定不可用并告警</em>
                </label>
              </div>
              <div class="monitor-node-edit">
                <div class="monitor-node-edit-title">巡检节点</div>
                <div v-for="(n, i) in monitorForm.nodes" :key="i" class="monitor-node-row">
                  <span class="monitor-node-id">{{ n.id }}</span>
                  <input
                    v-model="n.name"
                    class="adm-input"
                    type="text"
                    maxlength="40"
                    :placeholder="'节点名称'"
                    :aria-label="'节点 ' + n.id + ' 名称'"
                  />
                  <input
                    v-model="n.url"
                    class="adm-input mono-input"
                    type="text"
                    maxlength="500"
                    placeholder="https://example.com/health"
                    spellcheck="false"
                    :aria-label="'节点 ' + n.id + ' 地址'"
                  />
                  <label class="switch"
                    ><input v-model="n.enabled" type="checkbox" :aria-label="'启用节点 ' + n.id" /><span
                      class="switch-track"
                    ></span
                  ></label>
                </div>
              </div>
              <div class="ad-editor-actions">
                <button type="button" class="adm-btn primary" :disabled="monitorSaving" @click="saveMonitor">
                  {{ monitorSaving ? '保存中…' : '保存巡检设置' }}
                </button>
              </div>
            </section>

            <section class="adm-card">
              <h3>
                最近状态事件 <span class="h3-extra">共 {{ monitorData.events?.length || 0 }} 条</span>
              </h3>
              <div v-if="!monitorData.events?.length" class="adm-empty">暂无异常或恢复事件</div>
              <div v-else class="table-wrap">
                <table class="adm-table">
                  <thead>
                    <tr>
                      <th>时间</th>
                      <th>节点</th>
                      <th>事件</th>
                      <th>延迟</th>
                      <th>说明</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(ev, i) in monitorData.events" :key="i">
                      <td class="t">{{ fmtTime(ev.t) }}</td>
                      <td>
                        {{ ev.nodeName }} <span class="monitor-id">#{{ ev.nodeId }}</span>
                      </td>
                      <td>
                        <span class="monitor-event" :class="ev.type">{{ ev.type === 'up' ? '恢复' : '异常' }}</span>
                      </td>
                      <td>{{ ev.latencyMs != null ? ev.latencyMs + ' ms' : '—' }}</td>
                      <td class="detail">{{ ev.error || '—' }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          </template>
        </template>

        <!-- ============ 站点公告 ============ -->
        <template v-else-if="tab === 'site'">
          <div class="adm-title-row">
            <div>
              <h2>站点设置</h2>
              <p>站点字体全站生效；公告与维护提示显示在公开页面顶部，维护模式仅展示提示横幅，不阻断代理与后台访问</p>
            </div>
          </div>

          <section class="adm-card">
            <h3>站点字体</h3>
            <p class="frow-sub" style="margin: 0 0 12px">
              选择全站公开页面使用的字体。访客浏览器只下载当前字体的两个字重文件，不会同时加载三套字体。
            </p>
            <div class="site-font-grid" role="radiogroup" aria-label="站点字体">
              <button
                v-for="f in SITE_FONT_OPTIONS"
                :key="f.id"
                type="button"
                class="site-font-card"
                :class="{ on: annForm.siteFont === f.id }"
                role="radio"
                :aria-checked="annForm.siteFont === f.id"
                @click="annForm.siteFont = f.id"
              >
                <span class="site-font-head">
                  <strong>{{ f.name }}</strong>
                  <span class="site-font-radio" aria-hidden="true"></span>
                </span>
                <span class="site-font-sample" :style="{ fontFamily: f.family }">GH-Proxy 字体预览 Aa 123</span>
                <span class="site-font-meta">{{ f.sub }} · {{ f.note }}</span>
              </button>
            </div>
            <p class="frow-sub" style="margin: 10px 0 0">
              说明：MiSans 与 OPPO Sans 子集缺少少量生僻符号及日文假名，这些字符会自动回退到访客系统字体显示。
            </p>
          </section>

          <section class="adm-card">
            <h3>站点公告</h3>
            <div class="frow">
              <div>
                <div class="frow-title">启用公告横幅</div>
                <div class="frow-sub">
                  开启后所有公开页面顶部显示公告，访客可手动关闭；维护模式开启时优先显示维护提示。
                </div>
              </div>
              <label class="switch"
                ><input v-model="annForm.announcementEnabled" type="checkbox" aria-label="启用公告" /><span
                  class="switch-track"
                ></span
              ></label>
            </div>
            <div class="frow">
              <div>
                <div class="frow-title">公告级别</div>
                <div class="frow-sub">提示（info）使用品牌蓝样式；警告（warning）使用暖黄色高亮样式。</div>
              </div>
              <div class="seg" role="radiogroup" aria-label="公告级别">
                <button
                  type="button"
                  :class="{ on: annForm.announcementLevel === 'info' }"
                  @click="annForm.announcementLevel = 'info'"
                >
                  提示
                </button>
                <button
                  type="button"
                  :class="{ on: annForm.announcementLevel === 'warning' }"
                  @click="annForm.announcementLevel = 'warning'"
                >
                  警告
                </button>
              </div>
            </div>
            <div class="field" style="margin-top: 14px">
              <label for="ann-title">公告标题</label>
              <input
                id="ann-title"
                v-model="annForm.announcementTitle"
                class="adm-input"
                type="text"
                maxlength="80"
                placeholder="例如：周末节点维护通知"
              />
              <em>最多 80 个字符；标题与内容至少填写一项</em>
            </div>
            <div class="field">
              <label for="ann-body">公告内容</label>
              <textarea
                id="ann-body"
                v-model="annForm.announcementBody"
                class="adm-textarea"
                rows="3"
                maxlength="400"
                placeholder="简要说明公告内容"
              ></textarea>
              <em>最多 400 个字符</em>
            </div>
            <div class="field">
              <label for="ann-link">详情链接（可选）</label>
              <input
                id="ann-link"
                v-model="annForm.announcementLink"
                class="adm-input"
                type="text"
                maxlength="500"
                placeholder="https://example.com/notice 或 /guide"
                spellcheck="false"
              />
              <em>支持 http(s):// 或站内 / 开头路径</em>
            </div>
          </section>

          <section class="adm-card">
            <h3>维护模式</h3>
            <div class="frow">
              <div>
                <div class="frow-title">启用维护模式提示</div>
                <div class="frow-sub">
                  开启后全站顶部显示不可关闭的维护横幅；此开关不会停止代理服务，仅用于提前告知访客。
                </div>
              </div>
              <label class="switch"
                ><input v-model="annForm.maintenanceEnabled" type="checkbox" aria-label="启用维护模式提示" /><span
                  class="switch-track"
                ></span
              ></label>
            </div>
            <div class="field" style="margin-top: 14px">
              <label for="ann-maint">维护提示文案</label>
              <textarea
                id="ann-maint"
                v-model="annForm.maintenanceMessage"
                class="adm-textarea"
                rows="2"
                maxlength="300"
                placeholder="站点正在维护，请稍后重试。"
              ></textarea>
            </div>
          </section>

          <div class="backup-actions">
            <button type="button" class="adm-btn ghost" :disabled="annLoading" @click="loadAnnouncement">
              {{ annLoading ? '刷新中…' : '重新读取' }}
            </button>
            <button type="button" class="adm-btn primary" :disabled="annSaving" @click="saveAnnouncement">
              {{ annSaving ? '保存中…' : '保存并生效' }}
            </button>
          </div>
        </template>

        <!-- ============ 备份恢复 ============ -->
        <!-- ============ 运维告警 ============ -->
        <template v-else-if="tab === 'ops'">
          <div class="adm-title-row">
            <div>
              <h2>运维告警</h2>
              <p>
                自动检查 TLS 证书到期、磁盘与容器内存使用率、每日出站流量，异常时通过 Mailgun 告警；同时探测上游服务供公开状态页展示
              </p>
            </div>
            <div class="ad-head-actions">
              <button type="button" class="adm-btn ghost sm" :disabled="opsLoading" @click="loadOps">
                {{ opsLoading ? '刷新中…' : '刷新状态' }}
              </button>
              <button type="button" class="adm-btn primary sm" :disabled="opsChecking" @click="runOpsCheck">
                {{ opsChecking ? '检查中…' : '立即检查' }}
              </button>
            </div>
          </div>

          <section class="adm-card">
            <h3>
              当前检查结果
              <span v-if="opsStatus?.checkedAt" class="h3-extra">更新于 {{ fmtTime(opsStatus.checkedAt) }}</span>
            </h3>
            <div v-if="opsStatus" class="ops-metrics">
              <div
                class="ops-metric"
                :class="{ bad: opsStatus.metrics.tls.daysLeft != null && opsStatus.metrics.tls.daysLeft <= form.opsTlsWarnDays }"
              >
                <span class="ops-label">TLS 证书</span>
                <strong class="ops-value">{{
                  opsStatus.metrics.tls.daysLeft != null ? opsStatus.metrics.tls.daysLeft + ' 天' : '—'
                }}</strong>
                <span class="ops-sub">{{
                  opsStatus.metrics.tls.validTo
                    ? '到期 ' + fmtTime(Date.parse(opsStatus.metrics.tls.validTo))
                    : opsStatus.metrics.tls.error || '等待检查'
                }}</span>
              </div>
              <div
                class="ops-metric"
                :class="{ bad: opsStatus.metrics.disk.percent != null && opsStatus.metrics.disk.percent >= form.opsDiskWarnPercent }"
              >
                <span class="ops-label">磁盘使用率</span>
                <strong class="ops-value">{{
                  opsStatus.metrics.disk.percent != null ? opsStatus.metrics.disk.percent + '%' : '—'
                }}</strong>
                <span class="ops-sub">{{
                  opsStatus.metrics.disk.totalBytes
                    ? fmtBytes(opsStatus.metrics.disk.usedBytes) + ' / ' + fmtBytes(opsStatus.metrics.disk.totalBytes)
                    : opsStatus.metrics.disk.error || '等待检查'
                }}</span>
              </div>
              <div
                class="ops-metric"
                :class="{ bad: opsStatus.metrics.memory.percent != null && opsStatus.metrics.memory.percent >= form.opsMemWarnPercent }"
              >
                <span class="ops-label">内存使用率</span>
                <strong class="ops-value">{{
                  opsStatus.metrics.memory.percent != null ? opsStatus.metrics.memory.percent + '%' : '—'
                }}</strong>
                <span class="ops-sub">{{
                  opsStatus.metrics.memory.limitBytes
                    ? fmtBytes(opsStatus.metrics.memory.usedBytes) + ' / ' + fmtBytes(opsStatus.metrics.memory.limitBytes)
                    : '等待检查'
                }}</span>
              </div>
              <div
                class="ops-metric"
                :class="{ bad: form.opsTrafficWarnGB > 0 && opsStatus.metrics.dailyBytes >= form.opsTrafficWarnGB * 1024 ** 3 }"
              >
                <span class="ops-label">今日出站流量</span>
                <strong class="ops-value">{{ fmtBytes(opsStatus.metrics.dailyBytes) }}</strong>
                <span class="ops-sub">{{
                  form.opsTrafficWarnGB > 0 ? '阈值 ' + form.opsTrafficWarnGB + ' GB' : '流量阈值未开启'
                }}</span>
              </div>
            </div>
            <p v-else class="adm-desc">暂无检查数据，点击“立即检查”获取当前指标。</p>
            <div v-if="opsStatus?.alerts?.length" class="ops-alerts">
              <div v-for="a in opsStatus.alerts" :key="a.id" class="ops-alert" :class="a.level">
                <strong>{{ a.title }}</strong
                ><span>{{ a.detail }}</span>
              </div>
            </div>
            <p v-else-if="opsStatus?.checkedAt" class="ops-ok">当前没有触发任何告警阈值。</p>
          </section>

          <section class="adm-card">
            <h3>告警开关与阈值</h3>
            <div class="frow">
              <div>
                <div class="frow-title">启用指标巡检与告警</div>
                <div class="frow-sub">
                  每分钟检查一次；关闭后不再判断证书、磁盘、内存和流量阈值，公开状态页仍会展示节点与上游探测结果。
                </div>
              </div>
              <label class="switch"
                ><input v-model="form.opsAlertEnabled" type="checkbox" aria-label="启用运维告警" /><span
                  class="switch-track"
                ></span
              ></label>
            </div>
            <div class="frow">
              <div>
                <div class="frow-title">邮件发送运维告警</div>
                <div class="frow-sub">需要先在「邮件通知」启用总开关并配置收件邮箱；同类告警在冷却时间内只发送一次。</div>
              </div>
              <label class="switch"
                ><input v-model="form.notifyOps" type="checkbox" aria-label="邮件发送运维告警" /><span
                  class="switch-track"
                ></span
              ></label>
            </div>
            <div class="ops-form-grid">
              <div class="field">
                <label for="ops-tls-days">证书到期提前天数</label>
                <input id="ops-tls-days" v-model.number="form.opsTlsWarnDays" class="adm-input" type="number" min="1" max="60" />
                <em>证书剩余天数低于此值时告警（1–60）</em>
              </div>
              <div class="field">
                <label for="ops-disk">磁盘告警阈值（%）</label>
                <input id="ops-disk" v-model.number="form.opsDiskWarnPercent" class="adm-input" type="number" min="50" max="99" />
                <em>数据目录所在磁盘使用率达到此值时告警（50–99）</em>
              </div>
              <div class="field">
                <label for="ops-mem">内存告警阈值（%）</label>
                <input id="ops-mem" v-model.number="form.opsMemWarnPercent" class="adm-input" type="number" min="50" max="99" />
                <em>容器内存工作集使用率达到此值时告警（50–99）</em>
              </div>
              <div class="field">
                <label for="ops-traffic">每日出站流量阈值（GB）</label>
                <input id="ops-traffic" v-model.number="form.opsTrafficWarnGB" class="adm-input" type="number" min="0" step="0.1" />
                <em>填 0 表示关闭；达到阈值后告警（按 UTC+8 自然日统计）</em>
              </div>
              <div class="field">
                <label for="ops-cooldown">告警冷却时间（分钟）</label>
                <input id="ops-cooldown" v-model.number="form.opsCooldownMin" class="adm-input" type="number" min="30" max="1440" />
                <em>同类告警在该时间内只发送一次（30–1440）</em>
              </div>
            </div>
            <p class="adm-desc" style="margin: 14px 0 0">
              修改阈值后点击底部“保存并应用”立即生效；点击“立即检查”会立刻刷新指标并按当前阈值判断是否告警。
            </p>
          </section>

          <section class="adm-card">
            <h3>上游服务探测</h3>
            <p class="adm-desc">每 5 分钟探测一次，仅用于公开状态页展示服务可用性，不保存请求参数或访客信息。</p>
            <div class="ops-upstream">
              <div v-for="svc in opsStatus?.upstream?.items || []" :key="svc.id" class="ops-svc">
                <span class="ops-dot" :class="svc.ok === true ? 'up' : svc.ok === false ? 'down' : 'unknown'" aria-hidden="true"></span>
                <span class="ops-svc-name">{{ svc.name }}</span>
                <span class="ops-svc-meta">{{
                  svc.ok === true ? (svc.latencyMs != null ? svc.latencyMs + ' ms' : '正常') : svc.ok === false ? (svc.error || '不可用') : '等待探测'
                }}</span>
              </div>
            </div>
          </section>
        </template>

        <!-- ============ 备份恢复 ============ -->
        <template v-else-if="tab === 'backup'">
          <div class="adm-title-row">
            <div>
              <h2>数据备份与恢复</h2>
              <p>
                自动或手动保存站点配置、广告与统计、公告、节点监控、每日统计历史和操作日志；不包含管理员密码、TOTP 密钥与
                Mailgun 密钥
              </p>
            </div>
          </div>

          <section class="adm-card">
            <h3>
              自动备份
              <span class="h3-extra" :class="{ 'mail-ok': form.backupEnabled }">{{
                form.backupEnabled ? '已开启' : '已关闭'
              }}</span>
            </h3>
            <div class="frow">
              <div>
                <div class="frow-title">每日定时自动备份</div>
                <div class="frow-sub">
                  每天 {{ String(form.backupHour ?? 0).padStart(2, '0') }}:00（UTC+8）在服务器数据目录 backups/
                  下生成一份 JSON 备份，并自动清理超出保留份数的旧自动备份。修改后请在底部“保存并应用”。
                </div>
              </div>
              <label class="switch"
                ><input v-model="form.backupEnabled" type="checkbox" aria-label="启用自动备份" /><span
                  class="switch-track"
                ></span
              ></label>
            </div>
            <div class="ops-form-grid" style="margin-top: 4px">
              <div class="field">
                <label for="bk-hour">每日备份时间（UTC+8 小时）</label>
                <input id="bk-hour" v-model.number="form.backupHour" class="adm-input" type="number" min="0" max="23" />
                <em>0–23；例如 3 表示每天凌晨 03:00</em>
              </div>
              <div class="field">
                <label for="bk-keep">自动备份保留份数</label>
                <input id="bk-keep" v-model.number="form.backupKeep" class="adm-input" type="number" min="3" max="60" />
                <em>保留最近 3–60 份自动备份</em>
              </div>
            </div>
            <div class="backup-actions" style="justify-content: flex-start; margin-top: 16px">
              <button type="button" class="adm-btn ghost" :disabled="backupLoading" @click="loadBackups">
                {{ backupLoading ? '刷新中…' : '刷新列表' }}
              </button>
              <button type="button" class="adm-btn primary" :disabled="backupCreating" @click="createBackupNow">
                {{ backupCreating ? '正在备份…' : '立即创建备份' }}
              </button>
            </div>
            <p class="adm-desc" style="margin: 12px 0 0">
              上次自动备份：{{
                backupMeta.lastAutoAt ? fmtTime(backupMeta.lastAutoAt) : '暂无（每天到达设定时间后自动生成）'
              }}；当前保留自动备份 {{ backupMeta.keep }} 份。
            </p>
          </section>

          <section class="adm-card">
            <h3>备份文件 <span class="h3-extra">{{ backupList.length }} 份</span></h3>
            <p v-if="!backupList.length" class="adm-desc">暂无备份文件，可点击上方“立即创建备份”生成第一份备份。</p>
            <div v-else class="bk-list">
              <div v-for="b in backupList" :key="b.name" class="bk-row">
                <div class="bk-info">
                  <span class="bk-name">{{ b.name }}</span>
                  <span class="bk-meta">
                    <span class="ad-badge">{{ b.auto ? '自动' : '手动' }}</span>
                    {{ fmtBytes(b.size) }} · {{ fmtTime(b.createdAt) }}
                  </span>
                </div>
                <div class="bk-actions">
                  <button type="button" class="adm-btn ghost sm" @click="downloadBackupFile(b.name)">下载</button>
                  <button
                    type="button"
                    class="adm-btn ghost sm"
                    :disabled="restoreBusy"
                    @click="restoreBackupFile(b.name)"
                  >
                    恢复
                  </button>
                  <button type="button" class="adm-btn danger sm" @click="deleteBackupFile(b.name)">删除</button>
                </div>
              </div>
            </div>
          </section>

          <section class="adm-card">
            <h3>导出备份</h3>
            <p class="adm-desc">
              生成一份 JSON 备份文件，包含：站点安全与限流配置（含 IP
              黑白名单）、广告及曝光点击计数、站点字体、公告与维护模式、节点监控配置与记录、每日统计历史、最近操作日志。管理员账号密码、TOTP
              密钥、Mailgun API 密钥不会写入备份。
            </p>
            <button type="button" class="adm-btn primary" :disabled="backupBusy" @click="exportBackup">
              {{ backupBusy ? '正在生成…' : '导出 JSON 备份' }}
            </button>
          </section>

          <section class="adm-card">
            <h3>从备份恢复</h3>
            <p class="adm-desc">
              选择由本站导出的 JSON
              备份文件。恢复会覆盖当前配置、广告、公告、节点监控和操作日志，请确认后再执行；管理员账号密码与 TOTP
              状态不受影响。上方的自动/手动备份也可直接点击“恢复”。
            </p>
            <input
              :key="backupInputKey"
              class="backup-file"
              type="file"
              accept=".json,application/json"
              @change="onRestoreFile"
            />
            <p v-if="restoreErr" class="adm-err" style="margin-top: 12px">{{ restoreErr }}</p>
            <div v-if="restorePayload" class="restore-preview">
              <div>
                <strong>{{ restoreFile }}</strong> · 导出时间 {{ fmtTime(Date.parse(restorePayload.exportedAt)) }}
              </div>
              <div class="restore-sections">
                <span v-for="k in Object.keys(restorePayload.data || {})" :key="k" class="ad-badge">{{ k }}</span>
              </div>
            </div>
            <div class="backup-actions" style="justify-content: flex-start; margin-top: 16px">
              <button
                type="button"
                class="adm-btn danger"
                :disabled="!restorePayload || restoreBusy"
                @click="restoreBackup"
              >
                {{ restoreBusy ? '正在恢复…' : '确认恢复备份' }}
              </button>
            </div>
          </section>
        </template>

        <!-- ============ 账号安全 ============ -->
        <template v-else-if="tab === 'account'">
          <div class="adm-title-row">
            <div>
              <h2>账号安全</h2>
              <p>管理员账号与密码以 scrypt 加盐哈希保存在数据目录，服务端不保存明文</p>
            </div>
          </div>

          <section class="adm-card">
            <h3>当前账号</h3>
            <div class="kv">
              <div class="kv-item">
                <span class="kv-label">管理员账号</span><span class="kv-value">{{ me?.username }}</span>
              </div>
              <div class="kv-item">
                <span class="kv-label">密码最近修改</span
                ><span class="kv-value">{{ fmtTime(me?.passwordUpdatedAt) }}</span>
              </div>
              <div class="kv-item">
                <span class="kv-label">当前会话到期</span><span class="kv-value">{{ fmtTime(me?.expiresAt) }}</span>
              </div>
              <div class="kv-item">
                <span class="kv-label">登录保护</span><span class="kv-value">连续失败 5 次锁定 15 分钟</span>
              </div>
              <div class="kv-item">
                <span class="kv-label">两步验证（TOTP）</span
                ><span class="kv-value" :class="me?.totpEnabled ? 'ok' : 'off'">{{
                  me?.totpEnabled ? '已开启' : '未开启'
                }}</span>
              </div>
            </div>
          </section>

          <section class="adm-card">
            <h3>
              两步验证（TOTP）
              <span class="h3-extra" :class="{ 'mail-ok': me?.totpEnabled }">{{
                me?.totpEnabled ? '已开启' : '未开启'
              }}</span>
            </h3>
            <p class="adm-desc">
              开启后，除账号密码外还需输入验证器应用生成的 6 位动态码（30 秒刷新）。支持 Google Authenticator、Microsoft
              Authenticator、1Password 等标准 TOTP 应用。
            </p>

            <template v-if="!me?.totpEnabled">
              <div v-if="!totpSetup" class="totp-start">
                <button type="button" class="adm-btn primary" :disabled="totpBusy" @click="startTotp">
                  {{ totpBusy ? '正在生成…' : '开启两步验证' }}
                </button>
                <p v-if="totpErr" class="adm-err" style="margin-top: 12px">{{ totpErr }}</p>
              </div>
              <div v-else class="totp-setup">
                <div class="kv">
                  <div class="kv-item">
                    <span class="kv-label">绑定密钥（手动输入到验证器）</span>
                    <span class="kv-value totp-secret">
                      <code>{{ totpSetup.secret }}</code>
                      <button type="button" class="copy-mini" @click="copyText(totpSetup.secret, 'secret')">
                        {{ copiedKey === 'secret' ? '已复制' : '复制' }}
                      </button>
                    </span>
                  </div>
                  <div class="kv-item">
                    <span class="kv-label">验证器链接（otpauth://）</span>
                    <span class="kv-value totp-secret">
                      <code class="totp-uri">{{ totpSetup.otpauth }}</code>
                      <button type="button" class="copy-mini" @click="copyText(totpSetup.otpauth, 'otpauth')">
                        {{ copiedKey === 'otpauth' ? '已复制' : '复制' }}
                      </button>
                    </span>
                  </div>
                </div>
                <p class="adm-desc" style="margin: 12px 0">
                  在验证器中选择“输入设置密钥”，账号名填 <code>{{ totpSetup.account }}</code
                  >，粘贴上方密钥；或打开 otpauth 链接。然后输入验证器中显示的 6 位验证码完成绑定。
                </p>
                <div class="field" style="max-width: 280px">
                  <label for="totp-enable-code">6 位验证码</label>
                  <input
                    id="totp-enable-code"
                    v-model="totpCodeInput"
                    class="adm-input"
                    type="text"
                    inputmode="numeric"
                    autocomplete="one-time-code"
                    maxlength="6"
                    placeholder="000000"
                    @keyup.enter="enableTotp"
                  />
                </div>
                <p v-if="totpErr" class="adm-err" role="alert">{{ totpErr }}</p>
                <div class="backup-actions" style="justify-content: flex-start; margin-top: 0">
                  <button
                    type="button"
                    class="adm-btn ghost"
                    :disabled="totpBusy"
                    @click="totpSetup = null; totpErr = ''; totpCodeInput = ''"
                  >
                    取消
                  </button>
                  <button type="button" class="adm-btn primary" :disabled="totpBusy" @click="enableTotp">
                    {{ totpBusy ? '验证中…' : '验证并开启' }}
                  </button>
                </div>
              </div>
            </template>

            <template v-else>
              <div v-if="totpRecovery.length" class="totp-recovery">
                <div class="frow-title">请立即保存以下恢复码（仅显示一次）</div>
                <p class="adm-desc" style="margin: 4px 0 10px">
                  丢失验证器时可使用任一未使用的恢复码代替动态码登录，每个恢复码只能使用一次。
                </p>
                <div class="recovery-grid">
                  <code v-for="c in totpRecovery" :key="c">{{ c }}</code>
                </div>
                <div class="backup-actions" style="justify-content: flex-start; margin-top: 12px">
                  <button type="button" class="adm-btn ghost sm" @click="copyText(totpRecovery.join('\n'), 'recovery')">
                    {{ copiedKey === 'recovery' ? '已复制全部恢复码' : '复制全部恢复码' }}
                  </button>
                </div>
              </div>
              <form class="pwd-form" @submit.prevent="disableTotp">
                <p class="adm-desc">关闭两步验证需要验证当前密码与一个有效的动态码或恢复码。</p>
                <label class="field">
                  <span>当前密码</span>
                  <input
                    v-model="totpDisable.password"
                    class="adm-input"
                    type="password"
                    autocomplete="current-password"
                  />
                </label>
                <label class="field">
                  <span>动态码 / 恢复码</span>
                  <input
                    v-model="totpDisable.code"
                    class="adm-input"
                    type="text"
                    inputmode="numeric"
                    autocomplete="one-time-code"
                    maxlength="20"
                    placeholder="6 位动态码或恢复码"
                  />
                </label>
                <p v-if="totpErr" class="adm-err" role="alert">{{ totpErr }}</p>
                <button type="submit" class="adm-btn danger" :disabled="totpBusy">
                  {{ totpBusy ? '处理中…' : '关闭两步验证' }}
                </button>
              </form>
            </template>
          </section>

          <section class="adm-card">
            <h3>修改登录密码</h3>
            <p class="adm-desc">
              新密码需为 8–128 位且同时包含字母和数字；修改成功后，其他已登录的会话会立即失效，当前页面自动续期。
            </p>
            <form class="pwd-form" @submit.prevent="changePassword">
              <label class="field">
                <span>当前密码</span>
                <input v-model="pwd.current" class="adm-input" type="password" autocomplete="current-password" />
              </label>
              <label class="field">
                <span>新密码</span>
                <input v-model="pwd.next" class="adm-input" type="password" autocomplete="new-password" />
              </label>
              <label class="field">
                <span>确认新密码</span>
                <input v-model="pwd.confirm" class="adm-input" type="password" autocomplete="new-password" />
              </label>
              <p v-if="pwdErr" class="adm-err" role="alert">{{ pwdErr }}</p>
              <button type="submit" class="adm-btn primary" :disabled="pwdBusy">
                {{ pwdBusy ? '正在保存…' : '修改密码' }}
              </button>
            </form>
          </section>
        </template>

        <!-- ============ 操作日志 ============ -->
        <template v-else-if="tab === 'audit'">
          <div class="adm-title-row">
            <div>
              <h2>操作日志</h2>
              <p>记录管理后台的关键操作，仅保留最近 200 条，不记录操作 IP 与密码</p>
            </div>
            <button type="button" class="adm-btn ghost sm" :disabled="auditLoading" @click="loadAudit">
              {{ auditLoading ? '刷新中…' : '刷新日志' }}
            </button>
          </div>

          <section class="adm-card">
            <div v-if="!auditItems.length" class="adm-empty">暂无操作记录</div>
            <div v-else class="table-wrap">
              <table class="adm-table">
                <thead>
                  <tr>
                    <th>时间</th>
                    <th>操作</th>
                    <th>账号</th>
                    <th>详情</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(it, i) in auditItems" :key="i">
                    <td class="t">{{ fmtTime(it.t) }}</td>
                    <td>
                      <span class="act-badge">{{ ACTION_LABELS[it.action] || it.action }}</span>
                    </td>
                    <td>{{ it.user }}</td>
                    <td class="detail">{{ it.detail || '—' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </template>

        <!-- 配置类页面的保存栏 -->
        <div v-if="isConfigTab" class="adm-savebar" :class="{ dirty }">
          <span class="state">{{ dirty ? '有未保存的更改' : '当前配置已生效，无未保存更改' }}</span>
          <div class="savebar-actions">
            <button type="button" class="adm-btn ghost sm" :disabled="!dirty || saving" @click="discardChanges">
              放弃更改
            </button>
            <button type="button" class="adm-btn ghost sm" :disabled="saving" @click="restoreDefaults">
              填入环境默认值
            </button>
            <button type="button" class="adm-btn primary sm" :disabled="!dirty || saving" @click="saveSettings">
              {{ saving ? '保存中…' : '保存并应用' }}
            </button>
          </div>
        </div>
      </main>
    </div>
  </div>

  <Transition name="adm-toast">
    <div v-if="toast" class="adm-toast" :class="toast.type" role="status">{{ toast.text }}</div>
  </Transition>
</template>

<style scoped>
.admin-wrap {
  padding: 26px 0 60px;
}
.admin-wrap.login-mode {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 0;
}
.adm-checking {
  color: var(--text-2);
  font-size: 14px;
}

/* ---------- 登录 ---------- */
.login-theme-btn {
  position: fixed;
  top: max(18px, env(safe-area-inset-top));
  right: max(18px, env(safe-area-inset-right));
  z-index: 20;
  width: 42px;
  height: 42px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  border: 1px solid var(--card-border);
  background: var(--card-bg);
  color: var(--text-2);
  box-shadow: var(--card-shadow);
  cursor: pointer;
  transition: 0.18s;
}
.login-theme-btn:hover {
  color: var(--brand-1);
  border-color: var(--brand-3);
  transform: translateY(-1px);
}
.login-theme-btn:active {
  transform: translateY(0);
}
.adm-login-card {
  width: min(100%, 408px);
  padding: 30px 28px 24px;
  border-radius: 24px;
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  box-shadow: var(--card-shadow);
}
.adm-login-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 24px;
}
.adm-login-brand h1 {
  margin: 0 0 4px;
  font-size: 20px;
  color: var(--text-1);
}
.adm-login-brand p {
  margin: 0;
  font-size: 13px;
  color: var(--text-3);
  line-height: 1.6;
}
.pwd-wrap {
  position: relative;
}
.pwd-wrap .adm-input {
  padding-right: 42px;
}
.pwd-eye {
  position: absolute;
  right: 6px;
  top: 50%;
  transform: translateY(-50%);
  width: 32px;
  height: 32px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  color: var(--text-3);
  cursor: pointer;
  border-radius: 8px;
}
.pwd-eye:hover {
  color: var(--text-1);
  background: var(--hover-bg);
}
.adm-login-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 16px;
  font-size: 13px;
}
.adm-login-foot a {
  color: var(--text-3);
}
.adm-login-foot a:hover {
  color: var(--brand-1);
  text-decoration: none;
}
.linklike {
  border: none;
  background: none;
  padding: 0;
  color: var(--text-3);
  font-size: 13px;
  cursor: pointer;
  font-family: inherit;
}
.linklike:hover {
  color: var(--brand-1);
}

/* ---------- 顶栏 ---------- */
.adm-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 18px;
}
.adm-brand {
  display: flex;
  align-items: center;
  gap: 9px;
  font-weight: 700;
  font-size: 16px;
  color: var(--text-1);
}
.adm-brand .tag {
  font-size: 13px;
  font-weight: 700;
  color: var(--brand-1);
  background: var(--icon-bg);
  border: 1px solid var(--icon-border);
  padding: 3px 9px;
  border-radius: 999px;
}
.adm-head-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.adm-user {
  color: var(--text-3);
  font-size: 13px;
  margin-right: 2px;
}
.adm-ghost {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 34px;
  padding: 0 13px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--chip-bg);
  color: var(--text-1);
  font-size: 14px;
  cursor: pointer;
  text-decoration: none;
  transition: 0.18s;
  font-family: inherit;
  white-space: nowrap;
}
.adm-ghost:hover {
  background: var(--hover-bg);
  text-decoration: none;
}
.adm-ghost.adm-icon {
  width: 34px;
  padding: 0;
}

/* ---------- 布局 ---------- */
.adm-body {
  display: grid;
  grid-template-columns: 190px minmax(0, 1fr);
  gap: 18px;
  align-items: start;
}
.adm-side {
  position: sticky;
  top: 14px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px;
  border-radius: 18px;
  background: var(--card-bg);
  border: 1px solid var(--card-border);
}
.adm-tab {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 10px 12px;
  border-radius: 12px;
  border: none;
  background: transparent;
  color: var(--text-2);
  font-size: 14px;
  cursor: pointer;
  text-align: left;
  transition: 0.18s;
  font-family: inherit;
  white-space: nowrap;
}
.adm-tab:hover {
  color: var(--text-1);
  background: var(--hover-bg);
}
.adm-tab.on {
  color: var(--text-1);
  background: var(--active-bg);
  font-weight: 700;
}
.adm-tab svg {
  flex: none;
}
.adm-main {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.adm-title-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.adm-title-row h2 {
  margin: 0 0 5px;
  font-size: 22px;
  color: var(--text-1);
}
.adm-title-row p {
  margin: 0;
  font-size: 13px;
  color: var(--text-3);
  line-height: 1.6;
}

/* ---------- 卡片与通用 ---------- */
.adm-card {
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 18px;
  padding: 18px 20px;
}
.adm-card h3 {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin: 0 0 12px;
  font-size: 15px;
  color: var(--text-1);
}
.h3-extra {
  font-size: 13px;
  font-weight: 400;
  color: var(--text-3);
  font-variant-numeric: tabular-nums;
}
.h3-extra.mail-ok {
  color: var(--adm-ok);
}
.adm-desc {
  margin: -4px 0 14px;
  font-size: 13px;
  color: var(--text-3);
  line-height: 1.75;
}
.adm-empty {
  color: var(--text-3);
  font-size: 14px;
  padding: 14px 0;
  text-align: center;
}
.adm-err {
  margin: 0 0 12px;
  padding: 9px 12px;
  border-radius: 10px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--adm-danger);
  background: rgba(224, 82, 82, 0.12);
  border: 1px solid rgba(224, 82, 82, 0.28);
}
.adm-ok-box {
  margin: 0 0 12px;
  padding: 9px 12px;
  border-radius: 10px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--adm-ok);
  background: rgba(46, 201, 141, 0.12);
  border: 1px solid rgba(46, 201, 141, 0.3);
}
.field-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.field-head label {
  flex: 1;
}
.field .linklike {
  font-size: 13px;
}

.adm-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 40px;
  padding: 0 18px;
  border-radius: 12px;
  border: 1px solid transparent;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: 0.18s;
  font-family: inherit;
  white-space: nowrap;
}
.adm-btn.block {
  width: 100%;
  height: 44px;
}
.adm-btn.sm {
  height: 34px;
  padding: 0 14px;
  font-size: 14px;
  border-radius: 999px;
}
.adm-btn.primary {
  color: #fff;
  background: linear-gradient(135deg, var(--brand-2), var(--brand-3));
  box-shadow: 0 6px 18px rgba(47, 127, 212, 0.28);
}
.adm-btn.primary:hover:not(:disabled) {
  filter: brightness(1.08);
}
.adm-btn.ghost {
  color: var(--text-1);
  background: var(--chip-bg);
  border-color: var(--border);
}
.adm-btn.ghost:hover:not(:disabled) {
  background: var(--hover-bg);
}
.adm-btn.danger {
  color: var(--adm-danger);
  background: rgba(224, 82, 82, 0.1);
  border-color: rgba(224, 82, 82, 0.3);
}
.adm-btn.danger:hover:not(:disabled) {
  background: rgba(224, 82, 82, 0.18);
}
.adm-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  box-shadow: none;
}

/* ---------- 概览 ---------- */
.adm-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}
.adm-stat {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 16px 18px;
  border-radius: 16px;
  background: var(--card-bg);
  border: 1px solid var(--card-border);
}
.s-label {
  font-size: 13px;
  color: var(--text-3);
}
.s-value {
  font-size: 21px;
  font-weight: 700;
  color: var(--text-1);
  letter-spacing: 0.01em;
  font-variant-numeric: tabular-nums;
}
.s-sub {
  font-size: 13px;
  color: var(--text-3);
  line-height: 1.5;
}

.adm-grid2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.bar-row {
  display: grid;
  grid-template-columns: 114px 1fr 50px;
  align-items: center;
  gap: 10px;
  padding: 6px 0;
}
.bar-label {
  font-size: 13px;
  color: var(--text-2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bar-track {
  height: 9px;
  border-radius: 999px;
  background: var(--bg-soft);
  overflow: hidden;
  display: block;
}
.bar-fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--brand-3), var(--brand-1));
}
.bar-num {
  font-size: 13px;
  color: var(--text-2);
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.trend {
  display: flex;
  align-items: flex-end;
  gap: 3px;
  height: 132px;
}
.trend-col {
  flex: 1;
  height: 100%;
  display: flex;
  align-items: flex-end;
  min-width: 0;
}
.trend-bar {
  width: 100%;
  border-radius: 4px 4px 2px 2px;
  background: linear-gradient(180deg, var(--brand-1), var(--brand-3));
  min-height: 3px;
}
.trend-axis {
  display: flex;
  justify-content: space-between;
  margin-top: 8px;
  font-size: 13px;
  color: var(--text-3);
}

.sec-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
.sec-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px;
  border-radius: 12px;
  background: var(--bg-soft);
}
.sec-num {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-1);
  font-variant-numeric: tabular-nums;
}
.sec-name {
  font-size: 13px;
  color: var(--text-3);
}

.kv {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 11px 16px;
}
.kv-item {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}
.kv-label {
  font-size: 13px;
  color: var(--text-3);
}
.kv-value {
  font-size: 14px;
  color: var(--text-1);
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}
.kv-value.ok {
  color: var(--adm-ok);
}
.kv-value.off {
  color: var(--adm-danger);
}

.quick-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.confirm-tip {
  font-size: 13px;
  color: var(--adm-danger);
}

/* ---------- 表单 ---------- */
.adm-input,
.adm-textarea {
  width: 100%;
  background: var(--input-bg);
  border: 1px solid var(--input-border);
  border-radius: 10px;
  color: var(--text-1);
  font-family: inherit;
  font-size: 14px;
  padding: 10px 12px;
  outline: none;
  transition:
    border-color 0.18s,
    background 0.18s;
}
.adm-input:focus,
.adm-textarea:focus {
  border-color: var(--brand-2);
}
input.adm-input[type='password'],
input.adm-input[type='text'] {
  height: 42px;
}
.adm-textarea {
  resize: vertical;
  min-height: 92px;
  line-height: 1.7;
}
.adm-textarea.mono {
  font-size: 14px;
  letter-spacing: 0.01em;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 14px;
  font-size: 13px;
  color: var(--text-2);
}
.field em {
  font-style: normal;
  font-size: 13px;
  color: var(--text-3);
  line-height: 1.5;
}

.frow {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  padding: 14px 0;
  border-bottom: 1px solid var(--divider);
}
.frow:last-child {
  border-bottom: none;
  padding-bottom: 2px;
}
.frow.col {
  flex-direction: column;
  gap: 10px;
}
.frow-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--text-1);
}
.frow-sub {
  margin-top: 3px;
  font-size: 13px;
  color: var(--text-3);
  line-height: 1.7;
}
.frow-sub code,
.adm-desc code {
  background: var(--code-bg);
  border: 1px solid var(--code-border);
  padding: 1px 5px;
  border-radius: 5px;
  font-size: 13px;
}

.switch {
  position: relative;
  width: 42px;
  height: 24px;
  flex: none;
  margin-top: 2px;
}
.switch input {
  position: absolute;
  inset: 0;
  opacity: 0;
  margin: 0;
  cursor: pointer;
  z-index: 1;
}
.switch-track {
  position: absolute;
  inset: 0;
  border-radius: 999px;
  background: var(--chip-bg);
  border: 1px solid var(--border);
  transition: 0.2s;
}
.switch-track::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.32);
  transition: transform 0.2s;
}
.switch input:checked + .switch-track {
  background: var(--brand-3);
  border-color: var(--brand-2);
}
.switch input:checked + .switch-track::after {
  transform: translateX(18px);
}
.switch input:focus-visible + .switch-track {
  box-shadow: 0 0 0 3px var(--active-bg);
}

.seg {
  display: inline-flex;
  padding: 2px;
  border-radius: 999px;
  background: var(--chip-bg);
  border: 1px solid var(--border);
  flex: none;
}
.seg button {
  border: none;
  background: transparent;
  color: var(--text-2);
  font-size: 13px;
  padding: 6px 13px;
  border-radius: 999px;
  cursor: pointer;
  font-family: inherit;
  transition: 0.18s;
}
.seg button.on {
  background: var(--active-bg);
  color: var(--text-1);
  font-weight: 700;
}

.grid-fields {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0 14px;
}
.grid-fields .field {
  margin-bottom: 0;
}

.rate-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 150px;
  align-items: center;
  gap: 16px;
  padding: 13px 0;
  border-bottom: 1px solid var(--divider);
}
.rate-row:last-child {
  border-bottom: none;
  padding-bottom: 0;
}
.rate-row.no-border {
  border-bottom: none;
  padding-bottom: 0;
}
.rate-input {
  display: flex;
  align-items: center;
  gap: 7px;
}
.rate-input .adm-input {
  text-align: right;
  padding: 9px 10px;
}
.rate-input span {
  font-size: 13px;
  color: var(--text-3);
  white-space: nowrap;
  flex: none;
}

.pwd-form {
  max-width: 420px;
}

/* ---------- 保存栏 ---------- */
.adm-savebar {
  position: sticky;
  bottom: 12px;
  z-index: 5;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 11px 16px;
  border-radius: 16px;
  background: var(--dock-bg);
  border: 1px solid var(--card-border);
  box-shadow: var(--dock-shadow);
}
.adm-savebar .state {
  font-size: 13px;
  color: var(--text-3);
}
.adm-savebar.dirty .state {
  color: var(--brand-1);
  font-weight: 700;
}
.savebar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

/* ---------- 日志 ---------- */
.table-wrap {
  overflow-x: auto;
}
.adm-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
  min-width: 560px;
}
.adm-table th,
.adm-table td {
  text-align: left;
  padding: 10px 8px;
  border-bottom: 1px solid var(--divider);
  color: var(--text-2);
  vertical-align: top;
}
.adm-table th {
  color: var(--text-3);
  font-weight: 700;
  font-size: 13px;
  white-space: nowrap;
}
.adm-table tbody tr:last-child td {
  border-bottom: none;
}
.adm-table td.t {
  white-space: nowrap;
  color: var(--text-3);
  font-variant-numeric: tabular-nums;
  font-size: 13px;
}
.adm-table td.detail {
  color: var(--text-2);
  line-height: 1.7;
  overflow-wrap: anywhere;
}
.act-badge {
  display: inline-block;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 13px;
  white-space: nowrap;
  color: var(--brand-1);
  background: var(--icon-bg);
  border: 1px solid var(--icon-border);
}

/* ---------- 广告管理 ---------- */
.ad-head-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.ad-editor {
  margin-bottom: 14px;
}
.ad-editor-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}
.ad-editor-head h3 {
  margin: 0;
}
.ad-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 14px;
}
.ad-form-grid.two {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.ad-editor input.adm-input,
.ad-editor select.adm-input {
  height: 42px;
}
.ad-editor select.adm-input {
  padding: 0 10px;
  appearance: auto;
}
.ad-height-field {
  max-width: 240px;
}
.ad-switch-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 22px;
  margin-bottom: 4px;
}
.ad-switch-row .frow {
  padding-top: 4px;
}
.ad-editor-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid var(--divider);
}
.ad-admin-list {
  display: flex;
  flex-direction: column;
}
.ad-admin-item {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 0;
  border-bottom: 1px solid var(--divider);
}
.ad-admin-item:first-child {
  padding-top: 2px;
}
.ad-admin-item:last-child {
  border-bottom: none;
  padding-bottom: 2px;
}
.ad-admin-item.off .ad-admin-main {
  opacity: 0.62;
}
.ad-admin-main {
  min-width: 0;
  flex: 1;
}
.ad-admin-title {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}
.ad-admin-title strong {
  font-size: 14px;
  color: var(--text-1);
}
.ad-badge {
  display: inline-block;
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 13px;
  line-height: 1.7;
  color: var(--text-2);
  background: var(--chip-bg);
  border: 1px solid var(--border);
  white-space: nowrap;
}
.ad-badge.type {
  color: var(--brand-1);
  background: var(--icon-bg);
  border-color: var(--icon-border);
}
.ad-badge.on {
  color: var(--adm-ok);
  border-color: rgba(46, 201, 141, 0.35);
}
.ad-badge.off {
  color: var(--adm-danger);
  border-color: rgba(224, 82, 82, 0.35);
}
.ad-admin-meta {
  margin-top: 5px;
  font-size: 13px;
  color: var(--text-3);
}
.ad-admin-summary {
  margin-top: 4px;
  font-size: 13px;
  color: var(--text-2);
  line-height: 1.65;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 640px;
}
.ad-admin-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: none;
  flex-wrap: wrap;
  justify-content: flex-end;
}

/* ---------- 每日趋势（概览） ---------- */
.daily-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}
.daily-chart {
  display: flex;
  align-items: flex-end;
  gap: 3px;
  height: 140px;
}
.daily-col {
  flex: 1;
  min-width: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
.daily-bar-wrap {
  flex: 1;
  width: 100%;
  display: flex;
  align-items: flex-end;
}
.daily-bar {
  width: 100%;
  min-height: 2px;
  border-radius: 4px 4px 2px 2px;
  background: linear-gradient(180deg, var(--brand-1), var(--brand-3));
  opacity: 0.88;
  transition: opacity 0.15s;
}
.daily-col:hover .daily-bar {
  opacity: 1;
}
.daily-x {
  font-size: 12px;
  color: var(--text-3);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.daily-chart.dense {
  gap: 2px;
}
.daily-chart.dense .daily-x {
  font-size: 10px;
}

/* ---------- 节点监控 ---------- */
.monitor-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}
.monitor-card {
  padding: 16px 18px;
  border-radius: 18px;
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.monitor-card.up {
  border-color: rgba(46, 201, 141, 0.4);
}
.monitor-card.down {
  border-color: rgba(224, 82, 82, 0.45);
}
.monitor-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.monitor-card-head strong {
  font-size: 14.5px;
  color: var(--text-1);
}
.monitor-id {
  margin-left: 6px;
  font-size: 13px;
  color: var(--text-3);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
.monitor-state {
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 700;
  color: var(--text-3);
  background: var(--chip-bg);
  border: 1px solid var(--border);
}
.monitor-state.up {
  color: var(--adm-ok);
  border-color: rgba(46, 201, 141, 0.35);
}
.monitor-state.down {
  color: var(--adm-danger);
  border-color: rgba(224, 82, 82, 0.4);
}
.monitor-url {
  font-size: 13px;
  color: var(--text-3);
  word-break: break-all;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
.monitor-metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 14px;
}
.monitor-metrics div {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}
.monitor-metrics span {
  font-size: 13px;
  color: var(--text-3);
}
.monitor-metrics b {
  font-size: 14px;
  color: var(--text-1);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}
.monitor-error {
  font-size: 13px;
  color: var(--adm-danger);
  line-height: 1.6;
  word-break: break-word;
}
.monitor-spark {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 32px;
}
.monitor-spark span {
  flex: 1;
  min-width: 2px;
  max-width: 10px;
  border-radius: 2px 2px 0 0;
  background: var(--adm-ok);
  opacity: 0.65;
}
.monitor-spark span.bad {
  background: var(--adm-danger);
  opacity: 0.85;
}
.monitor-node-edit {
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid var(--divider);
}
.monitor-node-edit-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--text-1);
  margin-bottom: 10px;
}
.monitor-node-row {
  display: grid;
  grid-template-columns: 64px minmax(110px, 170px) minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.monitor-node-id {
  font-size: 13px;
  color: var(--text-3);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  overflow: hidden;
  text-overflow: ellipsis;
}
.monitor-node-row .adm-input {
  height: 38px;
  padding: 7px 10px;
}
.monitor-node-row .switch {
  margin-top: 0;
}
.mono-input {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace !important;
  font-size: 13px !important;
}
.monitor-event {
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 13px;
  white-space: nowrap;
}
.monitor-event.down {
  color: var(--adm-danger);
  background: rgba(224, 82, 82, 0.12);
  border: 1px solid rgba(224, 82, 82, 0.3);
}
.monitor-event.up {
  color: var(--adm-ok);
  background: rgba(46, 201, 141, 0.12);
  border: 1px solid rgba(46, 201, 141, 0.3);
}

/* ---------- 备份恢复 ---------- */
.backup-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  flex-wrap: wrap;
}
.backup-file {
  display: block;
  width: 100%;
  max-width: 460px;
  font-size: 13px;
  color: var(--text-2);
}
.restore-preview {
  margin-top: 14px;
  padding: 12px 14px;
  border-radius: 12px;
  background: var(--bg-soft);
  border: 1px solid var(--divider);
  font-size: 13px;
  color: var(--text-2);
  line-height: 1.7;
}
.restore-sections {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: 8px;
}
.ad-admin-stats {
  display: flex;
  align-items: center;
  gap: 6px 14px;
  flex-wrap: wrap;
  margin-top: 5px;
  font-size: 13px;
  color: var(--text-3);
}
.ad-admin-stats b {
  color: var(--text-1);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.ad-admin-stats em {
  font-style: normal;
  color: var(--text-3);
  opacity: 0.85;
}

/* ---------- 两步验证 ---------- */
.totp-secret {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.totp-secret code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 13px;
  color: var(--text-1);
  background: var(--bg-soft);
  border: 1px solid var(--divider);
  border-radius: 8px;
  padding: 5px 9px;
  word-break: break-all;
}
.totp-secret code.totp-uri {
  max-height: 64px;
  overflow: auto;
  flex: 1;
  min-width: 180px;
}
.copy-mini {
  flex: none;
  border: 1px solid var(--divider);
  background: var(--bg-soft);
  color: var(--text-2);
  border-radius: 999px;
  padding: 3px 10px;
  font-size: 13px;
  cursor: pointer;
  font-family: inherit;
}
.copy-mini:hover {
  color: var(--brand-1);
  border-color: var(--brand-3);
}
.totp-recovery {
  margin-bottom: 16px;
  padding: 14px;
  border-radius: 14px;
  background: rgba(245, 158, 11, 0.1);
  border: 1px solid rgba(245, 158, 11, 0.3);
}
.recovery-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}
.recovery-grid code {
  text-align: center;
  padding: 7px 6px;
  border-radius: 8px;
  background: var(--card-bg);
  border: 1px solid var(--divider);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 13px;
  color: var(--text-1);
  letter-spacing: 0.04em;
}

/* ---------- Toast ---------- */
.adm-toast {
  position: fixed;
  left: 50%;
  bottom: 26px;
  transform: translateX(-50%);
  z-index: 60;
  max-width: min(92vw, 520px);
  padding: 10px 18px;
  border-radius: 999px;
  font-size: 14px;
  background: var(--toast-bg);
  color: var(--toast-text);
  border: 1px solid var(--border);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.3);
  text-align: center;
}
.adm-toast.err {
  color: var(--adm-danger);
  border-color: rgba(224, 82, 82, 0.45);
}
.adm-toast-enter-active,
.adm-toast-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}
.adm-toast-enter-from,
.adm-toast-leave-to {
  opacity: 0;
  transform: translate(-50%, 8px);
}

.admin-wrap {
  --adm-ok: #2ec98d;
  --adm-danger: #ff7b7b;
}
html[data-theme='light'] .admin-wrap {
  --adm-ok: #168a5b;
  --adm-danger: #c9373b;
}

/* ---------- 响应式 ---------- */
@media (max-width: 900px) {
  .adm-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .adm-grid2 {
    grid-template-columns: 1fr;
  }
  .grid-fields {
    grid-template-columns: 1fr;
    gap: 12px;
  }
}
@media (max-width: 760px) {
  .ad-form-grid,
  .ad-form-grid.two,
  .ad-switch-row {
    grid-template-columns: 1fr;
  }
  .monitor-grid {
    grid-template-columns: 1fr;
  }
  .monitor-node-row {
    grid-template-columns: 52px 1fr auto;
  }
  .monitor-node-row .mono-input {
    grid-column: 1 / -1;
  }
  .recovery-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .ad-admin-item {
    flex-direction: column;
    gap: 10px;
  }
  .ad-admin-actions {
    justify-content: flex-start;
  }
  .ad-admin-summary {
    white-space: normal;
  }
  .admin-wrap {
    padding: 18px 0 44px;
  }
  .adm-body {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  .adm-side {
    position: static;
    flex-direction: row;
    overflow-x: auto;
    padding: 6px;
    gap: 2px;
    -webkit-overflow-scrolling: touch;
  }
  .adm-tab {
    padding: 8px 11px;
    font-size: 14px;
  }
  .adm-title-row h2 {
    font-size: 19px;
  }
  .adm-card {
    padding: 16px;
  }
  .kv {
    grid-template-columns: 1fr;
  }
  .sec-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .bar-row {
    grid-template-columns: 96px 1fr 44px;
    gap: 8px;
  }
  .rate-row {
    grid-template-columns: minmax(0, 1fr) 128px;
    gap: 10px;
  }
  .adm-savebar {
    padding: 10px 12px;
  }
  .adm-savebar .state {
    width: 100%;
  }
  .frow {
    gap: 12px;
  }
}
@media (max-width: 420px) {
  .adm-stats {
    gap: 10px;
  }
  .adm-stat {
    padding: 14px;
  }
  .s-value {
    font-size: 18px;
  }
}

/* 站点字体选择卡片 */
.site-font-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.site-font-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px 16px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--surface-2, rgba(255, 255, 255, 0.03));
  color: var(--text-1);
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.18s ease,
    box-shadow 0.18s ease,
    background-color 0.18s ease,
    transform 0.18s ease;
}
.site-font-card:hover {
  border-color: var(--brand-1);
  transform: translateY(-1px);
}
.site-font-card.on {
  border-color: var(--brand-1);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--brand-1) 24%, transparent);
  background: color-mix(in srgb, var(--brand-1) 8%, var(--surface-2, transparent));
}
.site-font-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.site-font-head strong {
  font-size: 15px;
}
.site-font-radio {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 2px solid var(--line);
  flex: none;
  position: relative;
}
.site-font-card.on .site-font-radio {
  border-color: var(--brand-1);
}
.site-font-card.on .site-font-radio::after {
  content: '';
  position: absolute;
  inset: 2px;
  border-radius: 50%;
  background: var(--brand-1);
}
.site-font-sample {
  font-size: 18px;
  line-height: 1.4;
  letter-spacing: 0.01em;
  color: var(--text-1);
}
.site-font-meta {
  font-size: 12.5px;
  color: var(--text-2, var(--text-3));
  line-height: 1.45;
}
@media (max-width: 820px) {
  .site-font-grid {
    grid-template-columns: 1fr;
  }
}

/* 运维告警与备份列表 */
.ops-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}
.ops-metric {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 14px 15px;
  border: 1px solid var(--line);
  border-radius: 13px;
  background: var(--surface-2, rgba(255, 255, 255, 0.03));
}
.ops-metric.bad {
  border-color: color-mix(in srgb, #e5484d 55%, var(--line));
  background: color-mix(in srgb, #e5484d 9%, var(--surface-2, transparent));
}
.ops-label {
  font-size: 12.5px;
  color: var(--text-2, var(--text-3));
}
.ops-value {
  font-size: 21px;
  line-height: 1.25;
  font-weight: 700;
  color: var(--text-1);
}
.ops-metric.bad .ops-value {
  color: #e5484d;
}
.ops-sub {
  font-size: 12px;
  line-height: 1.5;
  color: var(--text-2, var(--text-3));
  word-break: break-word;
}
.ops-alerts {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 14px;
}
.ops-alert {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 10px 13px;
  border-radius: 10px;
  border: 1px solid color-mix(in srgb, #d97706 40%, var(--line));
  background: color-mix(in srgb, #d97706 9%, transparent);
  font-size: 13px;
  line-height: 1.55;
}
.ops-alert.critical {
  border-color: color-mix(in srgb, #e5484d 48%, var(--line));
  background: color-mix(in srgb, #e5484d 9%, transparent);
}
.ops-alert strong {
  font-size: 13.5px;
}
.ops-alert span {
  color: var(--text-2, var(--text-3));
}
.ops-ok {
  margin: 13px 0 0;
  font-size: 13px;
  color: #1a9d63;
}
.ops-form-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px 16px;
  margin-top: 6px;
}
.ops-upstream {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 10px;
  margin-top: 8px;
}
.ops-svc {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 11px;
  background: var(--surface-2, rgba(255, 255, 255, 0.03));
  font-size: 13px;
}
.ops-svc-name {
  font-weight: 600;
  white-space: nowrap;
}
.ops-svc-meta {
  margin-left: auto;
  color: var(--text-2, var(--text-3));
  font-size: 12px;
  white-space: nowrap;
}
.ops-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex: none;
  background: #9aa8b6;
}
.ops-dot.up {
  background: #1a9d63;
  box-shadow: 0 0 0 3px rgba(26, 157, 99, 0.16);
}
.ops-dot.down {
  background: #e5484d;
  box-shadow: 0 0 0 3px rgba(229, 72, 77, 0.16);
}
.bk-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 6px;
}
.bk-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 11px 13px;
  border: 1px solid var(--line);
  border-radius: 11px;
  background: var(--surface-2, rgba(255, 255, 255, 0.03));
}
.bk-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.bk-name {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text-1);
  word-break: break-all;
}
.bk-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  font-size: 12px;
  color: var(--text-2, var(--text-3));
}
.bk-actions {
  display: flex;
  gap: 6px;
  flex: none;
}
@media (max-width: 900px) {
  .ops-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .ops-form-grid {
    grid-template-columns: 1fr;
  }
  .bk-row {
    flex-direction: column;
    align-items: stretch;
  }
  .bk-actions {
    justify-content: flex-end;
  }
}
</style>
