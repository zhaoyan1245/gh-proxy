<script setup>
import { ref, computed, onMounted } from 'vue'
import MarkdownIt from 'markdown-it'
import { useI18n } from '../i18n'
import { useProxyNode } from '../composables/useProxyNode'
import { useSpeedTest } from '../composables/useSpeedTest'
import AppIcon from './AppIcon.vue'
import { SITE_URL } from '../config'
import { toGoUrl } from '../utils/go'

const { lang } = useI18n()
const { NODES, nodeId, nodeUrl, setNode } = useProxyNode()
const { results } = useSpeedTest()

const PREVIEW_COUNT = 5

const zh = {
  placeholder: '粘贴 GitHub 仓库链接，如 github.com/owner/repo',
  parse: '解析仓库',
  paste: '粘贴',
  tabs: { releases: 'Releases 版本', branches: '分支源码', readme: 'README 文档' },
  latest: '最新版本',
  prerelease: '预发布',
  noRelease: '暂未发布 Release',
  noAssets: '该版本没有安装包文件',
  assets: '个安装包文件',
  assetsHint: '默认优先展示前 5 个高下载量安装包',
  expandAll: '展开全部',
  collapse: '收起',
  showRest: (n, total) => `展开其余 ${n} 个安装包（共 ${total} 个）`,
  download: '下载',
  copy: '复制',
  copied: '已复制',
  downloads: '次下载',
  rec: '推荐',
  copyLink: '复制当前节点链接',
  via: (name) => `通过 ${name} 下载`,
  sourceZip: 'Source code (zip)',
  sourceTar: 'Source code (tar.gz)',
  readmeEmpty: '该仓库没有 README',
  invalid: '无法识别仓库地址，请使用 owner/repo 或 GitHub 链接',
  notFound: '仓库不存在，或为私有仓库',
  rateLimited: 'GitHub 接口限流，请稍后重试',
  loadFail: '解析失败，请稍后重试',
  updateLog: '更新日志',
  showRelease: '展开资源',
  defaultBranch: '默认分支',
  sub: '检测到 GitHub 仓库，支持 Release 资产下载、分支源码打包及 README 文档与图片加速解析',
  title: '仓库 Releases / 分支源码 / README 解析',
}

const en = {
  placeholder: 'Paste a GitHub repo URL, e.g. github.com/owner/repo',
  parse: 'Parse repo',
  paste: 'Paste',
  tabs: { releases: 'Releases', branches: 'Branches', readme: 'README' },
  latest: 'Latest',
  prerelease: 'Pre-release',
  noRelease: 'No releases yet',
  noAssets: 'This release has no asset files',
  assets: 'assets',
  assetsHint: 'Top 5 most-downloaded assets shown first',
  expandAll: 'Expand all',
  collapse: 'Collapse',
  showRest: (n, total) => `Show ${n} more assets (${total} in total)`,
  download: 'Download',
  copy: 'Copy',
  copied: 'Copied',
  downloads: 'downloads',
  rec: 'Recommended',
  copyLink: 'Copy link via current node',
  via: (name) => `Download via ${name}`,
  sourceZip: 'Source code (zip)',
  sourceTar: 'Source code (tar.gz)',
  readmeEmpty: 'This repo has no README',
  invalid: 'Cannot parse the repo URL; use owner/repo or a GitHub link',
  notFound: 'Repo not found, or it is private',
  rateLimited: 'GitHub API rate limited, please try later',
  loadFail: 'Failed to load, please try later',
  updateLog: 'Release notes',
  showRelease: 'Show assets',
  defaultBranch: 'Default branch',
  sub: 'Detects a GitHub repo and parses release assets, branch archives, and README with proxied images',
  title: 'Releases / Branch archives / README parser',
}

const ja = {
  placeholder: 'GitHub リポジトリ URL を貼り付け（例：github.com/owner/repo）',
  parse: 'リポジトリを解析',
  paste: '貼り付け',
  tabs: { releases: 'Releases', branches: 'ブランチソース', readme: 'README' },
  latest: '最新バージョン',
  prerelease: 'プレリリース',
  noRelease: 'Release はまだありません',
  noAssets: 'このバージョンにアセットファイルはありません',
  assets: '個のアセット',
  assetsHint: 'ダウンロード数上位5件を優先表示します',
  expandAll: 'すべて展開',
  collapse: '折りたたむ',
  showRest: (n, total) => `残り ${n} 個のアセットを表示（全 ${total} 個）`,
  download: 'ダウンロード',
  copy: 'コピー',
  copied: 'コピーしました',
  downloads: '回ダウンロード',
  rec: 'おすすめ',
  copyLink: '現在のノードリンクをコピー',
  via: (name) => `${name} 経由でダウンロード`,
  sourceZip: 'Source code (zip)',
  sourceTar: 'Source code (tar.gz)',
  readmeEmpty: 'このリポジトリには README がありません',
  invalid: 'リポジトリ URL を認識できません。owner/repo または GitHub リンクを入力してください',
  notFound: 'リポジトリが存在しないか、プライベートです',
  rateLimited: 'GitHub API のレート制限に達しました。後でもう一度お試しください',
  loadFail: '解析に失敗しました。後でもう一度お試しください',
  updateLog: '更新履歴',
  showRelease: 'アセットを表示',
  defaultBranch: '既定ブランチ',
  sub: 'GitHub リポジトリを検出し、Release アセットのダウンロード、ブランチソースのアーカイブ、README と画像の高速化解析に対応します',
  title: 'リポジトリ Releases / ブランチソース / README 解析',
}

