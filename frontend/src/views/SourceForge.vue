<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '../i18n'
import { useCopy } from '../composables/useCopy'
import { useProxyNode } from '../composables/useProxyNode'
import AppIcon from '../components/AppIcon.vue'

const { t } = useI18n()
const { nodeUrl } = useProxyNode()
const { copiedKey, copy } = useCopy()

// ---------- 手动直链转换器 ----------
const input = ref('')
const mode = ref('direct')

function normalize(raw) {
  let s = (raw || '').trim()
  if (!s) return ''
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s
  return s
}

const proxied = computed(() => {
  const u = normalize(input.value)
  return u ? `${nodeUrl.value}/${u}` : ''
})

const commands = computed(() => ({
  direct: proxied.value,
  wget: proxied.value ? `wget -c "${proxied.value}"` : '',
  curl: proxied.value ? `curl -L -C -O "${proxied.value}"` : '',
}))

const tabs = computed(() => [
  { k: 'direct', label: t.value.sf.tabs.direct },
  { k: 'wget', label: t.value.sf.tabs.wget },
  { k: 'curl', label: t.value.sf.tabs.curl },
])

const current = computed(() => commands.value[mode.value])

function fill(url) { input.value = url }

// ---------- 项目文件解析 ----------
const projInput = ref('')
const loading = ref(false)
const error = ref('')
const project = ref('')
const crumbs = ref([])
const items = ref([])
const source = ref('html')
const isRss = computed(() => source.value === 'rss')

function crumbUrl(c) {
  return `https://sourceforge.net/projects/${project.value}/files/${c.path}`
}

async function loadSf(url) {
  loading.value = true
  error.value = ''
  items.value = []
  crumbs.value = []
  source.value = 'html'
  try {
    const q = new URLSearchParams({ url })
    const r = await fetch(`${location.origin}/api/sf?${q.toString()}`)
    const j = await r.json()
    if (!r.ok) throw new Error(j.error || ('http_' + r.status))
    project.value = j.project
    crumbs.value = j.crumbs || []
    items.value = j.items || []
    source.value = j.source || 'html'
  } catch (e) {
    error.value = String(e.message || e)
  } finally {
    loading.value = false
  }
}

function onParse() {
  if (!projInput.value.trim()) return
  loadSf(projInput.value.trim())
}

function enterDir(it) { loadSf(it.dirHref) }
function enterCrumb(i) { loadSf(crumbUrl(crumbs.value[i])) }

function proxiedFile(href) {
  return `${nodeUrl.value}/${href}`
}

const errorText = computed(() => {
  if (!error.value) return ''
  return /blocked|403|challenge/i.test(error.value) ? t.value.sf.errBlocked : t.value.sf.errFail
})

function fmtNum(n) {
  return Number(n || 0).toLocaleString('en-US')
}
</script>

