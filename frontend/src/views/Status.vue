<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from '../i18n'

const { t, lang } = useI18n()
const prefix = computed(() => (lang.value === 'zh' ? '' : '/' + lang.value))
const data = ref(null)
const loading = ref(false)
const failed = ref(false)
let timer = null

async function load() {
  if (loading.value) return
  loading.value = true
  try {
    const r = await fetch('/api/status', { cache: 'no-store' })
    if (!r.ok) throw new Error('HTTP ' + r.status)
    data.value = await r.json()
    failed.value = false
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

const overall = computed(() => data.value?.overall || 'unknown')
const overallLabel = computed(() => t.value.status.overall[overall.value] || t.value.status.overall.unknown)
const overallDesc = computed(() => t.value.status.overallDesc[overall.value] || t.value.status.overallDesc.unknown)

function nodeName(n) {
  return t.value.status.nodeNames[n.id] || n.name || n.id
}
function svcName(s) {
  return t.value.status.svcNames[s.id] || s.name || s.id
}
function nodeStateText(s) {
  return t.value.status.nodeState[s] || t.value.status.nodeState.unknown
}
function svcStateText(s) {
  return t.value.status.svcState[s] || t.value.status.svcState.unknown
}
function fmtTime(ts) {
  if (!ts) return '—'
  try {
    return new Date(ts).toLocaleString(lang.value === 'zh' ? 'zh-CN' : lang.value, {
      month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
    })
  } catch {
    return new Date(ts).toISOString()
  }
}
function sparkHeight(ms) {
  if (ms == null) return 20
  return Math.max(16, Math.min(100, 22 + (Number(ms) / 18)))
}

onMounted(() => {
  load()
  timer = setInterval(load, 30000)
})
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <div class="status-wrap">
    <div class="st-head">
      <div>
        <h1>{{ t.status.title }}</h1>
        <p class="st-sub">{{ t.status.subtitle }}</p>
      </div>
      <div class="st-head-actions">
        <span v-if="data" class="st-updated">{{ t.status.updated }} {{ fmtTime(data.generatedAt) }}</span>
        <button type="button" class="st-refresh" :disabled="loading" @click="load">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="15" height="15" aria-hidden="true">
            <path d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6" />
          </svg>
          {{ loading ? t.status.loading : t.status.refresh }}
        </button>
      </div>
    </div>

    <div v-if="data?.maintenance?.enabled" class="st-maint">
      <strong>{{ t.status.maintenance }}</strong>
      <span>{{ data.maintenance.message }}</span>
    </div>

    <section class="st-banner" :class="overall">
      <span class="st-pulse" aria-hidden="true"></span>
      <div>
        <h2>{{ overallLabel }}</h2>
        <p>{{ overallDesc }} · {{ t.status.autoNote }}</p>
      </div>
    </section>

    <div v-if="!data" class="st-empty">{{ failed ? t.status.loadFail : t.status.loading }}</div>
    <p v-else-if="failed" class="st-warn">{{ t.status.loadFail }}</p>

    <template v-if="data">
      <section class="st-panel">
        <h2>{{ t.status.nodeTitle }}</h2>
        <div class="st-nodes">
          <article v-for="n in data.nodes" :key="n.id" class="st-node" :class="n.status">
            <div class="st-node-head">
              <span class="st-node-name">{{ nodeName(n) }}</span>
              <span class="st-badge" :class="n.status">
                <span class="st-dot" aria-hidden="true"></span>{{ nodeStateText(n.status) }}
              </span>
            </div>
            <div class="st-node-metrics">
              <div class="st-metric">
                <span>{{ t.status.latency }}</span>
                <strong>{{ n.latencyMs != null ? n.latencyMs + ' ms' : '—' }}</strong>
              </div>
              <div class="st-metric">
                <span>{{ t.status.availability }}</span>
                <strong>{{ n.availability != null ? n.availability + '%' : '—' }}</strong>
              </div>
            </div>
            <div v-if="n.samples?.length" class="st-spark" :aria-label="t.status.samples">
              <span
                v-for="(s, i) in n.samples"
                :key="i"
                class="st-spark-bar"
                :class="{ bad: !s.ok }"
                :style="{ height: sparkHeight(s.ms) + '%' }"
                :title="(s.ms != null ? s.ms + ' ms' : s.ok ? 'OK' : 'FAIL') + ' · ' + fmtTime(s.t)"
              ></span>
            </div>
            <div v-else class="st-node-foot">{{ t.status.noData }}</div>
            <div class="st-node-foot">{{ t.status.lastCheck }}: {{ fmtTime(n.lastCheckAt) }}</div>
          </article>
        </div>
      </section>

      <section class="st-panel">
        <div class="st-panel-title">
          <h2>{{ t.status.services }}</h2>
          <span>{{ t.status.servicesNote }}</span>
        </div>
        <div class="st-services">
          <div v-for="s in data.services" :key="s.id" class="st-svc" :class="s.status">
            <span class="st-dot" aria-hidden="true"></span>
            <div class="st-svc-info">
              <strong>{{ svcName(s) }}</strong>
              <span>{{ svcStateText(s.status) }}</span>
            </div>
            <span class="st-svc-lat">{{ s.latencyMs != null ? s.latencyMs + ' ms' : '—' }}</span>
          </div>
        </div>
      </section>

      <section class="st-panel">
        <h2>{{ t.status.events }}</h2>
        <p v-if="!data.events?.length" class="st-empty sm">{{ t.status.eventsEmpty }}</p>
        <ul v-else class="st-events">
          <li v-for="(e, i) in data.events.slice(0, 10)" :key="e.t + '-' + e.nodeId + '-' + i">
            <span class="st-dot" :class="e.type === 'up' ? 'up' : 'down'" aria-hidden="true"></span>
            <span class="st-ev-title">{{ e.type === 'up' ? t.status.eventUp : t.status.eventDown }} · {{ e.nodeId === 'main' ? t.status.nodeNames.main : e.nodeId === 'edge' ? t.status.nodeNames.edge : e.nodeName }}</span>
            <span class="st-ev-time">{{ fmtTime(e.t) }}</span>
          </li>
        </ul>
      </section>

      <div class="st-links">
        <router-link :to="prefix + '/'">{{ t.status.backHome }}</router-link>
        <router-link :to="prefix + '/analytics'">{{ t.status.viewAnalytics }}</router-link>
        <router-link :to="prefix + '/docs'">{{ t.status.viewDocs }}</router-link>
      </div>
    </template>
  </div>
</template>

<style scoped>
.status-wrap { max-width: 960px; margin: 40px auto 64px; padding: 0 20px; }
.st-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; margin-bottom: 20px; flex-wrap: wrap; }
.st-head h1 { margin: 0 0 7px; font-size: 30px; color: var(--text-1); }
.st-sub { margin: 0; color: var(--text-3); font-size: 14px; line-height: 1.65; max-width: 560px; }
.st-head-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.st-updated { color: var(--text-3); font-size: 12.5px; }
.st-refresh { display: inline-flex; align-items: center; gap: 7px; cursor: pointer; background: var(--chip-bg); border: 1px solid var(--border); color: var(--text-1); border-radius: 999px; padding: 9px 15px; font-size: 13.5px; font-family: inherit; transition: .18s; }
.st-refresh:hover { background: var(--hover-bg); }
.st-refresh:disabled { opacity: .62; cursor: default; }
.st-maint { display: flex; flex-wrap: wrap; gap: 8px; padding: 12px 15px; margin-bottom: 14px; border-radius: 13px; border: 1px solid color-mix(in srgb, #d97706 40%, var(--card-border)); background: color-mix(in srgb, #d97706 10%, var(--card-bg)); color: var(--text-1); font-size: 13.5px; line-height: 1.6; }
.st-maint strong { color: #d97706; }
.st-banner { display: flex; align-items: center; gap: 16px; padding: 21px 22px; border-radius: 18px; background: var(--card-bg); border: 1px solid var(--card-border); margin-bottom: 16px; }
.st-banner h2 { margin: 0 0 5px; font-size: 19px; color: var(--text-1); }
.st-banner p { margin: 0; font-size: 13px; color: var(--text-3); line-height: 1.6; }
.st-pulse { width: 13px; height: 13px; border-radius: 50%; flex: none; background: #1a9d63; box-shadow: 0 0 0 0 rgba(26,157,99,.45); animation: st-pulse 2.2s infinite; }
.st-banner.degraded .st-pulse { background: #d97706; box-shadow: 0 0 0 0 rgba(217,119,6,.42); }
.st-banner.down .st-pulse { background: #e5484d; box-shadow: 0 0 0 0 rgba(229,72,77,.42); }
.st-banner.unknown .st-pulse { background: #9aa8b6; animation: none; }
@keyframes st-pulse { 70% { box-shadow: 0 0 0 10px rgba(26,157,99,0); } 100% { box-shadow: 0 0 0 0 rgba(26,157,99,0); } }
@media (prefers-reduced-motion: reduce) { .st-pulse { animation: none; } }
.st-panel { background: var(--card-bg); border: 1px solid var(--card-border); border-radius: 18px; padding: 20px; margin-bottom: 14px; }
.st-panel > h2 { margin: 0 0 15px; font-size: 16px; color: var(--text-1); }
.st-panel-title { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 15px; flex-wrap: wrap; }
.st-panel-title h2 { margin: 0; font-size: 16px; color: var(--text-1); }
.st-panel-title span { color: var(--text-3); font-size: 12.5px; }
.st-nodes { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.st-node { border: 1px solid var(--border); border-radius: 15px; padding: 16px; background: var(--bg-soft); }
.st-node.down { border-color: color-mix(in srgb, #e5484d 42%, var(--border)); }
.st-node-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 14px; }
.st-node-name { font-size: 14.5px; font-weight: 700; color: var(--text-1); }
.st-badge { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; color: var(--text-2); padding: 4px 9px; border-radius: 999px; background: var(--chip-bg); border: 1px solid var(--border); }
.st-dot { width: 8px; height: 8px; border-radius: 50%; flex: none; background: #9aa8b6; }
.st-dot.up, .st-badge.up .st-dot, .st-svc.up .st-dot { background: #1a9d63; box-shadow: 0 0 0 3px rgba(26,157,99,.14); }
.st-dot.down, .st-badge.down .st-dot, .st-svc.down .st-dot { background: #e5484d; box-shadow: 0 0 0 3px rgba(229,72,77,.14); }
.st-node-metrics { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin-bottom: 14px; }
.st-metric { display: flex; flex-direction: column; gap: 4px; }
.st-metric span { color: var(--text-3); font-size: 12.5px; }
.st-metric strong { color: var(--text-1); font-size: 20px; font-variant-numeric: tabular-nums; }
.st-spark { display: flex; align-items: flex-end; gap: 3px; height: 46px; margin: 2px 0 10px; }
.st-spark-bar { flex: 1; min-width: 3px; border-radius: 3px 3px 1px 1px; background: linear-gradient(180deg, var(--brand-2), var(--brand-1)); opacity: .8; }
.st-spark-bar.bad { background: #e5484d; }
.st-node-foot { color: var(--text-3); font-size: 12px; line-height: 1.5; }
.st-services { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 10px; }
.st-svc { display: flex; align-items: center; gap: 10px; border: 1px solid var(--border); border-radius: 12px; padding: 11px 12px; background: var(--bg-soft); }
.st-svc-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.st-svc-info strong { font-size: 13px; color: var(--text-1); white-space: nowrap; }
.st-svc-info span { font-size: 12px; color: var(--text-3); }
.st-svc-lat { margin-left: auto; font-size: 12px; color: var(--text-2); white-space: nowrap; }
.st-events { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 9px; }
.st-events li { display: flex; align-items: center; gap: 9px; font-size: 13px; color: var(--text-2); }
.st-ev-title { color: var(--text-1); }
.st-ev-time { margin-left: auto; color: var(--text-3); font-size: 12px; white-space: nowrap; }
.st-empty { padding: 24px 0; text-align: center; color: var(--text-3); font-size: 14px; }
.st-empty.sm { padding: 8px 0; text-align: left; }
.st-warn { margin: 0 0 14px; padding: 10px 13px; border-radius: 11px; background: color-mix(in srgb, #d97706 10%, var(--card-bg)); color: #d97706; font-size: 13px; }
.st-links { display: flex; gap: 16px; flex-wrap: wrap; padding: 4px 2px; font-size: 13.5px; }
@media (max-width: 720px) {
  .status-wrap { margin: 24px auto 44px; padding: 0 14px; }
  .st-head h1 { font-size: 25px; }
  .st-nodes { grid-template-columns: 1fr; }
  .st-banner { padding: 17px 16px; }
  .st-panel { padding: 16px; }
}
</style>
