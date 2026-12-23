<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '../i18n'
import { useCopy } from '../composables/useCopy'
import AppIcon from '../components/AppIcon.vue'

const { t } = useI18n()
const link = ref('')
const sheet = ref('')
const raw = ref(false)
const loading = ref(false)
const error = ref('')
const data = ref(null)
const { copiedKey, copy } = useCopy()

function extractId(v) {
  const s = (v || '').trim()
  const m = s.match(/\/d\/([\w-]+)/)
  return m ? m[1] : s
}

const id = computed(() => extractId(link.value))

const apiUrl = computed(() => {
  if (!id.value) return ''
  const q = new URLSearchParams({ id: id.value })
  if (sheet.value.trim()) q.set('sheet', sheet.value.trim())
  if (raw.value) q.set('raw', '1')
  // Sheets 解析为主站后端能力，边缘节点不提供；始终走当前站点 origin
  return `${location.origin}/api/sheets?${q.toString()}`
})

async function load() {
  if (!id.value) { error.value = t.value.sheet.errorEmpty; data.value = null; return }
  loading.value = true
  error.value = ''
  data.value = null
  try {
    const r = await fetch(apiUrl.value)
    const j = await r.json()
    if (!r.ok) throw new Error(j.error || ('http_' + r.status))
    data.value = j
  } catch (e) {
    error.value = String(e.message || e)
  } finally {
    loading.value = false
  }
}

const rows = computed(() => (data.value && Array.isArray(data.value.rows)) ? data.value.rows : [])
const columns = computed(() => (data.value && Array.isArray(data.value.columns)) ? data.value.columns : [])
</script>

<template>
  <div class="doc-main os-page">
    <div class="doc-head">
      <h1><AppIcon name="sheets" class="ico title-ico ic-sheets" />{{ t.sheet.title }}</h1>
      <p class="os-sub">{{ t.sheet.subtitle }}</p>
    </div>

    <div class="os-card">
      <div class="os-field">
        <label>{{ t.sheet.idLabel }}</label>
        <input v-model="link" :placeholder="t.sheet.idPlaceholder" spellcheck="false" autocomplete="off" />
      </div>
      <div class="os-row">
        <div class="os-field grow">
          <label>{{ t.sheet.sheetLabel }}</label>
          <input v-model="sheet" :placeholder="t.sheet.sheetPlaceholder" spellcheck="false" autocomplete="off" />
        </div>
        <label class="os-toggle">
          <input type="checkbox" v-model="raw" />
          <span>{{ t.sheet.rawLabel }}</span>
        </label>
      </div>

      <button class="os-go" @click="load" :disabled="loading">{{ loading ? t.sheet.loading : t.sheet.go }}</button>

      <div class="os-api" v-if="apiUrl">
        <code>{{ apiUrl }}</code>
        <button class="os-copy" @click="copy(apiUrl, 'api')">
          {{ copiedKey === 'api' ? t.sheet.copied : t.sheet.copy }}
        </button>
      </div>

      <div class="os-state" v-if="error">{{ t.sheet.error }}: {{ error }}</div>

      <div class="os-preview" v-if="data">
        <table v-if="rows.length">
          <thead>
            <tr><th v-for="c in columns" :key="c">{{ c }}</th></tr>
          </thead>
          <tbody>
            <tr v-for="(row, i) in rows" :key="i">
              <td v-for="c in columns" :key="c">{{ row[c] ?? '' }}</td>
            </tr>
          </tbody>
        </table>
        <p class="os-count" v-else>{{ t.sheet.empty }}</p>
      </div>
    </div>

    <section class="os-steps">
      <h2>{{ t.sheet.stepsTitle }}</h2>
      <ol>
        <li v-for="(s, i) in t.sheet.steps" :key="i">{{ s }}</li>
      </ol>
    </section>
  </div>
</template>

<style scoped>
.os-page { max-width: 860px; margin: 40px auto 60px; padding: 0 20px; }
.doc-head h1 { margin: 0 0 10px; font-size: 30px; color: var(--text-1); }
.os-sub { color: var(--text-2); line-height: 1.8; margin: 0 0 26px; }
.os-card { background: var(--card-bg); border: 1px solid var(--card-border); border-radius: 18px; padding: 20px; }
.os-field { margin-bottom: 14px; }
.os-field label { display: block; font-size: 14px; color: var(--text-3); margin-bottom: 6px; }
.os-field input {
  width: 100%; background: var(--input-bg); border: 1px solid var(--input-border); border-radius: 12px;
  color: var(--text-1); padding: 12px 14px; font-size: 14px; outline: none; font-family: inherit;
}
.os-field input:focus { border-color: var(--brand-2); background: var(--code-bg); }
.os-row { display: flex; gap: 16px; align-items: flex-end; flex-wrap: wrap; }
.os-row .grow { flex: 1; min-width: 220px; }
.os-toggle { display: flex; align-items: center; gap: 8px; color: var(--text-2); font-size: 14px; padding-bottom: 12px; cursor: pointer; }
.os-toggle input { accent-color: var(--brand-1); width: 16px; height: 16px; }
.os-go {
  background: linear-gradient(140deg, var(--brand-3), var(--brand-1)); color: #fff; border: none;
  border-radius: 12px; padding: 11px 20px; font-size: 14px; cursor: pointer; transition: .18s;
}
.os-go:hover:not(:disabled) { filter: brightness(1.08); }
.os-go:disabled { opacity: .6; cursor: not-allowed; }
.os-api {
  display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-top: 16px;
  background: var(--pre-bg); border: 1px solid var(--code-border); border-radius: 12px; padding: 12px 14px;
}
.os-api code { flex: 1; min-width: 220px; font-size: 13px; color: var(--brand-1); word-break: break-all; }
.os-copy {
  background: var(--chip-bg); border: 1px solid var(--border); color: var(--text-1);
  border-radius: 10px; padding: 8px 13px; font-size: 13px; cursor: pointer; white-space: nowrap;
}
.os-copy:hover { background: var(--hover-bg); }
.os-state { margin-top: 14px; padding: 12px 14px; border-radius: 12px; background: rgba(255, 91, 91, .12); color: #ffb3b3; font-size: 14px; }
.os-preview { margin-top: 16px; overflow-x: auto; }
.os-preview table { width: 100%; border-collapse: collapse; font-size: 14px; }
.os-preview th { background: var(--th-bg); color: var(--text-1); text-align: left; padding: 10px 12px; border-bottom: 1px solid var(--divider); }
.os-preview td { padding: 10px 12px; border-bottom: 1px solid var(--divider); color: var(--text-2); }
.os-count { color: var(--text-3); font-size: 14px; }
.os-steps { margin-top: 28px; }
.os-steps h2 { font-size: 19px; margin: 0 0 10px; color: var(--text-1); }
.os-steps ol { color: var(--text-2); line-height: 1.9; padding-left: 20px; margin: 0; }
.os-steps li { margin-bottom: 8px; }
@media (max-width: 600px) {
  .os-page { margin: 28px auto 44px; padding: 0 16px; }
  .doc-head h1 { font-size: 25px; }
  .os-api { flex-direction: column; align-items: stretch; }
}
</style>