<template>
  <div class="doc-main sf-page">
    <div class="doc-head">
      <h1><AppIcon name="sourceforge" class="ico title-ico ic-sourceforge" />{{ t.sf.title }}</h1>
      <p class="sf-sub">{{ t.sf.subtitle }}</p>
    </div>

    <!-- 项目文件解析 -->
    <div class="sf-card parse-card">
      <div class="parse-head">
        <h2>{{ t.sf.parseTitle }}</h2>
        <p>{{ t.sf.parseSubtitle }}</p>
      </div>
      <div class="parse-row">
        <input
          class="parse-input"
          v-model="projInput"
          :placeholder="t.sf.parsePlaceholder"
          spellcheck="false"
          autocomplete="off"
          @keyup.enter="onParse"
        />
        <button class="parse-go" :disabled="loading" @click="onParse">
          {{ loading ? t.sf.parsing : t.sf.parseBtn }}
        </button>
      </div>

      <div class="sf-error" v-if="errorText">{{ errorText }}</div>

      <div class="sf-rss-note" v-if="isRss && !errorText">{{ t.sf.rssNote }}</div>

      <div class="sf-browser" v-if="crumbs.length">
        <nav class="crumbs">
          <button
            v-for="(c, i) in crumbs"
            :key="c.path + '-' + i"
            class="crumb"
            :class="{ on: i === crumbs.length - 1 }"
            :disabled="isRss"
            @click="enterCrumb(i)"
          >
            {{ c.name }}
          </button>
        </nav>

        <button class="parent-btn" v-if="!isRss && crumbs.length > 1" @click="enterCrumb(crumbs.length - 2)">
          <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path fill="currentColor" d="M10.5 2.5 5 8l5.5 5.5-1.4 1.4L2.2 8l6.9-6.9z"/></svg>
          {{ t.sf.parent }}
        </button>

        <div class="sf-list" v-if="items.length">
          <div class="sf-row sf-row-head">
            <span class="c-name">{{ t.sf.colName }}</span>
            <span class="c-size">{{ t.sf.colSize }}</span>
            <span class="c-date">{{ t.sf.colDate }}</span>
            <span class="c-dl">{{ t.sf.colDownloads }}</span>
            <span class="c-act"></span>
          </div>
          <div v-for="(it, i) in items" :key="i" class="sf-row" :class="it.type">
            <button class="c-name" :disabled="it.type !== 'dir' || isRss" @click="enterDir(it)">
              <svg v-if="it.type === 'dir'" viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path fill="currentColor" d="M1.5 3A1.5 1.5 0 0 1 3 1.5h3.6l1.5 1.8H13A1.5 1.5 0 0 1 14.5 4.8v7.7A1.5 1.5 0 0 1 13 14H3a1.5 1.5 0 0 1-1.5-1.5z"/></svg>
              <svg v-else viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M4 1.5h5.2L13 5.3v9.2a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-12a1 1 0 0 1 1-1zm4.5 1V6h3.5z"/></svg>
              <span class="nm">{{ it.name }}</span>
              <em class="tag" v-if="isRss && it.version">{{ it.version }}</em>
              <em class="tag" v-else>{{ it.type === 'dir' ? t.sf.dir : t.sf.file }}</em>
            </button>
            <span class="c-size">{{ it.sizeText || '—' }}</span>
            <span class="c-date">{{ it.date || '—' }}</span>
            <span class="c-dl">{{ it.downloads ? fmtNum(it.downloads) : '—' }}</span>
            <span class="c-act">
              <template v-if="it.type === 'file'">
                <a class="dl-btn" :href="proxiedFile(it.href)" target="_blank" rel="noopener nofollow">
                  <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path fill="currentColor" d="M8 1.5 13.5 7h-3.5v4.5h-4V7H2.5zM3 13h10v1.5H3z"/></svg>
                  {{ t.sf.download }}
                </a>
                <button class="cp-btn" @click="copy(proxiedFile(it.href), 'dl' + i)">
                  {{ copiedKey === 'dl' + i ? t.sf.copied : t.sf.copy }}
                </button>
              </template>
              <button v-else class="open-link" @click="enterDir(it)">{{ t.sf.openDir }} →</button>
            </span>
          </div>
        </div>
        <p class="sf-empty" v-else-if="!loading">{{ t.sf.emptyItems }}</p>
      </div>
    </div>

    <!-- 手动直链转换器 -->
    <div class="sf-card">
      <input
        class="sf-input"
        v-model="input"
        :placeholder="t.sf.placeholder"
        spellcheck="false"
        autocomplete="off"
      />
      <div class="sf-tabs">
        <button v-for="tab in tabs" :key="tab.k" :class="{ on: mode === tab.k }" @click="mode = tab.k">
          {{ tab.label }}
        </button>
      </div>
      <div class="sf-out">
        <code>{{ current || t.sf.empty }}</code>
        <button class="sf-copy" :disabled="!current" @click="copy(current, 'cmd')">
          {{ copiedKey === 'cmd' ? t.sf.copied : t.sf.copy }}
        </button>
      </div>
      <div class="sf-examples">
        <span class="sf-ex-label">{{ t.sf.examplesLabel }}</span>
        <button v-for="ex in t.sf.examples" :key="ex.label" @click="fill(ex.url)">{{ ex.label }}</button>
      </div>
    </div>

    <section class="sf-notes">
      <h2>{{ t.sf.notesTitle }}</h2>
      <ul>
        <li v-for="(n, i) in t.sf.notes" :key="i">{{ n }}</li>
      </ul>
      <p class="sf-parse-note">{{ t.sf.parseNote }}</p>
    </section>
  </div>