const ar = {
  placeholder: 'الصق رابط مستودع GitHub، مثل github.com/owner/repo',
  parse: 'تحليل المستودع',
  paste: 'لصق',
  tabs: { releases: 'إصدارات Release', branches: 'أرشيف الفروع', readme: 'README' },
  latest: 'أحدث إصدار',
  prerelease: 'إصدار تجريبي',
  noRelease: 'لم يُنشر أي Release بعد',
  noAssets: 'لا توجد ملفات في هذا الإصدار',
  assets: 'ملف',
  assetsHint: 'تُعرض ملفات التنزيل الخمسة الأعلى أولاً',
  expandAll: 'عرض الكل',
  collapse: 'طي',
  showRest: (n, total) => `عرض ${n} ملفاً آخر (الإجمالي ${total})`,
  download: 'تنزيل',
  copy: 'نسخ',
  copied: 'تم النسخ',
  downloads: 'تنزيل',
  rec: 'موصى به',
  copyLink: 'نسخ رابط العقدة الحالية',
  via: (name) => `التنزيل عبر ${name}`,
  sourceZip: 'Source code (zip)',
  sourceTar: 'Source code (tar.gz)',
  readmeEmpty: 'لا يوجد README لهذا المستودع',
  invalid: 'تعذر التعرف على رابط المستودع؛ استخدم owner/repo أو رابط GitHub',
  notFound: 'المستودع غير موجود أو خاص',
  rateLimited: 'تم تقييد GitHub API، يرجى المحاولة لاحقاً',
  loadFail: 'فشل التحليل، يرجى المحاولة لاحقاً',
  updateLog: 'سجل التحديثات',
  showRelease: 'عرض الملفات',
  defaultBranch: 'الفرع الافتراضي',
  sub: 'يكتشف مستودع GitHub ويدعم تنزيل ملفات Release وأرشيف الفروع وREADME مع تسريع الصور',
  title: 'تحليل Releases / أرشيف الفروع / README للمستودع',
}

const th = {
  placeholder: 'วาง URL รีโป GitHub เช่น github.com/owner/repo',
  parse: 'วิเคราะห์รีโป',
  paste: 'วาง',
  tabs: { releases: 'Releases', branches: 'ไฟล์ซอร์สสาขา', readme: 'README' },
  latest: 'เวอร์ชันล่าสุด',
  prerelease: 'ก่อนเผยแพร่',
  noRelease: 'ยังไม่มี Release',
  noAssets: 'เวอร์ชันนี้ไม่มีไฟล์',
  assets: 'ไฟล์',
  assetsHint: 'แสดง 5 ไฟล์ที่มียอดดาวน์โหลดสูงสุดก่อน',
  expandAll: 'ขยายทั้งหมด',
  collapse: 'ย่อ',
  showRest: (n, total) => `แสดงอีก ${n} ไฟล์ (ทั้งหมด ${total})`,
  download: 'ดาวน์โหลด',
  copy: 'คัดลอก',
  copied: 'คัดลอกแล้ว',
  downloads: 'ครั้ง',
  rec: 'แนะนำ',
  copyLink: 'คัดลอกลิงก์โหนดปัจจุบัน',
  via: (name) => `ดาวน์โหลดผ่าน ${name}`,
  sourceZip: 'Source code (zip)',
  sourceTar: 'Source code (tar.gz)',
  readmeEmpty: 'รีโปนี้ไม่มี README',
  invalid: 'ไม่รู้จัก URL รีโป โปรดใช้ owner/repo หรือลิงก์ GitHub',
  notFound: 'ไม่พบรีโป หรือเป็นรีโปส่วนตัว',
  rateLimited: 'GitHub API ถูกจำกัดอัตรา โปรดลองภายหลัง',
  loadFail: 'วิเคราะห์ไม่สำเร็จ โปรดลองภายหลัง',
  updateLog: 'บันทึกการอัปเดต',
  showRelease: 'แสดงไฟล์',
  defaultBranch: 'สาขาเริ่มต้น',
  sub: 'ตรวจพบรีโป GitHub รองรับดาวน์โหลดไฟล์ Release, ไฟล์ซอร์สสาขา และ README พร้อมเร่งรูปภาพ',
  title: 'วิเคราะห์ Releases / ไฟล์ซอร์สสาขา / README ของรีโป',
}
const es = {
  placeholder: 'Pega una URL de repositorio GitHub, p. ej. github.com/owner/repo',
  parse: 'Analizar repo',
  paste: 'Pegar',
  tabs: { releases: 'Releases', branches: 'Código de ramas', readme: 'README' },
  latest: 'Última versión',
  prerelease: 'Pre-release',
  noRelease: 'Aún no hay releases',
  noAssets: 'Esta versión no tiene archivos',
  assets: 'archivos',
  assetsHint: 'Se muestran primero los 5 archivos más descargados',
  expandAll: 'Expandir todo',
  collapse: 'Contraer',
  showRest: (n, total) => `Mostrar ${n} archivos más (${total} en total)`,
  download: 'Descargar',
  copy: 'Copiar',
  copied: 'Copiado',
  downloads: 'descargas',
  rec: 'Recomendado',
  copyLink: 'Copiar enlace del nodo actual',
  via: (name) => `Descargar mediante ${name}`,
  sourceZip: 'Source code (zip)',
  sourceTar: 'Source code (tar.gz)',
  readmeEmpty: 'Este repo no tiene README',
  invalid: 'No se reconoce la URL del repo; usa owner/repo o un enlace de GitHub',
  notFound: 'Repo no encontrado o privado',
  rateLimited: 'GitHub API limitó las solicitudes, inténtalo más tarde',
  loadFail: 'Error al analizar, inténtalo más tarde',
  updateLog: 'Notas de versión',
  showRelease: 'Mostrar archivos',
  defaultBranch: 'Rama predeterminada',
  sub: 'Detecta un repo de GitHub y admite descarga de archivos Release, archivos de rama y README con imágenes aceleradas',
  title: 'Análisis de Releases / archivos de rama / README',
}
const fr = {
  placeholder: 'Collez une URL de dépôt GitHub, ex. github.com/owner/repo',
  parse: 'Analyser le dépôt',
  paste: 'Coller',
  tabs: { releases: 'Releases', branches: 'Sources de branches', readme: 'README' },
  latest: 'Dernière version',
  prerelease: 'Pré-version',
  noRelease: 'Aucune release pour l’instant',
  noAssets: 'Cette version ne contient aucun fichier',
  assets: 'fichiers',
  assetsHint: 'Les 5 fichiers les plus téléchargés sont affichés en premier',
  expandAll: 'Tout développer',
  collapse: 'Réduire',
  showRest: (n, total) => `Afficher ${n} fichiers de plus (${total} au total)`,
  download: 'Télécharger',
  copy: 'Copier',
  copied: 'Copié',
  downloads: 'téléchargements',
  rec: 'Recommandé',
  copyLink: 'Copier le lien du nœud actuel',
  via: (name) => `Télécharger via ${name}`,
  sourceZip: 'Source code (zip)',
  sourceTar: 'Source code (tar.gz)',
  readmeEmpty: 'Ce dépôt n’a pas de README',
  invalid: 'URL de dépôt non reconnue ; utilisez owner/repo ou un lien GitHub',
  notFound: 'Dépôt introuvable ou privé',
  rateLimited: 'API GitHub limitée, réessayez plus tard',
  loadFail: 'Échec de l’analyse, réessayez plus tard',
  updateLog: 'Notes de version',
  showRelease: 'Afficher les fichiers',
  defaultBranch: 'Branche par défaut',
  sub: 'Détecte un dépôt GitHub et prend en charge les fichiers Release, les archives de branche et le README avec images accélérées',
  title: 'Analyse Releases / sources de branches / README',
}
const de = {
  placeholder: 'GitHub-Repo-URL einfügen, z. B. github.com/owner/repo',
  parse: 'Repo analysieren',
  paste: 'Einfügen',
  tabs: { releases: 'Releases', branches: 'Branch-Quellen', readme: 'README' },
  latest: 'Neueste Version',
  prerelease: 'Vorabversion',
  noRelease: 'Noch keine Releases',
  noAssets: 'Diese Version enthält keine Dateien',
  assets: 'Dateien',
  assetsHint: 'Die 5 meistgeladenen Dateien werden zuerst angezeigt',
  expandAll: 'Alle ausklappen',
  collapse: 'Einklappen',
  showRest: (n, total) => `${n} weitere Dateien anzeigen (insgesamt ${total})`,
  download: 'Herunterladen',
  copy: 'Kopieren',
  copied: 'Kopiert',
  downloads: 'Downloads',
  rec: 'Empfohlen',
  copyLink: 'Link des aktuellen Knotens kopieren',
  via: (name) => `Über ${name} herunterladen`,
  sourceZip: 'Source code (zip)',
  sourceTar: 'Source code (tar.gz)',
  readmeEmpty: 'Dieses Repo hat kein README',
  invalid: 'Repo-URL nicht erkannt; verwenden Sie owner/repo oder einen GitHub-Link',
  notFound: 'Repo nicht gefunden oder privat',
  rateLimited: 'GitHub-API ratenbegrenzt, bitte später erneut versuchen',
  loadFail: 'Analyse fehlgeschlagen, bitte später erneut versuchen',
  updateLog: 'Versionshinweise',
  showRelease: 'Dateien anzeigen',
  defaultBranch: 'Standard-Branch',
  sub: 'Erkennt ein GitHub-Repo und unterstützt Release-Dateien, Branch-Quellarchive sowie README mit beschleunigten Bildern',
  title: 'Repo-Analyse: Releases / Branch-Quellen / README',
}

