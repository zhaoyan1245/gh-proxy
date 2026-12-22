<script setup>
import { computed } from 'vue'
import { useI18n } from '../i18n'
import RepoParser from '../components/RepoParser.vue'
import LinkConverter from '../components/LinkConverter.vue'
import NodeSpeed from '../components/NodeSpeed.vue'

const { lang, t } = useI18n()
const prefix = computed(() => (lang.value === 'en' ? '/en' : ''))

const icons = [
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="22" height="22"><path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12L13 2z"/></svg>',
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="22" height="22"><path d="M12 3 5 6v5c0 4.4 3 8.4 7 10 4-1.6 7-5.6 7-10V6l-7-3z"/><path d="m9 12 2 2 4-4"/></svg>',
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="22" height="22"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>'
]

const ecoCards = computed(() => t.value.eco.cards.map((c) => ({ ...c, to: prefix.value + c.to })))
</script>

<template>
  <header class="hero">
    <h1 class="hero-title">{{ t.hero.title }}</h1>
    <p class="hero-sub">{{ t.hero.subtitle }}</p>
    <p class="hero-tagline">{{ t.hero.tagline }}</p>
    <div class="hero-actions">
      <router-link class="btn primary" :to="prefix + '/guide'">{{ t.hero.guide }}</router-link>
      <router-link class="btn alt" :to="prefix + '/docker'">{{ t.hero.docker }}</router-link>
      <router-link class="btn alt" :to="prefix + '/faq'">{{ t.hero.faq }}</router-link>
    </div>
  </header>

  <LinkConverter />

  <NodeSpeed />

  <section class="features">
    <div class="feature" v-for="(f, i) in t.features" :key="f.title">
      <div class="icon" v-html="icons[i]"></div>
      <h3>{{ f.title }}</h3>
      <p>{{ f.details }}</p>
    </div>
  </section>

  <section class="eco">
    <h2 class="eco-title">{{ t.eco.title }}</h2>
    <div class="eco-grid">
      <router-link class="eco-card" v-for="c in ecoCards" :key="c.to" :to="c.to">
        <h3>{{ c.title }}</h3>
        <p>{{ c.desc }}</p>
        <span class="eco-arrow">→</span>
      </router-link>
    </div>
  </section>

  <RepoParser />
</template>

<style scoped>
.eco { max-width: 1080px; margin: 34px auto 0; padding: 0 20px; }
.eco-title { font-size: 19px; color: var(--text-1); margin: 0 0 16px; }
.eco-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 14px; }
.eco-card {
  position: relative; display: block; background: var(--card-bg); border: 1px solid var(--card-border);
  border-radius: 18px; padding: 18px 18px 16px; color: var(--text-1); text-decoration: none;
  transition: .18s;
}
.eco-card:hover { border-color: var(--brand-3); background: var(--hover-bg); text-decoration: none; }
.eco-card h3 { font-size: 15px; margin: 0 0 6px; }
.eco-card p { font-size: 13px; color: var(--text-2); line-height: 1.7; margin: 0; }
.eco-arrow { position: absolute; top: 18px; right: 18px; color: var(--brand-1); font-size: 15px; }
@media (max-width: 1000px) {
  .eco-grid { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width: 600px) {
  .eco-grid { grid-template-columns: 1fr; }
}
</style>
