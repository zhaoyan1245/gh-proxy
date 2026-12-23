<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from '../i18n'
import { EDGE_URL } from '../config'
import AppIcon from '../components/AppIcon.vue'

const { t } = useI18n()
const main = ref(null)
const edge = ref(null)
const loading = ref(false)
let timer = null

async function fetchJSON(url) {
  const r = await fetch(url, { cache: 'no-store' })
  if (!r.ok) return null
  return r.json()
}

async function load() {
  loading.value = true
  try {
    const [m, e] = await Promise.all([
      fetchJSON('/api/stats').catch(() => null),
      fetchJSON(EDGE_URL + '/stats').catch(() => null),
    ])
    main.value = m
    edge.value = e
  } finally {
    loading.value = false
  }
}

const fmtNum = (n) => Number(n || 0).toLocaleString('en-US')
function fmtBytes(b) {
  b = Number(b || 0)
  if (b < 1024) return b + ' B'
  const u = ['KB', 'MB', 'GB', 'TB']; let i = -1
  do { b /= 1024; i++ } while (b >= 1024 && i < u.length - 1)
  return b.toFixed(b >= 100 ? 0 : 1) + ' ' + u[i]
}
function fmtUptime(ms) {
  const s = Math.floor(ms / 1000)
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60)
  const parts = []
  if (d) parts.push(d + 'd')
  if (h) parts.push(h + 'h')
  parts.push(m + 'm')
  return parts.join(' ')
}

const CAT_ORDER = ['github', 'registry', 'npm', 'speed', 'sourceforge', 'sheet']
const STATUS_ORDER = ['2xx', '3xx', '4xx', '5xx']
const SEC_ORDER = ['hotlink', 'rate', 'busy', 'quota', 'blocked']

// 双节点合并汇总
const merged = computed(() => {
  const m = main.value, e = edge.value
  if (!m && !e) return null
  const base = m || e
  const sum = (obj, key) => (obj?.[key] || 0)
  const byCategory = {}
  CAT_ORDER.forEach((k) => { byCategory[k] = sum(m?.byCategory, k) + sum(e?.byCategory, k) })
  const byStatus = {}
  STATUS_ORDER.forEach((k) => { byStatus[k] = sum(m?.byStatus, k) + sum(e?.byStatus, k) })
  const security = {}
  SEC_ORDER.forEach((k) => { security[k] = sum(m?.security, k) + sum(e?.security, k) })
  const len = base?.series?.length || 0
  const series = Array.from({ length: len }, (_, i) => ({
    t: base.series[i]?.t || 0,
    count: sum(m?.series?.[i], 'count') + sum(e?.series?.[i], 'count'),
  }))
  return {
    total: sum(m, 'total') + sum(e, 'total'),
    ok: sum(m, 'ok') + sum(e, 'ok'),
    error: sum(m, 'error') + sum(e, 'error'),
    bytes: sum(m, 'bytes') + sum(e, 'bytes'),
    byCategory,
    byStatus,
    security,
    series,
  }
})

const cats = computed(() => merged.value?.byCategory || {})
const catTotal = computed(() => CAT_ORDER.reduce((a, k) => a + (cats.value[k] || 0), 0))
const status = computed(() => merged.value?.byStatus || {})
const security = computed(() => merged.value?.security || {})
const blockTotal = computed(() => SEC_ORDER.reduce((a, k) => a + (security.value[k] || 0), 0))
const trend = computed(() => merged.value?.series || [])
const maxCount = computed(() => Math.max(1, ...trend.value.map((x) => x.count)))

// 主站每日历史趋势（按天落盘）
const dailyRange = ref(7)
const daily = computed(() => (main.value?.daily || []).slice(-dailyRange.value))
const maxDaily = computed(() => Math.max(1, ...daily.value.map((d) => d.total)))
const showDailyLabel = (i) => daily.value.length <= 7 || i === 0 || i === daily.value.length - 1 || i % 5 === daily.value.length % 5

const nodeCards = computed(() => [
  { id: 'main', label: t.value.analytics.mainNode, data: main.value },
  { id: 'edge', label: t.value.analytics.edgeNode, data: edge.value },
])

