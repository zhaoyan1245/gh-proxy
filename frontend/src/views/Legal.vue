<script setup>
import { computed } from 'vue'
import { useI18n } from '../i18n'
import AppIcon from '../components/AppIcon.vue'

const props = defineProps({
  pageKey: { type: String, required: true }
})

const { t } = useI18n()
const page = computed(() => t.value[props.pageKey])
const pageIcons = { about: 'info', terms: 'scroll', privacy: 'lock' }
</script>

<template>
  <div class="legal-wrap">
    <div class="doc-main">
      <div class="legal-head">
        <h1><AppIcon :name="pageIcons[pageKey] || 'info'" class="ico title-ico ic-analytics" />{{ page.title }}</h1>
        <p v-if="page.updated" class="legal-updated">{{ page.updated }}</p>
      </div>

      <section v-for="(s, i) in page.sections" :key="i">
        <h2>{{ s.title }}</h2>
        <p v-for="(p, pi) in s.paras" :key="pi">{{ p }}</p>
        <ul v-if="s.list">
          <li v-for="(x, xi) in s.list" :key="xi">{{ x }}</li>
        </ul>
      </section>
    </div>
  </div>
</template>

<style scoped>
.legal-wrap {
  max-width: 820px;
  margin: 40px auto 60px;
  padding: 0 20px;
}
.legal-head { margin-bottom: 26px; }
.legal-head h1 { margin: 0 0 8px; font-size: 30px; color: var(--text-1); }
.legal-updated { margin: 0; color: var(--text-3); font-size: 14px; }
section { scroll-margin-top: 92px; }

@media (max-width: 760px) {
  .legal-wrap { margin: 28px auto 44px; padding: 0 16px; }
  .legal-head h1 { font-size: 25px; }
}
</style>
