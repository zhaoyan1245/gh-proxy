<script setup>
import { ref, computed, onMounted } from 'vue'
import MarkdownIt from 'markdown-it'
import { useI18n } from '../i18n'
import { useProxyNode } from '../composables/useProxyNode'

const { lang } = useI18n()
const { nodeUrl } = useProxyNode()

const zh = {
  placeholder: '粘贴 GitHub 仓库链接，如 github.com/owner/repo',
  parse: '解析仓库',
  paste: '粘贴',
  tabs: { releases: 'Releases 版本', branches: '分支源码', readme: 'README 文档' },
  latest: '最新版本',
  prerelease: '预发布',
  noRelease: '暂未发布 Release',
  assets: '个安装包文件',
  showAll: '展开全部',
  collapse: '收起',
  download: '下载',
  copy: '复制',
  copied: '已复制',
  downloads: '次下载',
  zip: 'Zip',
  tgz: 'Tar.gz',
  readmeEmpty: '该仓库没有 README',
  invalid: '无法识别仓库地址，请使用 owner/repo 或 GitHub 链接',
  notFound: '仓库不存在，或为私有仓库',
  rateLimited: 'GitHub 接口限流，请稍后重试',
  loadFail: '解析失败，请稍后重试',
  updateLog: '更新日志',
  defaultBranch: '默认分支',
  sub: '检测到 GitHub 仓库，支持 Release 资产下载、分支源码打包及 README 文档与图片加速解析',
  title: '仓库 Releases / 分支源码 / README 解析'
}

const en = {
  placeholder: 'Paste a GitHub repo URL, e.g. github.com/owner/repo',
  parse: 'Parse repo',
  paste: 'Paste',
  tabs: { releases: 'Releases', branches: 'Branches', readme: 'README' },
  latest: 'Latest',
  prerelease: 'Pre-release',
  noRelease: 'No releases yet',
  assets: 'assets',
  showAll: 'Expand all',
  collapse: 'Collapse',
  download: 'Download',
  copy: 'Copy',
  copied: 'Copied',
  downloads: 'downloads',
  zip: 'Zip',
  tgz: 'Tar.gz',
  readmeEmpty: 'This repo has no README',
  invalid: 'Cannot parse the repo URL; use owner/repo or a GitHub link',
  notFound: 'Repo not found, or it is private',
  rateLimited: 'GitHub API rate limited, please try later',
  loadFail: 'Failed to load, please try later',
  updateLog: 'Release notes',
  defaultBranch: 'Default branch',
  sub: 'Detects a GitHub repo and parses release assets, branch archives, and README with proxied images',
  title: 'Releases / Branch archives / README parser'
}

const t = computed(() => (lang.value === 'en' ? en : zh))

const src = ref('')
const loading = ref(false)
const error = ref('')
const repo = ref('')
const meta = ref(null)
const releases = ref([])
const branches = ref([])
const readmeHtml = ref('')
const active = ref('releases')
const expanded = ref({})
const toast = ref('')

const md = new MarkdownIt({ html: true, linkify: true, breaks: false })

const DENY_TAGS = new Set([
  'script', 'style', 'iframe', 'object', 'embed', 'link', 'meta', 'form',
  'input', 'button', 'noscript', 'svg', 'math', 'audio', 'video'
])

function sanitizeDoc(doc) {
  doc.querySelectorAll('*').forEach((el) => {
    if (DENY_TAGS.has(el.tagName.toLowerCase())) { el.remove(); return }
    for (const attr of [...el.attributes]) {
      const n = attr.name.toLowerCase()
      const v = attr.value || ''
      if (n.startsWith('on')
        || (n === 'href' && /^\s*javascript:/i.test(v))
        || (n === 'src' && /^\s*(javascript:|data:)/i.test(v))) {
        el.removeAttribute(attr.name)
      }
    }
  })
}

const IMG_HOSTS = [
  'raw.githubusercontent.com', 'user-images.githubusercontent.com',
  'media.githubusercontent.com', 'avatars.githubusercontent.com', 'github.githubassets.com'
]

