/**
 * GH-Proxy 邮件通知（零依赖，Node 18+/22，Mailgun HTTP API）
 *
 * 环境变量（宿主机 .env，不进 Git）：
 *   MAILGUN_KEY     Mailgun Private API key（api:key）
 *   MAILGUN_DOMAIN  发送域名，默认 gpt6666.org
 *   MAILGUN_REGION  us（默认）或 eu
 *   MAIL_FROM       发件人，默认 "GH-Proxy <noreply@gpt6666.org>"
 *   NOTIFY_TO       默认收件人，逗号分隔；也可在管理后台修改
 *   NOTIFY_ENABLED  1/0，总开关（默认 1）
 *   NOTIFY_LOGIN    1/0，管理员登录提醒（默认 1）
 *   NOTIFY_PASSWORD 1/0，修改密码提醒（默认 1）
 *   NOTIFY_SECURITY 1/0，安全拦截告警（默认 1）
 *   NOTIFY_MONITOR  1/0，节点异常/恢复通知（默认 1）
 *   NOTIFY_SECURITY_THRESHOLD  聚合窗口内拦截次数阈值（默认 30）
 *   NOTIFY_SECURITY_WINDOW_SEC 聚合窗口秒数（默认 60）
 *   NOTIFY_COOLDOWN_MIN        同类安全告警冷却分钟（默认 30）
 *   PUBLIC_BASE_URL 站点地址，默认 https://gh.gpt6666.org
 *
 * 约定：所有通知异步发送，不阻塞请求；发送失败只记录不含密钥的错误信息到服务日志。
 */

const HOSTS = { us: 'api.mailgun.net', eu: 'api.eu.mailgun.net' }
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const MAX_RECIPIENTS = 10

function envBool(name, fallback) {
  const raw = process.env[name]
  if (raw === undefined || raw === '') return fallback
  return !/^(0|false|off|no)$/i.test(String(raw).trim())
}

function parseRecipients(input) {
  const list = Array.isArray(input)
    ? input
    : String(input || '').split(/[\s,;]+/)
  const out = []
  for (const raw of list) {
    const addr = String(raw || '').trim()
    if (!addr) continue
    if (addr.length > 254 || !EMAIL_RE.test(addr)) continue
    if (!out.includes(addr)) out.push(addr)
    if (out.length >= MAX_RECIPIENTS) break
  }
  return out
}

function isValidEmail(s) {
  return typeof s === 'string' && s.length <= 254 && EMAIL_RE.test(s)
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]))
}

function maskIp(ip) {
  const s = String(ip || '')
  if (!s) return 'unknown'
  if (s.includes(':')) {
    const parts = s.split(':').filter(Boolean)
    return parts.slice(0, 2).join(':') + ':…'
  }
  const parts = s.split('.')
  if (parts.length === 4) return `${parts[0]}.${parts[1]}.${parts[2]}.*`
  return s
}

function fmtTime(ts = Date.now()) {
  try {
    const s = new Intl.DateTimeFormat('zh-CN', {
      timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
    }).format(new Date(ts))
    return s + '（UTC+8）'
  } catch {
    return new Date(ts).toISOString()
  }
}

