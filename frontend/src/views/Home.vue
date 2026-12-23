<script setup>
import { computed } from 'vue'
import { useI18n } from '../i18n'
import RepoParser from '../components/RepoParser.vue'
import LinkConverter from '../components/LinkConverter.vue'
import NodeSpeed from '../components/NodeSpeed.vue'
import AppIcon from '../components/AppIcon.vue'
import AdSlot from '../components/AdSlot.vue'

const { lang, t } = useI18n()
const prefix = computed(() => (lang.value === 'zh' ? '' : '/' + lang.value))

const featureIcons = ['bolt', 'shield', 'target']

const ecoCards = computed(() => t.value.eco.cards.map((c) => ({ ...c, to: prefix.value + c.to })))
</script>

<template>
  <header class="hero">
    <h1 class="hero-title">{{ t.hero.title }}</h1>
    <p class="hero-sub"><AppIcon name="github" class="ico hero-sub-ico" />{{ t.hero.subtitle }}</p>
    <p class="hero-tagline">{{ t.hero.tagline }}</p>
    <div class="hero-actions">
      <router-link class="btn primary" :to="prefix + '/guide'"><AppIcon name="rocket" class="ico btn-ico" />{{ t.hero.guide }}</router-link>
      <router-link class="btn alt" :to="prefix + '/docker'"><AppIcon name="docker" class="ico btn-ico ic-docker" />{{ t.hero.docker }}</router-link>
      <router-link class="btn alt" :to="prefix + '/faq'"><AppIcon name="question" class="ico btn-ico" />{{ t.hero.faq }}</router-link>
    </div>
  </header>

  <AdSlot slot="home_top" />

  <LinkConverter />

  <NodeSpeed />

  <AdSlot slot="home_mid" />

  <RepoParser />

  <section class="features">
    <div class="feature" v-for="(f, i) in t.features" :key="f.title">
      <div class="icon"><AppIcon :name="featureIcons[i]" class="ico ico-float feature-ico" :style="{ animationDelay: (i * 0.45) + 's' }" /></div>
      <h3>{{ f.title }}</h3>
      <p>{{ f.details }}</p>
    </div>
  </section>

  <section class="eco">
    <h2 class="eco-title">{{ t.eco.title }}</h2>
    <div class="eco-grid">
      <router-link class="eco-card" v-for="c in ecoCards" :key="c.to" :to="c.to">
        <div class="eco-card-top">
          <span class="brand-badge" :class="'b-' + c.icon"><AppIcon :name="c.icon" class="ico" /></span>
          <AppIcon name="arrow" class="ico eco-arrow" />
        </div>
        <h3>{{ c.title }}</h3>
        <p>{{ c.desc }}</p>
      </router-link>
    </div>
  </section>
</template>

<style scoped>
.hero-sub-ico { font-size: 1em; margin-right: 7px; vertical-align: -.1em; }
.btn-ico { font-size: 15px; }
.feature-ico { font-size: 22px; }
.eco { max-width: 1080px; margin: 34px auto 0; padding: 0 20px; }
.eco-title { font-size: 19px; color: var(--text-1); margin: 0 0 16px; }
.eco-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 14px; }
.eco-card {
  position: relative; display: block; background: var(--card-bg); border: 1px solid var(--card-border);
  border-radius: 18px; padding: 18px 18px 16px; color: var(--text-1); text-decoration: none;
  transition: .18s;
}
.eco-card:hover { border-color: var(--brand-3); background: var(--hover-bg); text-decoration: none; }
.eco-card:hover .brand-badge { transform: translateY(-2px) scale(1.06); box-shadow: 0 8px 20px rgba(0, 0, 0, .18); }
.eco-card-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 13px; }
.eco-card .brand-badge { width: 38px; height: 38px; border-radius: 12px; font-size: 18px; }
.eco-card h3 { font-size: 15px; margin: 0 0 6px; }
.eco-card p { font-size: 14px; color: var(--text-2); line-height: 1.7; margin: 0; }
.eco-arrow { color: var(--brand-1); font-size: 15px; transition: transform .18s ease; }
.eco-card:hover .eco-arrow { transform: translateX(4px); }
@media (max-width: 1000px) {
  .eco-grid { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width: 600px) {
  .eco-grid { grid-template-columns: 1fr; }
}
</style>
