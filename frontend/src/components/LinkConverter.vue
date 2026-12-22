<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '../i18n'
import { useCopy } from '../composables/useCopy'
import { useProxyNode } from '../composables/useProxyNode'

const { t } = useI18n()
const { nodeUrl } = useProxyNode()
const input = ref('')
const mode = ref('direct')
const { copiedKey, copy } = useCopy()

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
  clone: proxied.value ? `git clone ${proxied.value}` : '',
  wget: proxied.value ? `wget -c "${proxied.value}"` : '',
  curl: proxied.value ? `curl -L -C - -O "${proxied.value}"` : '',
}))

const tabs = computed(() => [
  { k: 'direct', label: t.value.converter.tabs.direct },
  { k: 'clone', label: t.value.converter.tabs.clone },
  { k: 'wget', label: t.value.converter.tabs.wget },
  { k: 'curl', label: t.value.converter.tabs.curl },
])

const current = computed(() => commands.value[mode.value])

function fill(url) {
  input.value = url
}
</script>

<template>
  <section class="lc">
    <div class="lc-card">
      <div class="lc-head">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="20" height="20">
          <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
          <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
        </svg>
        <h2>{{ t.converter.title }}</h2>
      </div>

      <input
        class="lc-input"
        v-model="input"
        :placeholder="t.converter.placeholder"
        spellcheck="false"
        autocomplete="off"
      />

      <div class="lc-tabs">
        <button
          v-for="tab in tabs"
          :key="tab.k"
          :class="{ on: mode === tab.k }"
          @click="mode = tab.k"
        >{{ tab.label }}</button>
      </div>

      <div class="lc-out">
        <code>{{ current || t.converter.empty }}</code>
        <button class="lc-copy" :disabled="!current" @click="copy(current, 'cmd')">
          {{ copiedKey === 'cmd' ? t.converter.copied : t.converter.copy }}
        </button>
      </div>

      <div class="lc-examples">
        <span class="lc-ex-label">{{ t.converter.examplesLabel }}</span>
        <button v-for="ex in t.converter.examples" :key="ex.label" @click="fill(ex.url)">{{ ex.label }}</button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.lc { margin: 24px auto 0; max-width: 860px; }
.lc-card {
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 24px;
  padding: 24px 26px;
  box-shadow: var(--card-shadow);
  backdrop-filter: blur(18px) saturate(150%);
  -webkit-backdrop-filter: blur(18px) saturate(150%);
}
.lc-head { display: flex; align-items: center; gap: 10px; color: var(--brand-1); margin-bottom: 16px; }
.lc-head h2 { font-size: 18px; color: var(--text-1); margin: 0; }
.lc-input {
  width: 100%; background: var(--input-bg); border: 1px solid var(--input-border);
  border-radius: 12px; color: var(--text-1); padding: 13px 15px; font-size: 14px;
  outline: none; font-family: inherit; transition: border-color .18s, background .18s;
}
.lc-input:focus { border-color: var(--brand-2); background: var(--code-bg); }
.lc-input::placeholder { color: var(--text-3); }
.lc-tabs { display: flex; gap: 8px; flex-wrap: wrap; margin: 16px 0 14px; }
.lc-tabs button {
  font: inherit; font-size: 13px; padding: 8px 14px; border-radius: 14px; cursor: pointer;
  border: 1px solid transparent; background: var(--chip-bg); color: var(--text-2); transition: .18s;
}
.lc-tabs button.on { color: var(--text-1); background: var(--active-bg); border-color: var(--brand-3); }
.lc-out {
  display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
  background: var(--pre-bg); border: 1px solid var(--code-border); border-radius: 12px;
  padding: 13px 15px;
}
.lc-out code { flex: 1; min-width: 220px; font-size: 13px; color: var(--text-1); word-break: break-all; }
.lc-copy {
  background: var(--chip-bg); border: 1px solid var(--border); color: var(--text-1);
  border-radius: 10px; padding: 8px 13px; font-size: 12.5px; cursor: pointer; transition: .18s; white-space: nowrap;
}
.lc-copy:hover:not(:disabled) { background: var(--hover-bg); }
.lc-copy:disabled { opacity: .5; cursor: not-allowed; }
.lc-examples { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 14px; }
.lc-ex-label { font-size: 12.5px; color: var(--text-3); }
.lc-examples button {
  font: inherit; font-size: 12.5px; padding: 6px 12px; border-radius: 999px; cursor: pointer;
  background: var(--chip-bg); border: 1px solid var(--border); color: var(--text-2); transition: .18s;
}
.lc-examples button:hover { background: var(--hover-bg); color: var(--text-1); }

@media (max-width: 600px) {
  .lc-card { padding: 18px 16px; border-radius: 18px; }
  .lc-out { flex-direction: column; align-items: stretch; }
}
</style>
