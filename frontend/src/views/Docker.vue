<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '../i18n'
import DockerConverter from '../components/DockerConverter.vue'
import AppIcon from '../components/AppIcon.vue'
import { SITE_URL, EDGE_URL } from '../config'
import { useProxyNode } from '../composables/useProxyNode'

const { t } = useI18n()
const { nodeUrl } = useProxyNode()
const mirrorUrl = SITE_URL
const backupUrl = EDGE_URL
const copiedKey = ref('')

const daemonJson = computed(() => `{\n "registry-mirrors": ["${nodeUrl.value}"]\n}`)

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
  <div class="doc-main docker-page">
    <div class="doc-head">
      <h1><AppIcon name="docker" class="ico title-ico ic-docker" />{{ t.docker.title }}</h1>
    </div>
    <p class="docker-sub">{{ t.docker.subtitle }}</p>

    <div class="mirror-card">
      <span class="mirror-label">{{ t.docker.mirrorLabel }}</span>
      <div class="mirror-row">
        <code class="mirror-url">{{ mirrorUrl }}</code>
        <button class="copy-btn" @click="copy(mirrorUrl, 'url')">
          {{ copiedKey === 'url' ? t.docker.copied : t.docker.copy }}
        </button>
      </div>
      <div class="mirror-row backup-row">
        <span class="backup-label">{{ t.docker.backupLabel }}</span>
        <code class="mirror-url backup-url">{{ backupUrl }}</code>
        <button class="copy-btn" @click="copy(backupUrl, 'backup')">
          {{ copiedKey === 'backup' ? t.docker.copied : t.docker.copy }}
        </button>
      </div>
    </div>

    <DockerConverter />

    <section>
      <h2>{{ t.docker.daemonTitle }}</h2>
      <p>{{ t.docker.daemonDesc }}</p>
      <div class="code-block">
        <pre><code>{{ daemonJson }}</code></pre>
        <button class="copy-btn" @click="copy(daemonJson, 'json')">
          {{ copiedKey === 'json' ? t.docker.copied : t.docker.copy }}
        </button>
      </div>
    </section>

    <section>
      <h2>{{ t.docker.restartTitle }}</h2>
      <p>{{ t.docker.restartDesc }}</p>
      <div class="code-block">
        <pre><code>{{ t.docker.restartCmd }}</code></pre>
        <button class="copy-btn" @click="copy(t.docker.restartCmd, 'restart')">
          {{ copiedKey === 'restart' ? t.docker.copied : t.docker.copy }}
        </button>
      </div>
    </section>

    <section>
      <h2>{{ t.docker.verifyTitle }}</h2>
      <p>{{ t.docker.verifyDesc }}</p>
      <div class="code-block">
        <pre><code>{{ t.docker.verifyCmd }}</code></pre>
        <button class="copy-btn" @click="copy(t.docker.verifyCmd, 'verify')">
          {{ copiedKey === 'verify' ? t.docker.copied : t.docker.copy }}
        </button>
      </div>
    </section>

    <section>
      <h2>{{ t.docker.usageTitle }}</h2>
      <table>
        <tbody>
          <tr v-for="(row, ri) in t.docker.usageTable" :key="ri">
            <template v-for="(cell, ci) in row" :key="ci">
              <th v-if="ri === 0">{{ cell }}</th>
              <td v-else>{{ cell }}</td>
            </template>
          </tr>
        </tbody>
      </table>
    </section>

    <ul class="notes">
      <li v-for="(n, i) in t.docker.notes" :key="i">{{ n }}</li>
    </ul>
  </div>
</template>

<style scoped>
.docker-page {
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
.docker-sub {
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
.backup-row {
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px dashed var(--card-border);
}
.backup-label {
  font-size: 13px;
  color: var(--text-3);
  flex: 1 1 100%;
}
.backup-url {
  color: var(--text-2);
  font-size: 15px;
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
  .docker-page {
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
