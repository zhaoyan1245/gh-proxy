<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '../i18n'
import { useCopy } from '../composables/useCopy'
import { useProxyNode } from '../composables/useProxyNode'
import AppIcon from './AppIcon.vue'

const { t } = useI18n()
const { nodeUrl } = useProxyNode()
const input = ref('')
const mode = ref('pull')
const { copiedKey, copy } = useCopy()

function parseImage(raw) {
  let s = (raw || '').trim().toLowerCase()
  if (!s) return null
  let reg = 'docker', rest = s
  if (s.startsWith('ghcr.io/')) { reg = 'ghcr'; rest = s.slice('ghcr.io/'.length) }
  else if (s.startsWith('gcr.io/')) { reg = 'gcr'; rest = s.slice('gcr.io/'.length) }
  else if (s.startsWith('quay.io/')) { reg = 'quay'; rest = s.slice('quay.io/'.length) }
  // Docker Hub 官方镜像无命名空间，registry API 需 library/ 前缀
  if (reg === 'docker' && rest && !rest.includes('/')) rest = 'library/' + rest
  return { reg, rest }
}

const parsed = computed(() => parseImage(input.value))
const proxyRef = computed(() => {
  const p = parsed.value
  return p ? `${nodeUrl.value}/v2/${p.reg}/${p.rest}` : ''
})

const commands = computed(() => ({
  pull: proxyRef.value ? `docker pull ${proxyRef.value}` : '',
  podman: proxyRef.value ? `podman pull ${proxyRef.value}` : '',
  raw: proxyRef.value,
}))

const tabs = computed(() => [
  { k: 'pull', label: t.value.dconv.tabs.pull },
  { k: 'podman', label: t.value.dconv.tabs.podman },
  { k: 'raw', label: t.value.dconv.tabs.raw },
])

const current = computed(() => commands.value[mode.value])

function fill(v) { input.value = v }
</script>

<template>
  <div class="dc">
    <input
      class="dc-input"
      v-model="input"
      :placeholder="t.dconv.placeholder"
      spellcheck="false"
      autocomplete="off"
    />
    <div class="dc-tabs">
      <button v-for="tab in tabs" :key="tab.k" :class="{ on: mode === tab.k }" @click="mode = tab.k">
        <AppIcon v-if="tab.k === 'pull'" name="docker" class="ico dc-tab-ico ic-docker" />{{ tab.label }}
      </button>
    </div>
    <div class="dc-out">
      <code>{{ current || t.dconv.empty }}</code>
      <button class="dc-copy" :disabled="!current" @click="copy(current, 'cmd')">
        {{ copiedKey === 'cmd' ? t.dconv.copied : t.dconv.copy }}
      </button>
    </div>
    <div class="dc-examples">
      <span class="dc-ex-label">{{ t.dconv.examplesLabel }}</span>
      <button v-for="ex in t.dconv.examples" :key="ex.label" @click="fill(ex.url)">{{ ex.label }}</button>
    </div>
  </div>
</template>

<style scoped>
.dc {
  background: var(--card-bg); border: 1px solid var(--card-border); border-radius: 18px;
  padding: 20px; margin-bottom: 28px;
}
.dc-input {
  width: 100%; background: var(--input-bg); border: 1px solid var(--input-border);
  border-radius: 12px; color: var(--text-1); padding: 12px 14px; font-size: 14px;
  outline: none; font-family: inherit;
}
.dc-input:focus { border-color: var(--brand-2); background: var(--code-bg); }
.dc-input::placeholder { color: var(--text-3); }
.dc-tabs { display: flex; gap: 8px; flex-wrap: wrap; margin: 14px 0 12px; }
.dc-tabs button {
  display: inline-flex; align-items: center; gap: 6px;
  font: inherit; font-size: 14px; padding: 8px 13px; border-radius: 14px; cursor: pointer;
  border: 1px solid transparent; background: var(--chip-bg); color: var(--text-2); transition: .18s;
}
.dc-tab-ico { font-size: 14px; }
.dc-tabs button.on { color: var(--text-1); background: var(--active-bg); border-color: var(--brand-3); }
.dc-out {
  display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
  background: var(--pre-bg); border: 1px solid var(--code-border); border-radius: 12px; padding: 12px 14px;
}
.dc-out code { flex: 1; min-width: 220px; font-size: 14px; color: var(--text-1); word-break: break-all; }
.dc-copy {
  background: var(--chip-bg); border: 1px solid var(--border); color: var(--text-1);
  border-radius: 10px; padding: 8px 13px; font-size: 13px; cursor: pointer; white-space: nowrap; transition: .18s;
}
.dc-copy:hover:not(:disabled) { background: var(--hover-bg); }
.dc-copy:disabled { opacity: .5; cursor: not-allowed; }
.dc-examples { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 12px; }
.dc-ex-label { font-size: 13px; color: var(--text-3); }
.dc-examples button {
  font: inherit; font-size: 13px; padding: 6px 12px; border-radius: 999px; cursor: pointer;
  background: var(--chip-bg); border: 1px solid var(--border); color: var(--text-2); transition: .18s;
}
.dc-examples button:hover { background: var(--hover-bg); color: var(--text-1); }
@media (max-width: 600px) {
  .dc { padding: 16px; }
  .dc-out { flex-direction: column; align-items: stretch; }
}
</style>