function renderEmail({ title, intro, rows = [], note = '', footer }) {
  const rowsHtml = rows.map(([k, v]) => `
    <tr>
      <td style="padding:9px 0;border-bottom:1px solid #e8edf4;color:#6b7c93;font-size:13px;width:116px;vertical-align:top;">${esc(k)}</td>
      <td style="padding:9px 0;border-bottom:1px solid #e8edf4;color:#18283d;font-size:13px;line-height:1.7;word-break:break-word;">${esc(v)}</td>
    </tr>`).join('')
  const html = `<!doctype html>
<html lang="zh-CN">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:#eef4fb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif;">
  <div style="max-width:560px;margin:0 auto;padding:28px 14px;">
    <div style="background:#ffffff;border:1px solid #dbe6f3;border-radius:16px;overflow:hidden;box-shadow:0 8px 28px rgba(24,52,92,.08);">
      <div style="padding:20px 24px;background:linear-gradient(135deg,#2f7fd4,#4aa3e8);color:#ffffff;">
        <div style="font-size:15px;font-weight:700;letter-spacing:.02em;">GH-Proxy</div>
        <div style="margin-top:4px;font-size:12px;opacity:.86;">GitHub 全球加速网关 · 系统通知</div>
      </div>
      <div style="padding:24px;">
        <h1 style="margin:0 0 8px;font-size:19px;color:#18283d;line-height:1.5;">${esc(title)}</h1>
        <p style="margin:0 0 18px;font-size:13px;line-height:1.8;color:#4a5d73;">${esc(intro)}</p>
        <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;">${rowsHtml}</table>
        ${note ? `<p style="margin:18px 0 0;padding:12px 14px;border-radius:10px;background:#f4f8fd;border:1px solid #dfeaf7;color:#4a5d73;font-size:12.5px;line-height:1.75;">${esc(note)}</p>` : ''}
      </div>
      <div style="padding:14px 24px;border-top:1px solid #e8edf4;color:#8a9aab;font-size:11.5px;line-height:1.7;">
        ${esc(footer || '此邮件由 GH-Proxy 后端自动发送，请勿直接回复。')}
      </div>
    </div>
  </div>
</body>
</html>`
  const text = [
    title,
    '',
    intro,
    ...(rows.length ? ['', ...rows.map(([k, v]) => `${k}：${v}`)] : []),
    ...(note ? ['', note] : []),
    '',
    footer || '此邮件由 GH-Proxy 后端自动发送，请勿直接回复。',
  ].join('\n')
  return { html, text }
}