</template>

<style scoped>
.sf-page { max-width: 860px; margin: 40px auto 60px; padding: 0 20px; }
.doc-head h1 { margin: 0 0 10px; font-size: 30px; color: var(--text-1); }
.sf-sub { color: var(--text-2); line-height: 1.8; margin: 0 0 26px; }

.sf-card {
  background: var(--card-bg); border: 1px solid var(--card-border); border-radius: 18px; padding: 20px;
}
.parse-card { margin-bottom: 18px; }
.parse-head h2 { margin: 0 0 6px; font-size: 19px; color: var(--text-1); }
.parse-head p { margin: 0 0 16px; color: var(--text-3); font-size: 14px; line-height: 1.7; }

.parse-row { display: flex; gap: 10px; flex-wrap: wrap; }
.parse-input {
  flex: 1; min-width: 220px; background: var(--input-bg); border: 1px solid var(--input-border);
  border-radius: 12px; color: var(--text-1); padding: 12px 14px; font-size: 14px; outline: none; font-family: inherit;
}
.parse-input:focus { border-color: var(--brand-2); background: var(--code-bg); }
.parse-input::placeholder { color: var(--text-3); }
.parse-go {
  background: linear-gradient(140deg, var(--brand-3), var(--brand-1)); color: #fff; border: none;
  border-radius: 12px; padding: 11px 20px; font-size: 14px; cursor: pointer; transition: .18s; white-space: nowrap;
}
.parse-go:hover:not(:disabled) { filter: brightness(1.08); }
.parse-go:disabled { opacity: .6; cursor: not-allowed; }