onMounted(() => {
  load()
  timer = setInterval(load, 15000)
})
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <div class="analytics-wrap">
    <div class="anal-head">
      <div>
        <h1><AppIcon name="analytics" class="ico title-ico ic-analytics" />{{ t.analytics.title }}</h1>
        <p class="anal-online">
          <span class="dot" aria-hidden="true"></span>{{ t.analytics.online }}
        </p>
      </div>
      <button class="anal-refresh" :disabled="loading" @click="load">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="15" height="15">
          <path d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6" />
        </svg>
        {{ t.analytics.refresh }}
      </button>
    </div>

    <div class="node-grid">
      <div v-for="n in nodeCards" :key="n.id" class="node-card" :class="{ offline: !n.data }">
        <div class="node-head">
          <span class="node-name"><AppIcon :name="n.id === 'edge' ? 'cloudflare' : 'server'" class="ico node-name-ico" :class="n.id === 'edge' ? 'ic-cloudflare' : 'ic-server'" />{{ n.label }}</span>
          <span v-if="n.data" class="node-state"><span class="dot sm" aria-hidden="true"></span>{{ t.analytics.online }}</span>
          <span v-else class="node-state muted">{{ t.analytics.offline }}</span>
        </div>
        <div class="node-metrics">
          <div class="nm">
            <span class="nm-label">{{ t.analytics.uptime }}</span>
            <span class="nm-value">{{ n.data ? fmtUptime(n.data.uptime) : '—' }}</span>
          </div>
          <div class="nm">
            <span class="nm-label">{{ t.analytics.total }}</span>
            <span class="nm-value">{{ n.data ? fmtNum(n.data.total) : '0' }}</span>
          </div>
          <div class="nm">
            <span class="nm-label">{{ t.analytics.success }} / {{ t.analytics.failed }}</span>
            <span class="nm-value">{{ n.data ? fmtNum(n.data.ok) + ' / ' + fmtNum(n.data.error) : '0 / 0' }}</span>
          </div>
          <div class="nm">
            <span class="nm-label">{{ t.analytics.bytes }}</span>
            <span class="nm-value">{{ n.data ? fmtBytes(n.data.bytes) : '0 B' }}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="stat-grid">
      <div class="stat-card">
        <span class="stat-label">{{ t.analytics.total }}</span>
        <span class="stat-value">{{ merged ? fmtNum(merged.total) : '0' }}</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">{{ t.analytics.success }} / {{ t.analytics.failed }}</span>
        <span class="stat-value">{{ merged ? fmtNum(merged.ok) + ' / ' + fmtNum(merged.error) : '0 / 0' }}</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">{{ t.analytics.bytes }}</span>
        <span class="stat-value">{{ merged ? fmtBytes(merged.bytes) : '0 B' }}</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">{{ t.analytics.mergedTitle }}</span>
        <span class="stat-value">{{ nodeCards.filter((x) => x.data).length }} / {{ nodeCards.length }}</span>
      </div>
    </div>

    <div class="anal-panels">
      <section class="panel">
        <h2>{{ t.analytics.categoryTitle }}</h2>
        <div v-if="catTotal === 0" class="empty">{{ t.analytics.empty }}</div>
        <div v-for="k in CAT_ORDER" :key="k" class="bar-row">
          <span class="bar-label">{{ t.analytics.cats[k] }}</span>
          <div class="bar-track">
            <div class="bar-fill" :style="{ width: (catTotal ? ((cats[k] || 0) / catTotal) * 100 : 0) + '%' }"></div>
          </div>
          <span class="bar-num">{{ fmtNum(cats[k]) }}</span>
        </div>
      </section>

      <section class="panel">
        <h2>{{ t.analytics.statusTitle }}</h2>
        <div class="status-grid">
          <div v-for="k in STATUS_ORDER" :key="k" class="status-item">
            <span class="status-num">{{ fmtNum(status[k]) }}</span>
            <span class="status-name">{{ t.analytics.status[k] }}</span>
          </div>
        </div>
      </section>
    </div>

    <section class="panel">
      <h2>{{ t.analytics.securityTitle }}<span class="panel-extra">{{ fmtNum(blockTotal) }}</span></h2>
      <div class="sec-grid">
        <div v-for="k in SEC_ORDER" :key="k" class="sec-item">
          <span class="sec-num">{{ fmtNum(security[k]) }}</span>
          <span class="sec-name">{{ t.analytics.security[k] }}</span>
        </div>
      </div>
      <p class="anal-note">{{ t.analytics.securityNote }}</p>
    </section>

    <section class="panel">
      <h2>{{ t.analytics.trendTitle }}</h2>
      <div v-if="trend.length === 0" class="empty">{{ t.analytics.empty }}</div>
      <div v-else class="trend">
        <div
          v-for="(p, i) in trend"
          :key="i"
          class="trend-col"
          :title="fmtNum(p.count) + ' · ' + new Date(p.t).toLocaleTimeString()"
        >
          <div class="trend-bar" :style="{ height: Math.max(3, (p.count / maxCount) * 100) + '%' }"></div>
        </div>
      </div>
    </section>

    <section class="panel">
      <h2>
        {{ t.analytics.dailyTitle }}
        <span class="range-switch">
          <button type="button" :class="{ on: dailyRange === 7 }" @click="dailyRange = 7">{{ t.analytics.range7 }}</button>
          <button type="button" :class="{ on: dailyRange === 30 }" @click="dailyRange = 30">{{ t.analytics.range30 }}</button>
        </span>
      </h2>
      <div class="daily-chart" :class="{ dense: dailyRange === 30 }">
        <div
          v-for="(d, i) in daily"
          :key="d.date"
          class="daily-col"
          :title="`${d.date} · ${t.analytics.dailyTotal} ${fmtNum(d.total)} · ${t.analytics.dailyError} ${fmtNum(d.error)} · ${fmtBytes(d.bytes)}`"
        >
          <div class="daily-bar-wrap">
            <div class="daily-bar" :style="{ height: Math.max(2, (d.total / maxDaily) * 100) + '%' }"></div>
          </div>
          <span v-if="showDailyLabel(i)" class="daily-x">{{ d.date.slice(5) }}</span>
        </div>
      </div>
      <p class="anal-note">{{ t.analytics.dailyNote }}</p>
    </section>

    <section class="panel">
      <h2>{{ t.analytics.nodeTitle }}</h2>
      <ul class="node-list">
        <li v-for="(n, i) in t.analytics.nodes" :key="i">{{ n }}</li>
      </ul>
      <p class="anal-note">{{ t.analytics.note }}</p>
      <p class="anal-note edge">{{ t.analytics.edgeNote }}</p>
    </section>
  </div>