const t = computed(() => ({ zh, en, ja, ar, th, es, fr, de })[lang.value] || zh)

const src = ref('')
const loading = ref(false)
const error = ref('')
const repo = ref('')
const meta = ref(null)
const releases = ref([])
const branches = ref([])
const readmeRaw = ref('')
const readmeBranch = ref('')
const active = ref('releases')
const expanded = ref({})
const releasesOpen = ref({})
const assetsOpen = ref({})
const toast = ref('')

const md = new MarkdownIt({ html: true, linkify: true, breaks: false })

const DENY_TAGS = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'link',
  'meta',
  'form',
  'input',
  'button',
  'noscript',
  'svg',
  'math',
  'audio',
  'video',
])

function sanitizeDoc(doc) {
  doc.querySelectorAll('*').forEach((el) => {
    if (DENY_TAGS.has(el.tagName.toLowerCase())) {
      el.remove()
      return
    }
    for (const attr of [...el.attributes]) {
      const n = attr.name.toLowerCase()
      const v = attr.value || ''
      if (
        n.startsWith('on') ||
        (n === 'href' && /^\s*javascript:/i.test(v)) ||
        (n === 'src' && /^\s*(javascript:|data:)/i.test(v))
      ) {
        el.removeAttribute(attr.name)
      }
    }
  })
}

const IMG_HOSTS = [
  'raw.githubusercontent.com',
  'user-images.githubusercontent.com',
  'media.githubusercontent.com',
  'avatars.githubusercontent.com',
  'github.githubassets.com',
]