.sf-error { margin-top: 14px; padding: 12px 14px; border-radius: 12px; background: rgba(255, 91, 91, .12); color: #ffb3b3; font-size: 14px; }
.sf-rss-note { margin-top: 14px; padding: 11px 14px; border-radius: 12px; background: var(--chip-bg); border: 1px solid var(--border); color: var(--text-2); font-size: 13px; line-height: 1.7; }

.sf-browser { margin-top: 18px; }
.crumbs { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: 12px; }
.crumb {
  font: inherit; font-size: 14px; padding: 6px 11px; border-radius: 999px; cursor: pointer;
  border: 1px solid var(--border); background: var(--chip-bg); color: var(--text-3); transition: .18s;
}
.crumb.on { color: var(--text-1); background: var(--active-bg); border-color: var(--brand-3); }
.parent-btn {
  display: inline-flex; align-items: center; gap: 6px; font: inherit; font-size: 13px; cursor: pointer;
  background: transparent; border: 1px solid var(--border); border-radius: 10px; color: var(--text-2);
  padding: 7px 11px; margin-bottom: 12px;
}
.parent-btn:hover { background: var(--hover-bg); }

.sf-list { border: 1px solid var(--card-border); border-radius: 14px; overflow: hidden; }
.sf-row {
  display: grid; grid-template-columns: minmax(0, 1fr) 96px 110px 80px; gap: 12px; align-items: center;
  padding: 12px 14px; border-top: 1px solid var(--divider);
}
.sf-row-head { border-top: none; background: var(--th-bg); }
.sf-row-head > span { font-size: 13px; color: var(--text-3); }
.c-name {
  display: flex; align-items: center; gap: 9px; min-width: 0; font: inherit; color: var(--text-1);
  background: transparent; border: none; cursor: pointer; text-align: left; padding: 0;
}
.c-name:disabled { cursor: default; }
.c-name .nm { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.c-name .tag {
  font-style: normal; font-size: 12px; color: var(--text-3); background: var(--chip-bg);
  border: 1px solid var(--border); border-radius: 6px; padding: 2px 7px; flex-shrink: 0;
}
.c-size, .c-date, .c-dl { font-size: 13px; color: var(--text-2); }
.c-date { font-variant-numeric: tabular-nums; }
.c-act { display: flex; align-items: center; justify-content: flex-end; gap: 8px; }
.dl-btn {
  display: inline-flex; align-items: center; gap: 6px; font-size: 13px; text-decoration: none;
  background: var(--brand-1); color: #fff; border-radius: 10px; padding: 7px 12px; white-space: nowrap;
}
.dl-btn:hover { filter: brightness(1.08); }
.cp-btn {
  background: var(--chip-bg); border: 1px solid var(--border); color: var(--text-1);
  border-radius: 10px; padding: 7px 11px; font-size: 13px; cursor: pointer; white-space: nowrap;
}
.cp-btn:hover { background: var(--hover-bg); }
.open-link {
  font: inherit; font-size: 13px; cursor: pointer; background: transparent; border: none; color: var(--brand-1);
}
.sf-empty { color: var(--text-3); font-size: 14px; padding: 18px 4px; }

.sf-input {
  width: 100%; background: var(--input-bg); border: 1px solid var(--input-border);
  border-radius: 12px; color: var(--text-1); padding: 12px 14px; font-size: 14px; outline: none; font-family: inherit;
}
.sf-input:focus { border-color: var(--brand-2); background: var(--code-bg); }
.sf-input::placeholder { color: var(--text-3); }
.sf-tabs { display: flex; gap: 8px; flex-wrap: wrap; margin: 14px 0 12px; }
.sf-tabs button {
  font: inherit; font-size: 14px; padding: 8px 13px; border-radius: 14px; cursor: pointer;
  border: 1px solid transparent; background: var(--chip-bg); color: var(--text-2); transition: .18s;
}
.sf-tabs button.on { color: var(--text-1); background: var(--active-bg); border-color: var(--brand-3); }
.sf-out {
  display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
  background: var(--pre-bg); border: 1px solid var(--code-border); border-radius: 12px; padding: 12px 14px;
}
.sf-out code { flex: 1; min-width: 220px; font-size: 14px; color: var(--text-1); word-break: break-all; }
.sf-copy {
  background: var(--chip-bg); border: 1px solid var(--border); color: var(--text-1);
  border-radius: 10px; padding: 8px 13px; font-size: 13px; cursor: pointer; white-space: nowrap; transition: .18s;
}
.sf-copy:hover:not(:disabled) { background: var(--hover-bg); }
.sf-copy:disabled { opacity: .5; cursor: not-allowed; }
.sf-examples { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 12px; }
.sf-ex-label { font-size: 13px; color: var(--text-3); }
.sf-examples button {
  font: inherit; font-size: 13px; padding: 6px 12px; border-radius: 999px; cursor: pointer;
  background: var(--chip-bg); border: 1px solid var(--border); color: var(--text-2); transition: .18s;
}
.sf-examples button:hover { background: var(--hover-bg); color: var(--text-1); }
.sf-notes { margin-top: 28px; }
.sf-notes h2 { font-size: 19px; margin: 0 0 10px; color: var(--text-1); }
.sf-notes ul { color: var(--text-2); line-height: 1.9; padding-left: 20px; margin: 0 0 10px; }
.sf-notes li { margin-bottom: 8px; }
.sf-parse-note { color: var(--text-3); font-size: 13px; line-height: 1.8; margin: 0; }

@media (max-width: 600px) {
  .sf-page { margin: 28px auto 44px; padding: 0 16px; }
  .doc-head h1 { font-size: 25px; }
  .sf-out { flex-direction: column; align-items: stretch; }
  .sf-row { grid-template-columns: minmax(0, 1fr) 84px; gap: 8px 10px; }
  .c-date, .c-dl { display: none; }
  .c-act { grid-column: 1 / -1; justify-content: flex-start; }
}
</style>