</template>

<style scoped>
.range-switch { display: inline-flex; gap: 4px; background: var(--bg-soft); border: 1px solid var(--divider); border-radius: 999px; padding: 2px; }
.range-switch button { border: 0; background: transparent; color: var(--text-3); font-family: inherit; font-size: 13px; padding: 3px 9px; border-radius: 999px; cursor: pointer; }
.range-switch button.on { background: var(--card-bg); color: var(--brand-1); font-weight: 700; box-shadow: 0 1px 4px rgba(0,0,0,.08); }
.daily-chart { display: flex; align-items: flex-end; gap: 3px; height: 150px; margin-bottom: 12px; }
.daily-col { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 5px; height: 100%; }
.daily-bar-wrap { flex: 1; width: 100%; display: flex; align-items: flex-end; }
.daily-bar { width: 100%; min-height: 2px; border-radius: 4px 4px 2px 2px; background: linear-gradient(180deg, var(--brand-1), var(--brand-3)); opacity: .88; transition: opacity .15s; }
.daily-col:hover .daily-bar { opacity: 1; }
.daily-x { font-size: 12px; color: var(--text-3); white-space: nowrap; font-variant-numeric: tabular-nums; }
.daily-chart.dense { gap: 2px; }
.daily-chart.dense .daily-x { font-size: 10px; }
.analytics-wrap {
  max-width: 960px;
  margin: 40px auto 60px;
  padding: 0 20px;
}
.anal-head {
  display: flex; align-items: center; justify-content: space-between; gap: 16px;
  margin-bottom: 24px;
}
.anal-head h1 { margin: 0 0 6px; font-size: 30px; color: var(--text-1); }
.anal-online { margin: 0; color: var(--text-3); font-size: 14px; display: inline-flex; align-items: center; gap: 8px; }
.dot {
  width: 8px; height: 8px; border-radius: 50%; background: #34c98e;
  box-shadow: 0 0 8px rgba(52, 201, 142, 0.7); display: inline-block;
}
.dot.sm { width: 7px; height: 7px; }
.anal-refresh {
  display: inline-flex; align-items: center; gap: 7px; cursor: pointer;
  background: var(--chip-bg); border: 1px solid var(--border); color: var(--text-1);
  border-radius: 999px; padding: 9px 16px; font-size: 14px; transition: .18s; font-family: inherit;
}
.anal-refresh:hover { background: var(--hover-bg); }
.anal-refresh:disabled { opacity: .6; cursor: default; }