const proxy = (url) => nodeUrl.value + '/' + String(url).replace(/^https?:\/\//i, 'https://')
const proxyWith = (node, url) => node.url + '/' + String(url).replace(/^https?:\/\//i, 'https://')

function parseRepo(input) {
  const s = String(input || '')
    .trim()
    .replace(/\.git$/, '')
  const m = s.match(/github\.com[\/:]([^/\s#?]+)\/([^/\s#?]+)/) || s.match(/^([\w.-]+)\/([\w.-]+)$/)
  if (!m) return null
  const owner = m[1],
    name = m[2]
  if (!/^[\w.-]+$/.test(owner) || !/^[\w.-]+$/.test(name)) return null
  return `${owner}/${name}`
}

function rewriteUrl(href, base, isImg) {
  if (!href || /^(data:|mailto:|#|javascript:)/i.test(href)) return href
  let u
  try {
    u = new URL(href, base)
  } catch {
    return href
  }
  if (isImg && IMG_HOSTS.includes(u.hostname)) return proxy(u.href)
  if (isImg) {
    const m = u.pathname.match(/^\/([\w.-]+)\/([\w.-]+)\/blob\/([^/]+)\/(.+)$/)
    if (m) return proxy(`https://raw.githubusercontent.com/${m[1]}/${m[2]}/${m[3]}/${m[4]}`)
  }
  if (u.protocol === 'http:' || u.protocol === 'https:') return toGoUrl(u.href)
  return href
}

function renderReadme(text, slug, branch) {
  if (!text) return ''
  const rawBase = `https://raw.githubusercontent.com/${slug}/${branch}/`
  const html = md.render(text)
  const doc = new DOMParser().parseFromString(html, 'text/html')
  sanitizeDoc(doc)
  doc.querySelectorAll('img').forEach((img) => {
    const s = img.getAttribute('src')
    if (s) img.setAttribute('src', rewriteUrl(s, rawBase, true))
  })
  doc.querySelectorAll('a').forEach((a) => {
    const h = a.getAttribute('href')
    if (!h) return
    const next = rewriteUrl(h, rawBase, false)
    a.setAttribute('href', next)
    if (next.startsWith(SITE_URL + '/go/')) {
      a.setAttribute('target', '_blank')
      a.setAttribute('rel', 'noopener noreferrer nofollow')
    }
  })
  return doc.body.innerHTML
}

// README 依赖 nodeUrl，切换节点后图片会重新按新节点生成
const readmeHtml = computed(() =>
  readmeRaw.value ? renderReadme(readmeRaw.value, repo.value, readmeBranch.value) : '',
)

function formatSize(bytes) {
  if (!bytes) return '0 B'
  if (bytes < 1024) return bytes + ' B'
  const units = ['KB', 'MB', 'GB']
  let v = bytes / 1024,
    i = 0
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024
    i++
  }
  return v.toFixed(v >= 100 ? 0 : 1) + ' ' + units[i]
}

function formatCount(n) {
  if (!n) return '0'
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'
  if (n >= 1e4) return (n / 1e3).toFixed(1) + 'K'
  return String(n)
}

function formatDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d)) return ''
  return d.toLocaleDateString(
    { zh: 'zh-CN', en: 'en-US', ja: 'ja-JP', ar: 'ar-SA', th: 'th-TH', es: 'es-ES', fr: 'fr-FR', de: 'de-DE' }[
      lang.value
    ] || 'zh-CN',
    { year: 'numeric', month: 'numeric', day: 'numeric' },
  )
}

const githubUrl = computed(() => `https://github.com/${repo.value}`)

// ---------- 节点相关 ----------
function nodeLabel(node) {
  return node.label[lang.value] || node.label.en
}

function speedLabel(node) {
  const r = results.value[node.id]
  if (!r || r.state !== 'done' || r.mbps == null) return ''
  return `${r.mbps} Mbps`
}

// 推荐节点：有测速结果时取实测带宽最高的节点，否则默认推荐主站 VPS
const recommendedId = computed(() => {
  let best = ''
  let bestMbps = -1
  for (const n of NODES) {
    const r = results.value[n.id]
    if (r && r.state === 'done' && r.mbps != null && r.mbps > bestMbps) {
      bestMbps = r.mbps
      best = n.id
    }
  }
  return best || (NODES[0] && NODES[0].id) || nodeId.value
})

const assetUrlFor = (a, node) => proxyWith(node, a.url)
const archiveUrlFor = (branch, ext, node) =>
  proxyWith(node, `https://github.com/${repo.value}/archive/refs/heads/${branch}.${ext}`)

// 当前节点链接（用于复制按钮）
function assetUrl(a) {
  return assetUrlFor(a, NODES.find((n) => n.id === nodeId.value) || NODES[0])
}

// ---------- 数据加载 ----------
async function fetchJson(u) {
  const r = await fetch(u)
  const j = await r.json().catch(() => ({ error: 'bad_json' }))
  if (!r.ok) throw Object.assign(new Error(j.error || 'http_' + r.status), { status: r.status })
  return j
}

async function load() {
  const slug = parseRepo(src.value)
  if (!slug) {
    error.value = t.value.invalid
    return
  }
  loading.value = true
  error.value = ''
  repo.value = slug
  active.value = 'releases'
  expanded.value = {}
  releasesOpen.value = {}
  assetsOpen.value = {}
  try {
    const [rel, br, rm] = await Promise.all([
      fetchJson(`/api/releases?repo=${encodeURIComponent(slug)}`),
      fetchJson(`/api/branches?repo=${encodeURIComponent(slug)}`),
      fetchJson(`/api/readme?repo=${encodeURIComponent(slug)}`),
    ])
    meta.value = rel.repo || br.repo || rm.repo || null
    releases.value = rel.releases || []
    releasesOpen.value = releases.value.length ? { [releases.value[0].tag_name]: true } : {}
    branches.value = br.branches || []
    readmeRaw.value = rm.readme || ''
    readmeBranch.value = rm.branch || meta.value?.default_branch || 'HEAD'
  } catch (e) {
    releases.value = []
    branches.value = []
    readmeRaw.value = ''
    meta.value = null
    error.value =
      e.message === 'not_found'
        ? t.value.notFound
        : e.message === 'rate_limited'
          ? t.value.rateLimited
          : t.value.loadFail
  } finally {
    loading.value = false
  }
}

// ---------- 安装包排序与折叠 ----------
function sortedAssets(r) {
  return [...(r.assets || [])].sort(
    (x, y) => (y.download_count || 0) - (x.download_count || 0) || String(x.name).localeCompare(String(y.name)),
  )
}

function visibleAssets(r) {
  const all = sortedAssets(r)
  return assetsOpen.value[r.tag_name] ? all : all.slice(0, PREVIEW_COUNT)
}

function toggleAssets(tag) {
  assetsOpen.value = { ...assetsOpen.value, [tag]: !assetsOpen.value[tag] }
}

function toggleRelease(tag) {
  expanded.value = { ...expanded.value, [tag]: !expanded.value[tag] }
}
function toggleReleaseOpen(tag) {
  releasesOpen.value = { ...releasesOpen.value, [tag]: !releasesOpen.value[tag] }
}

async function copy(text) {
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
  showToast(t.value.copied)
}

function showToast(msg) {
  toast.value = msg
  clearTimeout(showToast._t)
  showToast._t = setTimeout(() => (toast.value = ''), 1600)
}

async function onPaste() {
  try {
    const txt = await navigator.clipboard.readText()
    if (txt) {
      src.value = txt
      load()
    }
  } catch {
    /* 浏览器拒绝读取剪贴板时忽略 */
  }
}

onMounted(() => {
  const q = new URL(location.href).searchParams.get('repo')
  if (q) {
    src.value = q
    load()
  }
})
</script>

<template>
  <div class="rp">
    <div class="rp-card">
      <div class="rp-head">
        <div class="rp-head-text">
          <div class="rp-title">
            <AppIcon name="github" class="ico rp-title-ico ic-github" />
            <span>{{ t.title }}</span>
            <span v-if="meta" class="rp-title-count">{{ releases.length || branches.length }}</span>
          </div>
          <div class="rp-sub">{{ t.sub }}</div>
        </div>
        <div v-if="meta" class="rp-meta">
          {{ meta.full_name }}<span class="rp-dot">@</span>{{ meta.default_branch }}
          <a :href="toGoUrl(githubUrl)" target="_blank" rel="nofollow noopener">↗</a>
        </div>
      </div>

      <div class="rp-row">
        <input
          v-model="src"
          type="text"
          :placeholder="t.placeholder"
          spellcheck="false"
          autocomplete="off"
          @keydown.enter="load"
        />
        <button class="rp-btn primary" @click="load">
          <AppIcon name="search" class="ico rp-btn-ico" />{{ t.parse }}
        </button>
        <button class="rp-btn" @click="onPaste"><AppIcon name="paste" class="ico rp-btn-ico" />{{ t.paste }}</button>
      </div>

      <div v-if="error" class="rp-error">{{ error }}</div>
      <div v-if="loading" class="rp-loading">⋯</div>

      <template v-if="meta">
        <div class="rp-tabs">
          <button v-for="(label, k) in t.tabs" :key="k" :class="['rp-tab', { on: active === k }]" @click="active = k">
            <AppIcon :name="k === 'releases' ? 'cube' : k === 'branches' ? 'branch' : 'book'" class="ico rp-tab-ico" />
            <span>{{ label }}</span>
            <span class="rp-count">{{
              k === 'releases' ? releases.length : k === 'branches' ? branches.length : readmeHtml ? 1 : 0
            }}</span>
          </button>
        </div>

        <div class="rp-body">
          <!-- ============ Releases ============ -->
          <section v-if="active === 'releases'">
            <div v-if="!releases.length" class="rp-empty">{{ t.noRelease }}</div>
            <div v-for="r in releases" :key="r.tag_name" class="rp-release">
              <div class="rp-release-head">
                <div class="rp-release-title">
                  <span class="rp-tag">{{ r.tag_name }}</span>
                  <span class="rp-name">{{ r.name }}</span>
                  <span v-if="r.latest" class="rp-badge latest">{{ t.latest }}</span>
                  <span v-if="r.prerelease" class="rp-badge pre">{{ t.prerelease }}</span>
                </div>
                <div class="rp-release-side">
                  <span class="rp-release-date">{{ formatDate(r.published_at) }}</span>
                  <button
                    v-if="releasesOpen[r.tag_name] && r.body"
                    class="rp-log-btn"
                    :class="{ open: expanded[r.tag_name] }"
                    @click="toggleRelease(r.tag_name)"
                  >
                    {{ expanded[r.tag_name] ? t.collapse : t.updateLog }}
                    <svg
                      viewBox="0 0 24 24"
                      width="13"
                      height="13"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </button>
                  <button
                    class="rp-release-toggle"
                    :aria-expanded="!!releasesOpen[r.tag_name]"
                    @click="toggleReleaseOpen(r.tag_name)"
                  >
                    {{ releasesOpen[r.tag_name] ? t.collapse : t.showRelease + ' (' + r.assets.length + ')' }}
                    <svg
                      viewBox="0 0 24 24"
                      width="13"
                      height="13"
                      :style="{ transform: releasesOpen[r.tag_name] ? 'rotate(180deg)' : 'none' }"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </button>
                </div>
              </div>

              <template v-if="releasesOpen[r.tag_name]">
                <div
                  v-if="r.body && expanded[r.tag_name]"
                  class="rp-md rp-log"
                  v-html="renderReadme(r.body, repo, meta.default_branch)"
                ></div>

                <div class="rp-asset-bar">
                  <div class="rp-asset-count">
                    <strong>{{ r.assets.length }}</strong> {{ t.assets }}
                    <span v-if="r.assets.length > PREVIEW_COUNT" class="rp-asset-hint">{{ t.assetsHint }}</span>
                  </div>
                  <button v-if="r.assets.length > PREVIEW_COUNT" class="rp-more-link" @click="toggleAssets(r.tag_name)">
                    {{ assetsOpen[r.tag_name] ? t.collapse : t.expandAll }} ({{ r.assets.length }})
                    <svg
                      viewBox="0 0 24 24"
                      width="13"
                      height="13"
                      :style="{ transform: assetsOpen[r.tag_name] ? 'rotate(180deg)' : 'none' }"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </button>
                </div>

                <div v-if="!r.assets.length" class="rp-empty sm">{{ t.noAssets }}</div>

                <div v-for="a in visibleAssets(r)" :key="a.name" class="rp-asset">
                  <div class="rp-asset-top">
                    <div class="rp-asset-main">
                      <span class="rp-file" aria-hidden="true">
                        <svg
                          viewBox="0 0 24 24"
                          width="17"
                          height="17"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="1.8"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        >
                          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z" />
                          <path d="M14 3v5h5" />
                        </svg>
                      </span>
                      <span class="rp-asset-name">{{ a.name }}</span>
                    </div>
                    <div class="rp-asset-meta">
                      <span class="rp-size">{{ formatSize(a.size) }}</span>
                      <span class="rp-dl">{{ formatCount(a.download_count) }} {{ t.downloads }}</span>
                    </div>
                  </div>

                  <div class="rp-asset-nodes">
                    <a
                      v-for="n in NODES"
                      :key="n.id"
                      class="rp-node"
                      :class="{ rec: n.id === recommendedId, current: n.id === nodeId }"
                      :href="assetUrlFor(a, n)"
                      :title="t.via(nodeLabel(n))"
                      @click="setNode(n.id)"
                    >
                      <AppIcon
                        :name="n.id === 'edge' ? 'cloudflare' : 'server'"
                        class="ico rp-node-ico"
                        :class="n.id === 'edge' ? 'ic-cloudflare' : 'ic-server'"
                      />
                      <span class="rp-node-name">{{ nodeLabel(n) }}</span>
                      <span v-if="speedLabel(n)" class="rp-node-speed">{{ speedLabel(n) }}</span>
                      <span v-if="n.id === recommendedId" class="rp-rec">{{ t.rec }}</span>
                    </a>
                    <button
                      type="button"
                      class="rp-copy-btn"
                      :title="t.copyLink"
                      :aria-label="t.copyLink"
                      @click="copy(assetUrl(a))"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        width="15"
                        height="15"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                      >
                        <rect x="9" y="9" width="11" height="11" rx="2" />
                        <path d="M5 15V6a2 2 0 0 1 2-2h9" />
                      </svg>
                    </button>
                  </div>
                </div>

                <div v-if="sortedAssets(r).length > PREVIEW_COUNT" class="rp-asset-more">
                  <button class="rp-more-btn" @click="toggleAssets(r.tag_name)">
                    {{
                      assetsOpen[r.tag_name]
                        ? t.collapse
                        : t.showRest(sortedAssets(r).length - PREVIEW_COUNT, sortedAssets(r).length)
                    }}
                    <svg
                      viewBox="0 0 24 24"
                      width="14"
                      height="14"
                      :style="{ transform: assetsOpen[r.tag_name] ? 'rotate(180deg)' : 'none' }"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </button>
                </div>
              </template>
            </div>
          </section>

          <!-- ============ Branches ============ -->
          <section v-else-if="active === 'branches'">
            <div v-if="!branches.length" class="rp-empty">{{ t.noRelease }}</div>
            <div v-for="b in branches" :key="b.name" class="rp-branch">
              <div class="rp-branch-name">
                <span class="rp-branch-dot"></span>{{ b.name }}
                <span v-if="b.default" class="rp-badge latest">{{ t.defaultBranch }}</span>
              </div>
              <div class="rp-src-list">
                <div
                  v-for="fmt in [
                    ['zip', t.sourceZip],
                    ['tar.gz', t.sourceTar],
                  ]"
                  :key="fmt[0]"
                  class="rp-src-row"
                >
                  <div class="rp-src-name">
                    <svg
                      viewBox="0 0 24 24"
                      width="15"
                      height="15"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.8"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z" />
                      <path d="M14 3v5h5" />
                    </svg>
                    <span>{{ fmt[1] }}</span>
                  </div>
                  <div class="rp-node-list">
                    <a
                      v-for="n in NODES"
                      :key="n.id"
                      class="rp-node sm"
                      :class="{ rec: n.id === recommendedId, current: n.id === nodeId }"
                      :href="archiveUrlFor(b.name, fmt[0], n)"
                      :title="t.via(nodeLabel(n))"
                      @click="setNode(n.id)"
                    >
                      <AppIcon
                        :name="n.id === 'edge' ? 'cloudflare' : 'server'"
                        class="ico rp-node-ico"
                        :class="n.id === 'edge' ? 'ic-cloudflare' : 'ic-server'"
                      />
                      <span class="rp-node-name">{{ nodeLabel(n) }}</span>
                      <span v-if="speedLabel(n)" class="rp-node-speed">{{ speedLabel(n) }}</span>
                      <span v-if="n.id === recommendedId" class="rp-rec">{{ t.rec }}</span>
                    </a>
                    <button
                      type="button"
                      class="rp-copy-btn"
                      :title="t.copyLink"
                      :aria-label="t.copyLink"
                      @click="copy(archiveUrlFor(b.name, fmt[0], NODES.find((n) => n.id === nodeId) || NODES[0]))"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        width="15"
                        height="15"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                      >
                        <rect x="9" y="9" width="11" height="11" rx="2" />
                        <path d="M5 15V6a2 2 0 0 1 2-2h9" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- ============ README ============ -->
          <section v-else>
            <div v-if="readmeHtml" class="rp-md readme" v-html="readmeHtml"></div>
            <div v-else class="rp-empty">{{ t.readmeEmpty }}</div>
          </section>
        </div>
      </template>
    </div>

    <div v-if="toast" class="rp-toast">{{ toast }}</div>
  </div>
</template>

<style scoped>
.rp {
  margin: 24px auto 0;
  max-width: 860px;
  --rp-rec: #ffc46b;
  --rp-rec-bg: rgba(255, 180, 80, 0.12);
  --rp-rec-bd: rgba(255, 180, 80, 0.4);
  --rp-rec-text: #ffcf85;
}
html[data-theme='light'] .rp {
  --rp-rec: #b45309;
  --rp-rec-bg: rgba(245, 158, 11, 0.1);
  --rp-rec-bd: rgba(217, 119, 6, 0.38);
  --rp-rec-text: #b45309;
}
.rp-card {
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 24px;
  padding: 26px 26px 22px;
  box-shadow: var(--card-shadow);
}
.rp-head {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 18px;
}
.rp-title {
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 20px;
  font-weight: 700;
  color: var(--text-1);
  letter-spacing: 0.01em;
}
.rp-title-ico {
  font-size: 21px;
  flex: none;
}
.rp-title-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 22px;
  padding: 0 6px;
  font-size: 13px;
  font-weight: 700;
  color: var(--brand-1);
  background: var(--icon-bg);
  border: 1px solid var(--icon-border);
  border-radius: 999px;
}
.rp-sub {
  font-size: 14px;
  color: var(--text-2);
  margin-top: 6px;
}
.rp-meta {
  font-size: 13px;
  color: var(--brand-1);
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 6px 12px;
  border-radius: 999px;
  background: var(--chip-bg);
  border: 1px solid var(--border);
  max-width: 100%;
  overflow-wrap: anywhere;
}
.rp-meta .rp-dot {
  margin: 0 5px;
  opacity: 0.6;
}
.rp-meta a {
  color: var(--brand-1);
  text-decoration: none;
  margin-left: 4px;
}

.rp-row {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
.rp-row input {
  flex: 1;
  min-width: 240px;
  background: var(--input-bg);
  border: 1px solid var(--input-border);
  border-radius: 12px;
  color: var(--text-1);
  padding: 13px 15px;
  font-size: 14px;
  outline: none;
  font-family: inherit;
  transition:
    border-color 0.18s,
    background 0.18s,
    box-shadow 0.18s;
}
.rp-row input:focus {
  border-color: var(--brand-2);
  background: var(--code-bg);
  box-shadow: 0 0 0 3px var(--active-bg);
}
.rp-btn {
  font: inherit;
  font-size: 14px;
  padding: 11px 16px;
  border-radius: 999px;
  cursor: pointer;
  border: 1px solid var(--input-border);
  background: var(--chip-bg);
  color: var(--text-1);
  white-space: nowrap;
  transition: 0.18s;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.rp-btn-ico {
  font-size: 14px;
}
.rp-tab-ico {
  font-size: 14px;
  opacity: 0.82;
}
.rp-btn:hover {
  background: var(--hover-bg);
}
.rp-btn.primary {
  border: none;
  color: #fff;
  background: linear-gradient(140deg, #8ec8ff, #5aa6e8);
  box-shadow: 0 6px 18px rgba(90, 166, 232, 0.35);
}
.rp-btn.primary:hover {
  filter: brightness(1.08);
}

.rp-error {
  margin-top: 14px;
  padding: 12px 14px;
  border-radius: 12px;
  background: rgba(255, 91, 91, 0.14);
  border: 1px solid rgba(255, 91, 91, 0.3);
  color: #ffb3b3;
  font-size: 14px;
}
.rp-loading {
  margin-top: 16px;
  color: var(--text-2);
  font-size: 14px;
  text-align: center;
}

.rp-tabs {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin: 22px 0 16px;
}
.rp-tab {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font: inherit;
  font-size: 14px;
  padding: 9px 15px;
  border-radius: 14px;
  cursor: pointer;
  border: 1px solid transparent;
  background: var(--chip-bg);
  color: var(--text-2);
  transition: 0.18s;
}
.rp-tab-icon {
  display: inline-flex;
  color: currentColor;
  opacity: 0.85;
}
.rp-tab.on {
  color: var(--text-1);
  background: var(--active-bg);
  border-color: var(--brand-3);
  font-weight: 700;
}
.rp-count {
  display: inline-block;
  font-size: 13px;
  opacity: 0.7;
}

.rp-release {
  border: 1px solid var(--card-border);
  border-radius: 18px;
  padding: 18px;
  background: var(--asset-bg);
  margin-bottom: 14px;
}
.rp-release-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px 12px;
  flex-wrap: wrap;
}
.rp-release-title {
  display: flex;
  align-items: center;
  gap: 9px;
  flex-wrap: wrap;
  min-width: 0;
}
.rp-tag {
  font-size: 13px;
  font-weight: 700;
  color: var(--brand-1);
  background: var(--icon-bg);
  border: 1px solid var(--icon-border);
  padding: 3px 9px;
  border-radius: 8px;
  font-variant-numeric: tabular-nums;
}
.rp-name {
  font-size: 16px;
  font-weight: 700;
  color: var(--text-1);
}
.rp-release-side {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.rp-release-date {
  color: var(--text-3);
  font-size: 13px;
  white-space: nowrap;
}
.rp-log-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font: inherit;
  font-size: 13px;
  color: var(--brand-1);
  background: none;
  border: none;
  cursor: pointer;
  padding: 0;
  white-space: nowrap;
}
.rp-release-toggle {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  color: var(--text-1);
  background: var(--chip-bg);
  border: 1px solid var(--border);
  padding: 5px 11px;
  border-radius: 999px;
  cursor: pointer;
  transition: 0.18s;
  white-space: nowrap;
}
.rp-release-toggle:hover {
  background: var(--hover-bg);
  border-color: var(--brand-3);
}
.rp-release-toggle svg {
  transition: transform 0.18s;
}
.rp-log-btn svg {
  transition: transform 0.18s;
}
.rp-log-btn.open svg {
  transform: rotate(180deg);
}
.rp-badge {
  font-size: 12px;
  padding: 2px 9px;
  border-radius: 999px;
  white-space: nowrap;
}
.rp-badge.latest {
  background: rgba(106, 231, 168, 0.16);
  color: #34d399;
  border: 1px solid rgba(106, 231, 168, 0.3);
}
.rp-badge.pre {
  background: rgba(255, 209, 102, 0.14);
  color: #ffd166;
  border: 1px solid rgba(255, 209, 102, 0.3);
}
html[data-theme='light'] .rp-badge.latest {
  color: #0f8a5f;
  background: rgba(16, 185, 129, 0.12);
  border-color: rgba(16, 185, 129, 0.3);
}
html[data-theme='light'] .rp-badge.pre {
  color: #9a6700;
  background: rgba(245, 158, 11, 0.12);
  border-color: rgba(245, 158, 11, 0.32);
}

.rp-log {
  margin-top: 12px;
}
.rp-md {
  font-size: 14px;
  line-height: 1.75;
  color: var(--text-1);
}
.rp-md :deep(img) {
  max-width: 100%;
  border-radius: 10px;
  margin: 8px 0;
}
.rp-md :deep(a) {
  color: var(--brand-1);
}
.rp-md :deep(code) {
  background: var(--code-bg);
  padding: 1px 6px;
  border-radius: 6px;
  font-size: 13px;
}
.rp-md :deep(pre) {
  background: var(--pre-bg);
  padding: 12px;
  border-radius: 12px;
  overflow-x: auto;
}
.rp-md :deep(pre code) {
  background: none;
  padding: 0;
}
.rp-md :deep(blockquote) {
  border-left: 3px solid var(--brand-3);
  margin: 8px 0;
  padding-left: 12px;
  color: var(--text-2);
}

.rp-asset-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  margin: 14px 0 6px;
}
.rp-asset-count {
  font-size: 13px;
  color: var(--text-3);
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex-wrap: wrap;
}
.rp-asset-count strong {
  color: var(--text-2);
  font-weight: 700;
}
.rp-asset-hint {
  font-size: 13px;
  color: var(--text-3);
  background: var(--chip-bg);
  border: 1px solid var(--border);
  padding: 2px 8px;
  border-radius: 999px;
}
.rp-more-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  color: var(--brand-1);
  background: none;
  border: none;
  cursor: pointer;
  padding: 0;
  white-space: nowrap;
}
.rp-more-link svg,
.rp-more-btn svg {
  transition: transform 0.18s;
}

.rp-asset {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 13px 14px;
  border-radius: 14px;
  background: var(--asset-bg);
  border: 1px solid var(--code-border);
  margin-top: 8px;
  transition: border-color 0.18s;
}
.rp-asset:hover {
  border-color: var(--brand-3);
}
.rp-asset-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px 14px;
  flex-wrap: wrap;
}
.rp-asset-main {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  min-width: 0;
  flex: 1 1 240px;
}
.rp-file {
  color: var(--brand-1);
  display: inline-flex;
  margin-top: 2px;
  flex: none;
}
.rp-asset-name {
  font-size: 14px;
  font-weight: 700;
  color: var(--text-1);
  word-break: break-all;
  line-height: 1.5;
}
.rp-asset-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  flex: none;
  padding-top: 2px;
}
.rp-size {
  font-size: 13px;
  color: var(--text-2);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.rp-dl {
  font-size: 13px;
  color: var(--brand-1);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.rp-asset-nodes {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  padding-left: 26px;
}
.rp-node-list {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.rp-node {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 11px;
  border-radius: 10px;
  text-decoration: none;
  border: 1px solid var(--border);
  background: var(--chip-bg);
  color: var(--text-1);
  font-size: 13px;
  line-height: 1.3;
  white-space: nowrap;
  transition:
    border-color 0.18s,
    background 0.18s,
    color 0.18s;
}
.rp-node:hover {
  background: var(--hover-bg);
  border-color: var(--brand-3);
  text-decoration: none;
  color: var(--text-1);
}
.rp-node-ico {
  font-size: 14px;
}
.rp-node.sm .rp-node-ico {
  font-size: 14px;
}
.rp-node:hover .rp-node-ico {
  animation: icon-bounce 0.6s ease;
}
.rp-node.rec .rp-node-ico {
  color: var(--rp-rec);
}
.rp-node.current {
  border-color: var(--brand-3);
}
.rp-node.rec {
  border-color: var(--rp-rec-bd);
  background: var(--rp-rec-bg);
  color: var(--rp-rec-text);
}
.rp-node.rec:hover {
  background: var(--rp-rec-bg);
  border-color: var(--rp-rec);
  color: var(--rp-rec-text);
}
.rp-node-name {
  font-weight: 700;
}
.rp-node-speed {
  font-size: 12px;
  color: #34d399;
  font-weight: 400;
  font-variant-numeric: tabular-nums;
}
.rp-node.rec .rp-node-speed {
  color: inherit;
  opacity: 0.85;
}
.rp-rec {
  font-size: 12px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(255, 180, 80, 0.16);
  border: 1px solid var(--rp-rec-bd);
  color: var(--rp-rec-text);
}
html[data-theme='light'] .rp-rec {
  background: rgba(245, 158, 11, 0.12);
}
.rp-node.sm {
  padding: 5px 10px;
  font-size: 13px;
}
.rp-copy-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 9px;
  cursor: pointer;
  border: 1px solid var(--border);
  background: transparent;
  color: var(--text-3);
  transition: 0.18s;
  flex: none;
  margin-left: auto;
}
.rp-copy-btn:hover {
  color: var(--text-1);
  background: var(--hover-bg);
  border-color: var(--brand-3);
}
.rp-copy-btn:hover svg {
  animation: icon-bounce 0.6s ease;
}

.rp-asset-more {
  display: flex;
  justify-content: center;
  margin-top: 12px;
}
.rp-more-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  color: var(--text-1);
  background: var(--chip-bg);
  border: 1px solid var(--border);
  padding: 8px 16px;
  border-radius: 999px;
  cursor: pointer;
  transition: 0.18s;
}
.rp-more-btn:hover {
  background: var(--hover-bg);
  border-color: var(--brand-3);
}

.rp-branch {
  padding: 14px 16px;
  border-radius: 16px;
  background: var(--asset-bg);
  border: 1px solid var(--code-border);
  margin-top: 10px;
}
.rp-branch-name {
  display: flex;
  align-items: center;
  gap: 9px;
  color: var(--text-1);
  font-size: 14px;
  font-weight: 700;
  flex-wrap: wrap;
}
.rp-branch-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--brand-2);
  flex: none;
}
.rp-src-list {
  margin-top: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.rp-src-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  flex-wrap: wrap;
  padding: 9px 12px;
  border-radius: 12px;
  background: var(--chip-bg);
  border: 1px solid var(--border);
}
.rp-src-name {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 13px;
  color: var(--text-2);
  white-space: nowrap;
}
.rp-src-name svg {
  color: var(--brand-1);
}

