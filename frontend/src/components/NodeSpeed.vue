<script setup>
import { computed } from 'vue'
import { useI18n } from '../i18n'
import { useProxyNode } from '../composables/useProxyNode'
import { useSpeedTest } from '../composables/useSpeedTest'
import AppIcon from './AppIcon.vue'

const { lang, t } = useI18n()
const { NODES, nodeId, setNode } = useProxyNode()
const { results, running, runAll } = useSpeedTest()

const hasResult = computed(() =>
  NODES.some((n) => results.value[n.id] && results.value[n.id].state !== 'idle'),
)

function label(node) {
  return node.label[lang.value] || node.label.en
}
function r(id) {
  return results.value[id] || { state: 'idle', ping: null, mbps: null }
}
function valueClass(id) {
  const s = r(id).state
  return {
    'is-testing': s === 'ping' || s === 'download',
    'is-error': s === 'error',
    'is-good': s === 'done',
  }
}
</script>

<template>
  <section class="speed-panel">
    <div class="speed-head">
      <div class="speed-title">
        <AppIcon name="gauge" class="ico ns-title-ico ico-pulse" />
        <h2>{{ t.speed.title }}</h2>
      </div>
      <button class="speed-run" type="button" :disabled="running" @click="runAll">
        <span v-if="running" class="speed-spinner" aria-hidden="true"></span>
        <AppIcon v-else name="bolt" class="ico speed-run-ico" />
        {{ running ? t.speed.running : hasResult ? t.speed.rerun : t.speed.run }}
      </button>
    </div>

    <div class="speed-grid">
      <button
        v-for="node in NODES"
        :key="node.id"
        type="button"
        class="speed-node"
        :class="{ active: nodeId === node.id }"
        :aria-pressed="nodeId === node.id"
        @click="setNode(node.id)"
      >
        <div class="sn-top">
          <span class="sn-name"><AppIcon :name="node.id === 'edge' ? 'cloudflare' : 'server'" class="ico sn-node-ico" :class="node.id === 'edge' ? 'ic-cloudflare' : 'ic-server'" />{{ label(node) }}</span>
          <span v-if="nodeId === node.id" class="sn-current">{{ t.speed.current }}</span>
        </div>
        <div class="sn-metrics">
          <div class="metric">
            <span class="m-label">{{ t.speed.ping }}</span>
            <span class="m-value" :class="valueClass(node.id)">
              <template v-if="r(node.id).ping != null">{{ r(node.id).ping }}<i>ms</i></template>
              <template v-else-if="r(node.id).state === 'error'">—</template>
              <template v-else-if="r(node.id).state === 'ping'">
                <span class="dot-pulse">…</span>
              </template>
              <template v-else>—</template>
            </span>
          </div>
          <div class="metric">
            <span class="m-label">{{ t.speed.download }}</span>
            <span class="m-value strong" :class="valueClass(node.id)">
              <template v-if="r(node.id).mbps != null">{{ r(node.id).mbps }}<i>Mbps</i></template>
              <template v-else-if="r(node.id).state === 'download'">{{ t.speed.testing }}</template>
              <template v-else-if="r(node.id).state === 'ping'">{{ t.speed.waiting }}</template>
              <template v-else-if="r(node.id).state === 'error'">{{ t.speed.fail }}</template>
              <template v-else>—</template>
            </span>
          </div>
        </div>
      </button>
    </div>

    <p class="speed-note">{{ t.speed.note }}</p>
  </section>
</template>

<style scoped>
.speed-panel {
  max-width: 860px;
  margin: 22px auto 0;
  padding: 18px 20px 14px;
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 20px;
}
.speed-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.speed-title { display: flex; align-items: center; gap: 8px; color: var(--brand-1); }
.speed-title h2 { font-size: 15.5px; color: var(--text-1); margin: 0; font-weight: 700; }
.ns-title-ico { font-size: 17px; color: var(--brand-1); }
.sn-node-ico { font-size: 15px; }
.speed-run {
  display: inline-flex; align-items: center; gap: 7px; flex: none;
  border: 1px solid var(--brand-3); background: var(--brand-3); color: #fff;
  font-size: 14px; line-height: 1; padding: 9px 15px; border-radius: 999px;
  cursor: pointer; transition: opacity .18s, transform .18s;
}
.speed-run:hover:not(:disabled) { opacity: .9; }
.speed-run-ico { font-size: 14px; }
.speed-run:active:not(:disabled) { transform: scale(.97); }
.speed-run:disabled { opacity: .65; cursor: default; }
.speed-spinner {
  width: 12px; height: 12px; border-radius: 50%;
  border: 2px solid rgba(255,255,255,.45); border-top-color: #fff;
  animation: speed-spin .7s linear infinite;
}
@keyframes speed-spin { to { transform: rotate(360deg); } }

.speed-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
.speed-node {
  text-align: left; width: 100%; cursor: pointer;
  background: transparent; border: 1px solid var(--card-border); border-radius: 14px;
  padding: 13px 15px; color: var(--text-1); transition: border-color .18s, background .18s;
}
.speed-node:hover { background: var(--hover-bg); }
.speed-node.active { border-color: var(--brand-3); box-shadow: 0 0 0 1px var(--brand-3) inset; }
.sn-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
.sn-name { display: inline-flex; align-items: center; gap: 7px; font-size: 14px; font-weight: 700; }
.sn-current {
  font-size: 12px; color: var(--brand-1); border: 1px solid var(--brand-3);
  border-radius: 999px; padding: 2px 8px; white-space: nowrap;
}
.sn-metrics { display: flex; gap: 26px; }
.metric { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.m-label { font-size: 13px; color: var(--text-2); }
.m-value { font-size: 17px; font-weight: 700; font-variant-numeric: tabular-nums; }
.m-value i { font-style: normal; font-size: 13px; font-weight: 400; color: var(--text-2); margin-left: 3px; }
.m-value.strong.is-good { color: #34d399; }
.m-value.is-error { color: #f07178; font-size: 14px; }
.m-value.is-testing { color: var(--brand-1); }
.dot-pulse { animation: speed-blink 1.1s ease-in-out infinite; }
@keyframes speed-blink { 50% { opacity: .35; } }
.speed-note { margin: 12px 2px 2px; font-size: 13px; line-height: 1.6; color: var(--text-2); }

@media (max-width: 560px) {
  .speed-grid { grid-template-columns: 1fr; }
  .sn-metrics { gap: 20px; }
}
</style>
