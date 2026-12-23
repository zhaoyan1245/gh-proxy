<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '../i18n'
import { SITE_URL } from '../config'
import AppIcon from '../components/AppIcon.vue'
import { toGoUrl } from '../utils/go'

const { t } = useI18n()
const registryUrl = SITE_URL + '/npm/'
const copiedKey = ref('')

const blocks = computed(() => t.value.npm.steps.map((s) => ({ ...s })))

async function copy(text, key) {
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
  copiedKey.value = key
  setTimeout(() => {
    if (copiedKey.value === key) copiedKey.value = ''
  }, 1600)
}
</script>

<template>
  <div class="doc-main npm-page">
    <div class="doc-head">
      <h1><AppIcon name="npm" class="ico title-ico ic-npm" />{{ t.npm.title }}</h1>
    </div>
    <p class="npm-sub">{{ t.npm.subtitle }}</p>

    <div class="mirror-card">
      <span class="mirror-label">{{ t.npm.endpointLabel }}</span>
      <div class="mirror-row">
        <code class="mirror-url">{{ registryUrl }}</code>
        <button class="copy-btn" @click="copy(registryUrl, 'url')">
          {{ copiedKey === 'url' ? t.npm.copied : t.npm.copy }}
        </button>
      </div>
      <p class="endpoint-note">{{ t.npm.endpointNote }}</p>
    </div>

    <section v-for="s in blocks" :key="s.id">
      <h2>{{ s.title }}</h2>
      <p v-if="s.desc">{{ s.desc }}</p>
      <div class="code-block">
        <pre><code>{{ s.code }}</code></pre>
        <button class="copy-btn" @click="copy(s.code, s.id)">
          {{ copiedKey === s.id ? t.npm.copied : t.npm.copy }}
        </button>
      </div>
    </section>

    <section>
      <h2>{{ t.npm.binaryTitle }}</h2>
      <p>{{ t.npm.binaryDesc }}</p>
      <p>
        <a class="binary-link" :href="toGoUrl(t.npm.binaryUrl)" target="_blank" rel="noopener noreferrer">
          {{ t.npm.binaryLink }}
        </a>
      </p>
    </section>

    <ul class="notes">
      <li v-for="(n, i) in t.npm.notes" :key="i">{{ n }}</li>
    </ul>
  </div>
</template>

<style scoped>
.npm-page {
  max-width: 860px;
  margin: 40px auto 60px;
  padding: 0 20px;
}
.doc-head {
  margin-bottom: 10px;
}
.doc-head h1 {
  margin: 0;
  font-size: 30px;
  color: var(--text-1);
}
.npm-sub {
  color: var(--text-2);
  line-height: 1.8;
  margin: 0 0 26px;
}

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
.endpoint-note {
  margin: 12px 0 0;
  font-size: 14px;
  color: var(--text-3);
  line-height: 1.7;
}

section {
  margin: 28px 0;
}
section h2 {
  font-size: 19px;
  margin: 0 0 10px;
  color: var(--text-1);
}
section p {
  color: var(--text-2);
  line-height: 1.8;
  margin: 0 0 12px;
}

.code-block {
  position: relative;
}
.code-block pre {
  margin: 0;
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

.binary-link {
  color: var(--brand-1);
  word-break: break-all;
}

.notes {
  color: var(--text-2);
  line-height: 1.9;
  padding-left: 20px;
  margin: 28px 0 0;
}
.notes li {
  margin-bottom: 8px;
}

@media (max-width: 600px) {
  .npm-page {
    margin: 28px auto 44px;
    padding: 0 16px;
  }
  .doc-head h1 {
    font-size: 25px;
  }
  .mirror-url {
    font-size: 15px;
    min-width: 0;
  }
  .mirror-row {
    flex-direction: column;
    align-items: stretch;
  }
  .copy-btn {
    align-self: flex-start;
  }
}
</style>