const proxy = (url) => nodeUrl.value + '/' + String(url).replace(/^https?:\/\//i, 'https://')

function parseRepo(input) {
  const s = String(input || '').trim().replace(/\.git$/, '')
  const m = s.match(/github\.com[\/:]([^/\s#?]+)\/([^/\s#?]+)/) || s.match(/^([\w.-]+)\/([\w.-]+)$/)
  if (!m) return null
  const owner = m[1], name = m[2]
  if (!/^[\w.-]+$/.test(owner) || !/^[\w.-]+$/.test(name)) return null
  return `${owner}/${name}`
}

function rewriteUrl(href, base, isImg) {
  if (!href || /^(data:|mailto:|#|javascript:)/i.test(href)) return href
  let u
  try { u = new URL(href, base) } catch { return href }
  if (isImg && IMG_HOSTS.includes(u.hostname)) return proxy(u.href)
  if (isImg) {
    const m = u.pathname.match(/^\/([\w.-]+)\/([\w.-]+)\/blob\/([^/]+)\/(.+)$/)
    if (m) return proxy(`https://raw.githubusercontent.com/${m[1]}/${m[2]}/${m[3]}/${m[4]}`)
  }
  return href
}

function renderReadme(text, slug, branch) {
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
    if (h) a.setAttribute('href', rewriteUrl(h, rawBase, false))
  })
  return doc.body.innerHTML
}

function formatSize(bytes) {
  if (!bytes) return '0 B'
  if (bytes < 1024) return bytes + ' B'
  const units = ['KB', 'MB', 'GB']
  let v = bytes / 1024, i = 0
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++ }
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
  return d.toLocaleDateString(lang.value === 'en' ? 'en-US' : 'zh-CN', { year: 'numeric', month: 'numeric', day: 'numeric' })
}

const githubUrl = computed(() => `https://github.com/${repo.value}`)

async function fetchJson(u) {
  const r = await fetch(u)
  const j = await r.json().catch(() => ({ error: 'bad_json' }))
  if (!r.ok) throw Object.assign(new Error(j.error || 'http_' + r.status), { status: r.status })
  return j
}

async function load() {
  const slug = parseRepo(src.value)
  if (!slug) { error.value = t.value.invalid; return }
  loading.value = true
  error.value = ''
  repo.value = slug
  active.value = 'releases'
  expanded.value = {}
  try {
    const [rel, br, rm] = await Promise.all([
      fetchJson(`/api/releases?repo=${encodeURIComponent(slug)}`),
      fetchJson(`/api/branches?repo=${encodeURIComponent(slug)}`),
      fetchJson(`/api/readme?repo=${encodeURIComponent(slug)}`)
    ])
    meta.value = rel.repo || br.repo || rm.repo || null
    releases.value = rel.releases || []
    branches.value = br.branches || []
    readmeHtml.value = rm.readme ? renderReadme(rm.readme, slug, rm.branch) : ''
  } catch (e) {
    releases.value = []; branches.value = []; readmeHtml.value = ''; meta.value = null
    error.value = e.message === 'not_found' ? t.value.notFound
      : e.message === 'rate_limited' ? t.value.rateLimited
      : t.value.loadFail
  } finally {
    loading.value = false
  }
}

function archiveUrl(branch, ext) {
  return proxy(`https://github.com/${repo.value}/archive/refs/heads/${branch}.${ext}`)
}

function assetUrl(a) { return proxy(a.url) }

function toggleRelease(tag) { expanded.value[tag] = !expanded.value[tag] }

async function copy(text) {
  try { await navigator.clipboard.writeText(text) }
  catch {
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove()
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
    if (txt) { src.value = txt; load() }
  } catch { /* 浏览器拒绝读取剪贴板时忽略 */ }
}

onMounted(() => {
  const q = new URL(location.href).searchParams.get('repo')
  if (q) { src.value = q; load() }
})
</script>

<template>
  <div class="rp">
    <div class="rp-card">
      <div class="rp-head">
        <div class="rp-head-text">
          <div class="rp-title">{{ t.title }}</div>
          <div class="rp-sub">{{ t.sub }}</div>
        </div>
        <div v-if="meta" class="rp-meta">
          {{ meta.full_name }}<span class="rp-dot">@</span>{{ meta.default_branch }}
          <a :href="githubUrl" target="_blank" rel="nofollow noopener">↗</a>
        </div>
      </div>

      <div class="rp-row">
        <input
          v-model="src" type="text" :placeholder="t.placeholder" spellcheck="false"
          autocomplete="off" @keydown.enter="load"
        />
        <button class="rp-btn primary" @click="load">{{ t.parse }}</button>
        <button class="rp-btn" @click="onPaste">{{ t.paste }}</button>
      </div>

      <div v-if="error" class="rp-error">{{ error }}</div>
      <div v-if="loading" class="rp-loading">⋯</div>

      <template v-if="meta">
        <div class="rp-tabs">
          <button
            v-for="(label, k) in t.tabs" :key="k"
            :class="['rp-tab', { on: active === k }]"
            @click="active = k"
          >
            {{ label }}
            <span class="rp-count">{{ k === 'releases' ? releases.length : k === 'branches' ? branches.length : readmeHtml ? 1 : 0 }}</span>
          </button>
        </div>

        <div class="rp-body">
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
                <div class="rp-release-date">{{ formatDate(r.published_at) }}</div>
              </div>

              <div v-if="r.body" class="rp-log">
                <button class="rp-link" @click="toggleRelease(r.tag_name)">
                  {{ expanded[r.tag_name] ? t.collapse : t.updateLog }}
                </button>
                <div v-if="expanded[r.tag_name]" class="rp-md" v-html="renderReadme(r.body, repo, meta.default_branch)"></div>
              </div>

              <div class="rp-asset-count">{{ r.assets.length }} {{ t.assets }}</div>
              <div v-for="a in r.assets" :key="a.name" class="rp-asset">
                <div class="rp-asset-main">
                  <span class="rp-file">▤</span>
                  <span class="rp-asset-name">{{ a.name }}</span>
                </div>
                <div class="rp-asset-meta">
                  <span class="rp-size">{{ formatSize(a.size) }}</span>
                  <span class="rp-dl">{{ formatCount(a.download_count) }} {{ t.downloads }}</span>
                  <a class="rp-btn primary sm" :href="assetUrl(a)" :download="a.name">{{ t.download }}</a>
                  <button class="rp-btn sm" @click="copy(assetUrl(a))">{{ t.copy }}</button>
                </div>
              </div>
            </div>
          </section>

          <section v-else-if="active === 'branches'">
            <div v-if="!branches.length" class="rp-empty">{{ t.noRelease }}</div>
            <div v-for="b in branches" :key="b.name" class="rp-branch">
              <div class="rp-branch-name">
                <span class="rp-branch-dot"></span>{{ b.name }}
                <span v-if="b.default" class="rp-badge latest">{{ t.defaultBranch }}</span>
              </div>
              <div class="rp-branch-actions">
                <a class="rp-btn sm" :href="archiveUrl(b.name, 'zip')">{{ t.zip }}</a>
                <a class="rp-btn sm" :href="archiveUrl(b.name, 'tar.gz')">{{ t.tgz }}</a>
              </div>
            </div>
          </section>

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
.rp { margin: 24px auto 0; max-width: 860px; }
.rp-card {
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 24px; padding: 26px 26px 22px;
  backdrop-filter: blur(18px) saturate(150%);
  -webkit-backdrop-filter: blur(18px) saturate(150%);
  box-shadow: var(--card-shadow);
}
.rp-head { display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 18px; }
.rp-title { font-size: 20px; font-weight: 700; color: var(--text-1); letter-spacing: .01em; }
.rp-sub { font-size: 13px; color: var(--text-2); margin-top: 6px; }
.rp-meta { font-size: 13px; color: var(--brand-1); align-self: flex-start; }
.rp-meta .rp-dot { margin: 0 6px; opacity: .6; }
.rp-meta a { color: var(--brand-1); text-decoration: none; }

.rp-row { display: flex; gap: 10px; flex-wrap: wrap; }
.rp-row input {
  flex: 1; min-width: 240px; background: var(--input-bg);
  border: 1px solid var(--input-border); border-radius: 12px;
  color: var(--text-1); padding: 13px 15px; font-size: 14px; outline: none; font-family: inherit;
  transition: border-color .18s, background .18s, box-shadow .18s;
}
.rp-row input:focus { border-color: var(--brand-2); background: var(--code-bg); box-shadow: 0 0 0 3px var(--active-bg); }
.rp-btn {
  font: inherit; font-size: 13px; padding: 11px 16px; border-radius: 999px; cursor: pointer;
  border: 1px solid var(--input-border); background: var(--chip-bg); color: var(--text-1);
  white-space: nowrap; transition: .18s; text-decoration: none; display: inline-flex; align-items: center;
}
.rp-btn:hover { background: var(--hover-bg); }
.rp-btn.primary {
  border: none; color: #fff;
  background: linear-gradient(140deg, #8ec8ff, #5aa6e8);
  box-shadow: 0 6px 18px rgba(90,166,232,.35);
}
.rp-btn.primary:hover { filter: brightness(1.08); }
.rp-btn.sm { padding: 7px 13px; font-size: 12.5px; }

.rp-error { margin-top: 14px; padding: 12px 14px; border-radius: 12px; background: rgba(255,91,91,.14); border: 1px solid rgba(255,91,91,.3); color: #ffb3b3; font-size: 13px; }
.rp-loading { margin-top: 16px; color: var(--text-2); font-size: 14px; text-align: center; }

.rp-tabs { display: flex; gap: 8px; flex-wrap: wrap; margin: 22px 0 16px; }
.rp-tab {
  font: inherit; font-size: 13.5px; padding: 9px 15px; border-radius: 14px; cursor: pointer;
  border: 1px solid transparent; background: var(--chip-bg); color: var(--text-2); transition: .18s;
}
.rp-tab.on { color: var(--text-1); background: var(--active-bg); border-color: var(--brand-3); }
.rp-count { display: inline-block; margin-left: 6px; font-size: 12px; opacity: .7; }

.rp-release {
  border: 1px solid var(--card-border); border-radius: 18px; padding: 18px;
  background: var(--asset-bg); margin-bottom: 14px;
}
.rp-release-head { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.rp-release-title { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.rp-tag { font-weight: 700; color: var(--text-1); }
.rp-name { color: var(--text-2); font-size: 14px; }
.rp-release-date { color: var(--text-3); font-size: 12.5px; align-self: center; }
.rp-badge { font-size: 11.5px; padding: 3px 10px; border-radius: 999px; }
.rp-badge.latest { background: rgba(106,231,168,.18); color: #6ee7a8; border: 1px solid rgba(106,231,168,.3); }
.rp-badge.pre { background: rgba(255,209,102,.16); color: #ffd166; border: 1px solid rgba(255,209,102,.3); }

.rp-log { margin: 10px 0; }
.rp-link { font: inherit; font-size: 12.5px; color: var(--brand-1); background: none; border: none; cursor: pointer; padding: 0; }
.rp-md { margin-top: 10px; font-size: 13.5px; line-height: 1.75; color: var(--text-1); }
.rp-md :deep(img) { max-width: 100%; border-radius: 10px; margin: 8px 0; }
.rp-md :deep(a) { color: var(--brand-1); }
.rp-md :deep(code) { background: var(--code-bg); padding: 1px 6px; border-radius: 6px; font-size: 12.5px; }
.rp-md :deep(pre) { background: var(--pre-bg); padding: 12px; border-radius: 12px; overflow-x: auto; }
.rp-md :deep(pre code) { background: none; padding: 0; }
.rp-md :deep(blockquote) { border-left: 3px solid var(--brand-3); margin: 8px 0; padding-left: 12px; color: var(--text-2); }

.rp-asset-count { font-size: 12.5px; color: var(--text-3); margin: 12px 0 8px; }
.rp-asset {
  display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 12px 14px; border-radius: 14px; background: var(--asset-bg);
  border: 1px solid var(--code-border); margin-top: 8px;
}
.rp-asset-main { display: flex; align-items: center; gap: 10px; min-width: 0; }
.rp-file { color: var(--brand-1); }
.rp-asset-name { font-size: 13.5px; color: var(--text-1); word-break: break-all; }
.rp-asset-meta { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.rp-size { font-size: 12.5px; color: var(--text-2); }
.rp-dl { font-size: 12px; color: var(--text-3); }

.rp-branch {
  display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  align-items: center; padding: 13px 16px; border-radius: 14px;
  background: var(--asset-bg); border: 1px solid var(--code-border); margin-top: 10px;
}
.rp-branch-name { display: flex; align-items: center; gap: 10px; color: var(--text-1); font-size: 14px; }
.rp-branch-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--brand-2); }
.rp-branch-actions { display: flex; gap: 8px; }

.rp-empty { padding: 30px 16px; text-align: center; color: var(--text-3); font-size: 14px; }
.rp-toast {
  position: fixed; left: 50%; bottom: 32px; transform: translateX(-50%);
  background: var(--toast-bg); border: 1px solid var(--icon-border); color: var(--toast-text);
  padding: 10px 18px; border-radius: 12px; font-size: 13px; z-index: 50;
}

@media (max-width: 600px) {
  .rp { margin-top: 18px; }
  .rp-card { padding: 18px 16px; border-radius: 18px; }
  .rp-title { font-size: 17px; }
  .rp-tabs { flex-wrap: nowrap; overflow-x: auto; -webkit-overflow-scrolling: touch; }
  .rp-tab { white-space: nowrap; }
  .rp-row { flex-direction: column; }
  .rp-row input { min-width: 0; width: 100%; }
  .rp-row .rp-btn { justify-content: center; }
  .rp-asset { flex-direction: column; gap: 8px; }
  .rp-asset-meta { width: 100%; justify-content: space-between; }
  .rp-release { padding: 14px; }
  .rp-branch { flex-direction: column; align-items: flex-start; gap: 10px; }
}
</style>