.rp-empty {
  padding: 30px 16px;
  text-align: center;
  color: var(--text-3);
  font-size: 14px;
}
.rp-empty.sm {
  padding: 16px;
  font-size: 14px;
}
.rp-toast {
  position: fixed;
  left: 50%;
  bottom: 32px;
  transform: translateX(-50%);
  background: var(--toast-bg);
  border: 1px solid var(--icon-border);
  color: var(--toast-text);
  padding: 10px 18px;
  border-radius: 12px;
  font-size: 14px;
  z-index: 50;
}

@media (max-width: 600px) {
  .rp {
    margin-top: 18px;
  }
  .rp-card {
    padding: 18px 16px;
    border-radius: 18px;
  }
  .rp-title {
    font-size: 17px;
  }
  .rp-tabs {
    flex-wrap: nowrap;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }
  .rp-tab {
    white-space: nowrap;
  }
  .rp-row {
    flex-direction: column;
  }
  .rp-row input {
    min-width: 0;
    width: 100%;
  }
  .rp-row .rp-btn {
    justify-content: center;
  }
  .rp-release {
    padding: 14px;
  }
  .rp-asset {
    padding: 12px;
  }
  .rp-asset-nodes {
    padding-left: 0;
    gap: 7px;
  }
  .rp-node {
    padding: 6px 10px;
    font-size: 13px;
  }
  .rp-node-speed {
    display: none;
  }
  .rp-copy-btn {
    margin-left: auto;
  }
  .rp-src-row {
    align-items: flex-start;
    flex-direction: column;
  }
  .rp-src-row .rp-copy-btn {
    margin-left: auto;
  }
  .rp-src-row .rp-node-list {
    width: 100%;
  }
}
</style>