.node-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; margin-bottom: 18px; }
.node-card {
  background: var(--card-bg); border: 1px solid var(--card-border); border-radius: 18px; padding: 18px;
}
.node-card.offline { opacity: .72; }
.node-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.node-name { display: inline-flex; align-items: center; gap: 7px; }
.node-name-ico { font-size: 15px; }
.node-name { font-size: 14px; font-weight: 700; color: var(--text-1); }
.node-state { display: inline-flex; align-items: center; gap: 7px; font-size: 13px; color: var(--text-2); }
.node-state.muted { color: var(--text-3); }
.node-metrics { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
.nm { display: flex; flex-direction: column; gap: 5px; }
.nm-label { color: var(--text-3); font-size: 13px; }
.nm-value { color: var(--text-1); font-size: 19px; font-weight: 700; font-variant-numeric: tabular-nums; }

.stat-grid {
  display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: 18px;
}
.stat-card {
  background: var(--card-bg); border: 1px solid var(--card-border); border-radius: 18px;
  padding: 18px 18px; display: flex; flex-direction: column; gap: 8px;
}
.stat-label { color: var(--text-3); font-size: 13px; }
.stat-value { color: var(--text-1); font-size: 22px; font-weight: 700; letter-spacing: .01em; }

.anal-panels { display: grid; grid-template-columns: 1.2fr 1fr; gap: 14px; margin-bottom: 14px; }
.panel {
  background: var(--card-bg); border: 1px solid var(--card-border); border-radius: 18px;
  padding: 20px; margin-bottom: 14px;
}
.anal-panels .panel { margin-bottom: 0; }
.panel h2 { margin: 0 0 16px; font-size: 16px; color: var(--text-1); }

.bar-row { display: grid; grid-template-columns: 110px 1fr 56px; align-items: center; gap: 12px; padding: 7px 0; }
.bar-label { color: var(--text-2); font-size: 14px; }
.bar-track { height: 10px; border-radius: 999px; background: var(--bg-soft); overflow: hidden; }
.bar-fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, var(--brand-3), var(--brand-1)); min-width: 2px; }
.bar-num { color: var(--text-2); font-size: 14px; text-align: right; font-variant-numeric: tabular-nums; }

.status-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
.status-item { background: var(--bg-soft); border-radius: 12px; padding: 14px; display: flex; flex-direction: column; gap: 5px; }
.status-num { color: var(--text-1); font-size: 20px; font-weight: 700; }
.status-name { color: var(--text-3); font-size: 13px; }

.panel h2 { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
.panel-extra { font-size: 14px; font-weight: 700; color: var(--text-3); font-variant-numeric: tabular-nums; }
.sec-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.sec-item { background: var(--bg-soft); border-radius: 12px; padding: 14px; display: flex; flex-direction: column; gap: 5px; }
.sec-num { color: var(--text-1); font-size: 20px; font-weight: 700; font-variant-numeric: tabular-nums; }
.sec-name { color: var(--text-3); font-size: 13px; }

.trend { display: flex; align-items: flex-end; gap: 3px; height: 150px; }
.trend-col { flex: 1; display: flex; align-items: flex-end; height: 100%; }
.trend-bar { width: 100%; border-radius: 4px 4px 2px 2px; background: linear-gradient(180deg, var(--brand-1), var(--brand-3)); min-height: 3px; }

.node-list { margin: 0 0 12px; padding-left: 20px; color: var(--text-2); line-height: 1.9; }
.anal-note { margin: 0; color: var(--text-3); font-size: 13px; line-height: 1.7; }
.anal-note.edge { margin-top: 8px; }
.empty { color: var(--text-3); font-size: 14px; padding: 12px 0; }

@media (max-width: 900px) {
  .stat-grid { grid-template-columns: repeat(2, 1fr); }
  .anal-panels { grid-template-columns: 1fr; }
}
@media (max-width: 900px) {
  .sec-grid { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width: 560px) {
  .analytics-wrap { margin: 28px auto 44px; padding: 0 16px; }
  .anal-head h1 { font-size: 25px; }
  .node-grid { grid-template-columns: 1fr; }
  .stat-grid { grid-template-columns: 1fr 1fr; gap: 10px; }
  .sec-grid { grid-template-columns: repeat(2, 1fr); gap: 10px; }
  .bar-row { grid-template-columns: 92px 1fr 48px; gap: 9px; }
}
</style>
