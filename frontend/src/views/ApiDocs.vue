<script setup>
import { computed } from 'vue'
import { useI18n } from '../i18n'
import { SITE_URL } from '../config'
import AppIcon from '../components/AppIcon.vue'
import { useCopy } from '../composables/useCopy'

const { t } = useI18n()
const { copiedKey, copy } = useCopy()
const doc = computed(() => t.value.apiDocs)
</script>

<template>
  <div class="doc-main api-page">
    <div class="doc-head">
      <h1><AppIcon name="code" class="ico title-ico ic-code" />{{ doc.title }}</h1>
    </div>
    <p class="api-sub">{{ doc.subtitle }}</p>

    <div class="mirror-card">
      <span class="mirror-label">{{ doc.baseLabel }}</span>
      <div class="mirror-row">
        <code class="mirror-url">{{ SITE_URL }}</code>
        <button class="copy-btn" @click="copy(SITE_URL, 'base')">
          {{ copiedKey === 'base' ? doc.copied : doc.copy }}
        </button>
      </div>
    </div>

    <section class="api-notes">
      <h2>{{ doc.notesTitle }}</h2>
      <ul>
        <li v-for="(n, i) in doc.notes" :key="i">{{ n }}</li>
      </ul>
    </section>

    <section v-for="sec in doc.sections" :key="sec.id" class="api-section">
      <h2><AppIcon :name="sec.icon" class="ico sec-ico" />{{ sec.title }}</h2>
      <p class="api-sec-desc">{{ sec.desc }}</p>
      <div class="api-cards">
        <article v-for="(it, idx) in sec.items" :key="sec.id + idx" class="api-card">
          <div class="api-card-head">
            <span class="api-method" :class="'m-' + it.method.toLowerCase()">{{ it.method }}</span>
            <code class="api-path">{{ it.path }}</code>
            <button class="copy-mini" :title="doc.copy" @click="copy(it.path, 'p-' + sec.id + idx)">
              {{ copiedKey === 'p-' + sec.id + idx ? doc.copied : doc.copy }}
            </button>
          </div>
          <h3>{{ it.title }}</h3>
          <p class="api-desc">{{ it.desc }}</p>
          <div v-if="it.params && it.params.length" class="api-params">
            <div class="api-params-title">{{ doc.paramsLabel }}</div>
            <table>
              <tbody>
                <tr v-for="(p, pi) in it.params" :key="pi">
                  <td>
                    <code>{{ p[0] }}</code>
                  </td>
                  <td>{{ p[1] }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="code-block api-code">
            <div class="api-code-label">{{ doc.exampleLabel }}</div>
            <pre><code>{{ it.code }}</code></pre>
            <button class="copy-btn" @click="copy(it.code, 'c-' + sec.id + idx)">
              {{ copiedKey === 'c-' + sec.id + idx ? doc.copied : doc.copy }}
            </button>
          </div>
        </article>
      </div>
    </section>
  </div>
</template>

<style scoped>
.api-page {
  max-width: 920px;
  margin: 40px auto 60px;
  padding: 0 20px;
}
.api-sub {
  color: var(--text-2);
  line-height: 1.8;
  margin: 0 0 26px;
  font-size: 14.5px;
}

/* 站点根地址卡片：与 Docker / NPM 等页面保持同一套视觉 */
.mirror-card {
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: var(--radius-l);
  padding: 18px 20px;
  margin-bottom: 30px;
}
.mirror-label {
  display: block;
  font-size: 14px;
  color: var(--text-3);
  margin-bottom: 10px;
  letter-spacing: 0.03em;
}
.mirror-row {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.mirror-url {
  flex: 1;
  min-width: 220px;
  font-size: 17px;
  color: var(--brand-1);
  background: var(--pre-bg);
  border: 1px solid var(--code-border);
  padding: 10px 14px;
  border-radius: 10px;
  word-break: break-all;
}
.copy-btn {
  align-self: flex-start;
  background: var(--chip-bg);
  border: 1px solid var(--border);
  color: var(--text-1);
  border-radius: 10px;
  padding: 8px 13px;
  font-size: 13px;
  cursor: pointer;
  margin-top: 10px;
  transition: 0.18s;
}
.copy-btn:hover {
  background: var(--hover-bg);
}
.api-notes {
  margin: 22px 0 30px;
  padding: 16px 20px;
  border-radius: var(--radius-l);
  background: var(--card-bg);
  border: 1px solid var(--card-border);
}
.api-notes h2 {
  margin: 0 0 8px;
  font-size: 17px;
  color: var(--text-1);
}
.api-notes ul {
  margin: 0;
  padding-left: 20px;
  color: var(--text-2);
  font-size: 14px;
  line-height: 1.85;
}

.api-section {
  margin-top: 34px;
}
.api-section > h2 {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 6px;
  font-size: 21px;
  color: var(--text-1);
}
.sec-ico {
  color: var(--brand-2);
}
.api-sec-desc {
  color: var(--text-2);
  font-size: 14px;
  line-height: 1.75;
  margin: 0 0 14px;
}
.api-cards {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.api-card {
  padding: 16px 18px;
  border-radius: var(--radius-l);
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  box-shadow: var(--card-shadow);
}
.api-card-head {
  display: flex;
  align-items: center;
  gap: 9px;
  flex-wrap: wrap;
}
.api-method {
  flex: none;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.03em;
  color: #fff;
  background: #2563eb;
}
.api-method.m-post {
  background: #059669;
}
.api-path {
  flex: 1;
  min-width: 0;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 13px;
  color: var(--text-1);
  overflow-wrap: anywhere;
}
.copy-mini {
  flex: none;
  border: 1px solid var(--divider);
  background: var(--bg-soft);
  color: var(--text-2);
  border-radius: 999px;
  padding: 3px 10px;
  font-size: 13px;
  cursor: pointer;
}
.copy-mini:hover {
  color: var(--brand-1);
  border-color: var(--brand-3);
}
.api-card h3 {
  margin: 10px 0 4px;
  font-size: 15.5px;
  color: var(--text-1);
}
.api-desc {
  margin: 0;
  color: var(--text-2);
  font-size: 14px;
  line-height: 1.75;
}

.api-params {
  margin-top: 10px;
  border: 1px solid var(--divider);
  border-radius: 10px;
  overflow: hidden;
}
.api-params-title {
  padding: 6px 11px;
  font-size: 13px;
  font-weight: 700;
  color: var(--text-3);
  background: var(--bg-soft);
  border-bottom: 1px solid var(--divider);
}
.api-params table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.api-params td {
  padding: 7px 11px;
  border-top: 1px solid var(--divider);
  vertical-align: top;
  color: var(--text-2);
  line-height: 1.65;
}
.api-params tr:first-child td {
  border-top: 0;
}
.api-params td:first-child {
  width: 32%;
  white-space: nowrap;
}
.api-params code {
  font-size: 13px;
  color: var(--brand-1);
}

.api-code {
  position: relative;
  margin-top: 12px;
}
.api-code-label {
  font-size: 13px;
  color: var(--text-3);
  margin-bottom: 4px;
}
.api-code .copy-btn {
  position: absolute;
  right: 10px;
  top: 24px;
  margin-top: 0;
}

@media (max-width: 640px) {
  .api-page {
    margin: 26px auto 44px;
    padding: 0 14px;
  }
  .mirror-url {
    font-size: 15px;
    min-width: 0;
  }
  .mirror-row {
    flex-direction: column;
    align-items: stretch;
  }
  .api-card {
    padding: 14px;
  }
  .api-code .copy-btn {
    top: 22px;
  }
}
</style>