export function createMailer(opts = {}) {
  const log = opts.log || console
  const config = {
    key: String(process.env.MAILGUN_KEY || '').trim(),
    domain: String(process.env.MAILGUN_DOMAIN || 'gpt6666.org').trim().toLowerCase() || 'gpt6666.org',
    region: String(process.env.MAILGUN_REGION || 'us').trim().toLowerCase() === 'eu' ? 'eu' : 'us',
    from: String(process.env.MAIL_FROM || 'GH-Proxy <noreply@gpt6666.org>').trim(),
    baseUrl: String(process.env.PUBLIC_BASE_URL || 'https://gh.gpt6666.org').replace(/\/+$/, ''),
    timeoutMs: Math.max(2000, Number(process.env.MAIL_TIMEOUT_MS || 12000) || 12000),
  }
  if (config.domain === 'mjjer.com') {
    // 防止误把 SSO/天气站的 env 直接复用到这里：本项目要求 gpt6666.org 发信域名
    config.domain = 'gpt6666.org'
  }
  const envPrefs = {
    enabled: envBool('NOTIFY_ENABLED', true),
    to: parseRecipients(process.env.NOTIFY_TO),
    login: envBool('NOTIFY_LOGIN', true),
    password: envBool('NOTIFY_PASSWORD', true),
    security: envBool('NOTIFY_SECURITY', true),
    monitor: envBool('NOTIFY_MONITOR', true),
  }
  let prefs = {
    ...envPrefs,
    threshold: Math.max(1, Number(process.env.NOTIFY_SECURITY_THRESHOLD || 30) || 30),
    windowMs: Math.max(5, Number(process.env.NOTIFY_SECURITY_WINDOW_SEC || 60) || 60) * 1000,
    cooldownMs: Math.max(1, Number(process.env.NOTIFY_COOLDOWN_MIN || 30) || 30) * 60e3,
  }

  let lastSentAt = 0
  let lastOk = null
  let lastError = ''
  let securityCounts = {}
  let securityTimer = 0
  let lastSecuritySentAt = 0

  const configured = () => !!(config.key && config.domain && config.from)
  const ready = () => configured() && prefs.enabled && prefs.to.length > 0

  function updatePrefs(next = {}) {
    if (typeof next.enabled === 'boolean') prefs.enabled = next.enabled
    if (typeof next.login === 'boolean') prefs.login = next.login
    if (typeof next.password === 'boolean') prefs.password = next.password
    if (typeof next.security === 'boolean') prefs.security = next.security
    if (typeof next.monitor === 'boolean') prefs.monitor = next.monitor
    if (typeof next.ops === 'boolean') prefs.ops = next.ops
    if (Array.isArray(next.to) || typeof next.to === 'string') prefs.to = parseRecipients(next.to)
    if (!prefs.enabled || !prefs.security) {
      securityCounts = {}
      if (securityTimer) { clearTimeout(securityTimer); securityTimer = 0 }
    }
  }

  function envSettings() {
    return {
      notifyEnabled: envPrefs.enabled,
      notifyTo: [...envPrefs.to],
      notifyLogin: envPrefs.login,
      notifyPassword: envPrefs.password,
      notifySecurity: envPrefs.security,
      notifyMonitor: envPrefs.monitor,
      notifyOps: envPrefs.ops,
      notifySecurityThreshold: Math.max(1, Number(process.env.NOTIFY_SECURITY_THRESHOLD || 30) || 30),
    }
  }

  function status() {
    return {
      configured: configured(),
      ready: ready(),
      enabled: prefs.enabled,
      transport: 'mailgun',
      domain: config.domain,
      region: config.region,
      from: config.from,
      to: [...prefs.to],
      login: prefs.login,
      password: prefs.password,
      security: prefs.security,
      monitor: prefs.monitor,
      ops: prefs.ops,
      threshold: prefs.threshold,
      cooldownMin: Math.round(prefs.cooldownMs / 60e3),
      lastSentAt: lastSentAt || null,
      lastOk,
      lastError: lastError || '',
    }
  }

  async function sendMessage({ subject, text, html, to, tags = [] }) {
    if (!configured()) throw new Error('Mailgun 未配置（缺少 MAILGUN_KEY / MAILGUN_DOMAIN / MAIL_FROM）')
    const recipients = to !== undefined ? parseRecipients(to) : prefs.to
    if (!recipients.length) throw new Error('未配置有效的收件邮箱')
    const params = new URLSearchParams()
    params.append('from', config.from)
    params.append('to', recipients.join(','))
    params.append('subject', String(subject || '').slice(0, 200))
    params.append('text', String(text || ''))
    if (html) params.append('html', html)
    for (const tag of tags) params.append('o:tag', String(tag))
    // 便于在邮件客户端里“回复”时指向站点而非无效的 noreply 地址时也可配置
    if (process.env.MAIL_REPLY_TO) params.append('h:Reply-To', String(process.env.MAIL_REPLY_TO))

    const host = HOSTS[config.region] || HOSTS.us
    const url = `https://${host}/v3/${encodeURIComponent(config.domain)}/messages`
    const auth = Buffer.from(`api:${config.key}`).toString('base64')
    let res
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: {
          authorization: `Basic ${auth}`,
          'content-type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
        signal: AbortSignal.timeout(config.timeoutMs),
      })
    } catch (e) {
      const msg = e && e.name === 'TimeoutError' ? 'Mailgun 请求超时' : `Mailgun 网络错误：${e.message || e}`
      lastSentAt = Date.now(); lastOk = false; lastError = msg
      log.warn('[mail] 发送失败：' + msg)
      throw new Error(msg)
    }
    const raw = await res.text().catch(() => '')
    let data = null
    try { data = raw ? JSON.parse(raw) : null } catch { /* ignore */ }
    if (!res.ok) {
      const why = (data && (data.message || data.error)) || raw.slice(0, 200) || `HTTP ${res.status}`
      const msg = `Mailgun 返回 ${res.status}：${String(why).slice(0, 240)}`
      lastSentAt = Date.now(); lastOk = false; lastError = msg
      log.warn('[mail] 发送失败：' + msg)
      throw new Error(msg)
    }
    const id = (data && data.id) || ''
    lastSentAt = Date.now(); lastOk = true; lastError = ''
    log.log(`[mail] 已提交 Mailgun 队列 subject=${JSON.stringify(String(subject || '').slice(0, 80))} id=${id}`)
    return { ok: true, id, to: recipients, subject }
  }

  function fire(subject, content, { tags = [], gate = true } = {}) {
    if (!gate || !ready()) return
    sendMessage({ subject, ...content, tags }).catch(() => { /* 已记录日志，不向调用方抛错 */ })
  }

  function notifyLogin({ username } = {}) {
    const time = fmtTime()
    const title = '管理后台登录提醒'
    const intro = `管理员账号「${username || 'unknown'}」刚刚登录了 GH-Proxy 管理后台。`
    const rows = [
      ['登录账号', username || 'unknown'],
      ['登录时间', time],
      ['登录入口', config.baseUrl + '/admin'],
    ]
    const note = '如果这不是你本人的操作，请立即修改后台密码，并检查“操作日志”中是否有异常登录或配置改动。'
    const content = renderEmail({ title, intro, rows, note, footer: 'GH-Proxy 安全通知 · 由 Mailgun 发送' })
    fire(`登录提醒｜GH-Proxy 管理后台`, { ...content, subject: `登录提醒｜GH-Proxy 管理后台` }, {
      tags: ['gh-proxy', 'admin-login'],
      gate: prefs.enabled && prefs.login,
    })
  }

  function notifyLoginLocked({ username, ip, minutes = 15, attempts = 5 } = {}) {
    const title = '管理后台登录失败已锁定'
    const intro = `管理后台连续多次登录失败，来源已临时锁定 ${minutes} 分钟。`
    const rows = [
      ['尝试账号', username || '（空）'],
      ['来源 IP', maskIp(ip)],
      ['连续失败', `${attempts} 次`],
      ['锁定时间', fmtTime()],
      ['锁定截止', fmtTime(Date.now() + minutes * 60000)],
    ]
    const note = '该提醒仅在 IP 触发锁定时发送一次，登录失败 IP 不会写入后台审计日志。'
    const content = renderEmail({ title, intro, rows, note, footer: 'GH-Proxy 安全通知 · 由 Mailgun 发送' })
    fire('安全提醒｜管理后台登录失败已锁定', content, {
      tags: ['gh-proxy', 'admin-login-locked'],
      gate: prefs.enabled && prefs.login,
    })
  }

  function notifyPasswordChanged({ username } = {}) {
    const title = '管理后台密码已修改'
    const intro = `管理员账号「${username || 'unknown'}」的登录密码刚刚被修改，其他已登录会话已全部失效。`
    const rows = [
      ['管理员账号', username || 'unknown'],
      ['修改时间', fmtTime()],
      ['登录入口', config.baseUrl + '/admin'],
    ]
    const note = '如果这不是你本人的操作，请立即使用新密码登录后台，并检查配置、IP 名单与操作日志。'
    const content = renderEmail({ title, intro, rows, note, footer: 'GH-Proxy 安全通知 · 由 Mailgun 发送' })
    fire('安全提醒｜GH-Proxy 管理后台密码已修改', content, {
      tags: ['gh-proxy', 'admin-password'],
      gate: prefs.enabled && prefs.password,
    })
  }

  function flushSecurityAlerts() {
    const counts = securityCounts
    securityCounts = {}
    const total = Object.values(counts).reduce((a, b) => a + b, 0)
    if (!total || total < prefs.threshold) return
    const now = Date.now()
    if (now - lastSecuritySentAt < prefs.cooldownMs) return
    if (!prefs.enabled || !prefs.security || !ready()) return
    lastSecuritySentAt = now
    const labels = { hotlink: '防盗链拦截', rate: '频率限制', busy: '并发限制', quota: '每日流量配额', blocked: 'IP 黑名单' }
    const detail = Object.entries(counts)
      .filter(([, n]) => n > 0)
      .map(([k, n]) => `${labels[k] || k} ${n} 次`)
      .join('，')
    const title = '安全防护告警'
    const intro = `最近 ${Math.round(prefs.windowMs / 1000)} 秒内累计触发 ${total} 次安全拦截，达到告警阈值（${prefs.threshold} 次）。`
    const rows = [
      ['告警时间', fmtTime(now)],
      ['统计窗口', Math.round(prefs.windowMs / 1000) + ' 秒'],
      ['拦截总数', total + ' 次'],
      ['原因分布', detail || '—'],
      ['冷却策略', `同类告警 ${Math.round(prefs.cooldownMs / 60e3)} 分钟内只发送一次`],
    ]
    const note = '这是聚合告警，不包含访客 IP、URL 或 UA。可登录后台查看安全拦截统计并调整限流阈值 / IP 名单。'
    const content = renderEmail({ title, intro, rows, note, footer: 'GH-Proxy 安全通知 · 由 Mailgun 发送' })
    sendMessage({ subject: '安全提醒｜GH-Proxy 触发安全拦截告警', ...content, tags: ['gh-proxy', 'security'] }).catch(() => {})
  }

  function recordSecurityBlock(reason) {
    if (!prefs.enabled || !prefs.security || !ready()) return
    const key = String(reason || 'rate')
    securityCounts[key] = (securityCounts[key] || 0) + 1
    if (!securityTimer) {
      securityTimer = setTimeout(() => {
        securityTimer = 0
        flushSecurityAlerts()
      }, prefs.windowMs)
      if (typeof securityTimer.unref === 'function') securityTimer.unref()
    }
  }

  function notifyNodeStatus({ nodeName, url, up, latencyMs, error, at = Date.now(), consecutiveFail = 0 } = {}) {
    const title = up ? '节点已恢复' : '节点异常告警'
    const intro = up
      ? `巡检节点「${nodeName || 'unknown'}」已恢复正常响应。`
      : `巡检节点「${nodeName || 'unknown'}」连续 ${consecutiveFail} 次探测失败，请尽快检查服务状态。`
    const rows = [
      ['节点名称', nodeName || 'unknown'],
      ['节点地址', url || '—'],
      ['当前状态', up ? '正常（UP）' : '不可用（DOWN）'],
      ['探测延迟', latencyMs != null ? `${latencyMs} ms` : '—'],
      ['时间', fmtTime(at)],
    ]
    if (error) rows.push(['错误摘要', error])
    const note = up
      ? '恢复后无需手动操作；可登录后台「节点监控」查看最近的探测记录。'
      : '请登录后台「节点监控」查看状态，并检查容器、OpenResty 或 Cloudflare Worker 是否正常。'
    const content = renderEmail({ title, intro, rows, note, footer: 'GH-Proxy 监控通知 · 由 Mailgun 发送' })
    fire(`节点${up ? '恢复' : '告警'}｜${nodeName || 'unknown'}${up ? ' 已恢复' : ' 不可用'}`, {
      ...content,
      subject: `节点${up ? '恢复' : '告警'}｜${nodeName || 'unknown'}${up ? ' 已恢复' : ' 不可用'}`,
    }, {
      tags: ['gh-proxy', up ? 'node-up' : 'node-down'],
      gate: prefs.enabled && prefs.monitor,
    })
  }

  function notifyOpsAlert({ alerts = [], at = Date.now() } = {}) {
    const list = Array.isArray(alerts) ? alerts.filter(Boolean).slice(0, 12) : []
    if (!list.length) return
    const titles = list.map((a) => a.title || a.id || '异常').join('、')
    const rows = []
    for (const a of list) {
      rows.push([a.level === 'critical' ? '严重告警' : '告警', a.title || a.id || '异常'])
      if (a.detail) rows.push(['详情', a.detail])
    }
    rows.push(['检查时间', fmtTime(at)])
    rows.push(['后台入口', config.baseUrl + '/admin'])
    const title = '资源与证书告警'
    const intro = `运维巡检发现 ${list.length} 项异常，请尽快检查服务器与证书状态。`
    const note = '同一类告警在冷却时间内只发送一次；登录后台「运维告警」可查看当前指标与阈值。'
    const content = renderEmail({ title, intro, rows, note, footer: 'GH-Proxy 运维告警 · 由 Mailgun 发送' })
    const subject = `运维告警｜${titles}`
    fire(subject, { ...content, subject }, { tags: ['gh-proxy', 'ops-alert'], gate: prefs.enabled && prefs.ops })
  }

  function notifyTotpChanged({ username, enabled } = {}) {
    const title = enabled ? '两步验证已开启' : '两步验证已关闭'
    const intro = `管理员账号「${username || 'unknown'}」的 TOTP 两步验证刚刚${enabled ? '开启' : '关闭'}。`
    const rows = [
      ['管理员账号', username || 'unknown'],
      ['操作时间', fmtTime()],
      ['当前状态', enabled ? '已开启' : '已关闭'],
      ['登录入口', config.baseUrl + '/admin'],
    ]
    const note = '如果这不是你本人的操作，请立即修改后台密码并检查操作日志。'
    const content = renderEmail({ title, intro, rows, note, footer: 'GH-Proxy 安全通知 · 由 Mailgun 发送' })
    fire(`安全提醒｜两步验证已${enabled ? '开启' : '关闭'}`, { ...content, subject: `安全提醒｜两步验证已${enabled ? '开启' : '关闭'}` }, {
      tags: ['gh-proxy', 'admin-totp'],
      gate: prefs.enabled && prefs.security,
    })
  }

  async function sendPasswordResetCode({ username, code, minutes = 10 } = {}) {
    const recipients = prefs.to
    if (!configured()) throw new Error('Mailgun 未配置（缺少 MAILGUN_KEY / MAILGUN_DOMAIN / MAIL_FROM）')
    if (!recipients.length) throw new Error('后台未配置有效的通知收件邮箱')
    const title = '重置管理后台密码'
    const intro = `管理员账号「${username || 'unknown'}」请求重置 GH-Proxy 管理后台登录密码。请在后台“忘记密码”页面输入以下验证码完成重置。`
    const rows = [
      ['验证码', String(code || '')],
      ['有效期', `${minutes} 分钟`],
      ['发送时间', fmtTime()],
      ['登录入口', config.baseUrl + '/admin'],
    ]
    const note = '验证码仅可提交一次，请勿转发给任何人。如果这不是你本人的操作，请忽略本邮件，你的密码不会被修改。'
    const content = renderEmail({ title, intro, rows, note, footer: 'GH-Proxy 账号安全 · 由 Mailgun 发送' })
    return sendMessage({
      subject: '安全验证｜重置 GH-Proxy 管理后台密码',
      ...content,
      to: recipients,
      tags: ['gh-proxy', 'admin-password-reset'],
    })
  }

  async function sendTest({ to } = {}) {
    const recipients = to !== undefined ? parseRecipients(to) : prefs.to
    if (!recipients.length) throw new Error('请填写至少一个有效的收件邮箱')
    const title = 'Mailgun 邮件通知测试'
    const intro = `这是一封来自 GH-Proxy 后端的测试邮件，用于验证 Mailgun 发信配置。`
    const rows = [
      ['发送域名', config.domain],
      ['发件人', config.from],
      ['收件人', recipients.join(', ')],
      ['发送时间', fmtTime()],
      ['站点地址', config.baseUrl],
    ]
    const note = '收到这封邮件说明 Mailgun API、发信域名和收件地址均正常工作。'
    const content = renderEmail({ title, intro, rows, note, footer: 'GH-Proxy 邮件通知测试 · 由 Mailgun 发送' })
    return sendMessage({ subject: '测试邮件｜GH-Proxy 邮件通知', ...content, to: recipients, tags: ['gh-proxy', 'mail-test'] })
  }

  return {
    configured,
    ready,
    status,
    envSettings,
    updatePrefs,
    sendMessage,
    sendPasswordResetCode,
    sendTest,
    notifyLogin,
    notifyLoginLocked,
    notifyPasswordChanged,
    notifyNodeStatus,
    notifyOpsAlert,
    notifyTotpChanged,
    recordSecurityBlock,
  }
}

export { parseRecipients, isValidEmail, maskIp }