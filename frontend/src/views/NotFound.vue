<script setup>
import { computed } from 'vue'
import { useI18n } from '../i18n'

const { t, lang } = useI18n()
const prefix = computed(() => (lang.value === 'zh' ? '' : '/' + lang.value))
</script>

<template>
  <div class="nf-wrap">
    <div class="nf-card">
      <span class="nf-code">404</span>
      <h1>{{ t.notFound.title }}</h1>
      <p>{{ t.notFound.desc }}</p>
      <div class="nf-actions">
        <router-link class="nf-btn primary" :to="prefix + '/'">{{ t.notFound.home }}</router-link>
        <router-link class="nf-btn" :to="prefix + '/status'">{{ t.notFound.status }}</router-link>
      </div>
    </div>
  </div>
</template>

<style scoped>
.nf-wrap { max-width: 720px; margin: 64px auto 80px; padding: 0 20px; }
.nf-card { background: var(--card-bg); border: 1px solid var(--card-border); border-radius: 22px; padding: 44px 34px; text-align: center; }
.nf-code { display: inline-block; font-size: 15px; font-weight: 700; letter-spacing: .08em; color: var(--brand-1); padding: 5px 12px; border-radius: 999px; background: color-mix(in srgb, var(--brand-1) 10%, transparent); margin-bottom: 15px; }
.nf-card h1 { margin: 0 0 10px; font-size: 26px; color: var(--text-1); }
.nf-card p { margin: 0 auto 24px; max-width: 440px; color: var(--text-3); font-size: 14px; line-height: 1.75; }
.nf-actions { display: flex; justify-content: center; gap: 10px; flex-wrap: wrap; }
.nf-btn { display: inline-flex; align-items: center; padding: 10px 18px; border-radius: 12px; border: 1px solid var(--border); color: var(--text-1); font-size: 14px; font-weight: 600; text-decoration: none; }
.nf-btn.primary { border-color: transparent; background: linear-gradient(135deg, var(--brand-1), var(--brand-2)); color: #fff; }
.nf-btn:hover { text-decoration: none; filter: brightness(1.05); }
@media (max-width: 640px) { .nf-wrap { margin: 30px auto 50px; padding: 0 14px; } .nf-card { padding: 32px 20px; } .nf-card h1 { font-size: 22px; } }
</style>
