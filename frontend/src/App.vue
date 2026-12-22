<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from './i18n'
import { useTheme } from './composables/useTheme'
import { useProxyNode } from './composables/useProxyNode'
import { REPO_URL } from './config'

const route = useRoute()
const router = useRouter()
const { lang, t } = useI18n()
const { isDark, toggle } = useTheme()
const { NODES, nodeId, setNode } = useProxyNode()

const prefix = computed(() => (lang.value === 'en' ? '/en' : ''))
const normPath = (p) => (p && p.length > 1 ? p.replace(/\/$/, '') : p || '/')
const links = computed(() => [
  { to: prefix.value + '/', label: t.value.nav.home },
  { to: prefix.value + '/guide', label: t.value.nav.guide },
  { to: prefix.value + '/faq', label: t.value.nav.faq }
])

const services = computed(() =>
  t.value.services.map((s) => ({ ...s, to: prefix.value + s.to }))
)

const dropOpen = ref(false)
const triggerRef = ref(null)
const menuRef = ref(null)
const menuStyle = ref({})
let leaveTimer = null

// 移动端汉堡折叠菜单
const navRef = ref(null)
const mobileOpen = ref(false)
function openMobile() { mobileOpen.value = true }
function closeMobile() { mobileOpen.value = false }
function toggleMobile() { mobileOpen.value = !mobileOpen.value }
watch(() => route.fullPath, () => { mobileOpen.value = false; closeDrop() })

const serviceIcons = {
  github: 'M6 3v13 M6 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 16c0-3.3 2.7-5.5 6-5.5h6',
  docker: 'M12 2.5 3 7.5l9 5 9-5-9-5ZM3 12.5l9 5 9-5M3 17.5l9 5 9-5',
  npm: 'M21 8 12 3 3 8v8l9 5 9-5V8Z M3 8l9 5 9-5 M12 13v8',
  download: 'M12 3v12 M7 10l5 5 5-5 M5 21h14',
  sheet: 'M4 4h16v16H4z M4 10.5h16 M4 15.5h16 M10 10.5v9.5',
  stats: 'M5 20V10 M12 20V4 M19 20v-7'
}

function placeMenu() {
  const tr = triggerRef.value?.getBoundingClientRect()
  if (!tr) return
  const w = 264
  let left = tr.left + tr.width / 2 - w / 2
  left = Math.max(8, Math.min(left, window.innerWidth - w - 8))
  menuStyle.value = { left: `${left}px`, top: `${tr.bottom + 8}px`, width: `${w}px` }
}
function cancelClose() {
  if (leaveTimer) { clearTimeout(leaveTimer); leaveTimer = null }
}
function scheduleClose() {
  cancelClose()
  leaveTimer = setTimeout(closeDrop, 140)
}
function openDrop() {
  cancelClose()
  dropOpen.value = true
  nextTick(placeMenu)
}
function closeDrop() {
  cancelClose()
  dropOpen.value = false
}
function toggleDrop(e) {
  e.stopPropagation()
  if (dropOpen.value) closeDrop()
  else openDrop()
}
function onDocClick(e) {
  const inTrigger = triggerRef.value?.contains(e.target)
  const inMenu = menuRef.value?.contains(e.target)
  if (!inTrigger && !inMenu) closeDrop()
  if (mobileOpen.value && navRef.value && !navRef.value.contains(e.target)) closeMobile()
}
function onViewportChange() {
  if (dropOpen.value) placeMenu()
  if (window.innerWidth > 760) closeMobile()
}
function onKeydown(e) {
  if (e.key === 'Escape') { closeMobile(); closeDrop() }
}
onMounted(() => {
  document.addEventListener('click', onDocClick)
  window.addEventListener('resize', onViewportChange)
  window.addEventListener('scroll', closeDrop, true)
  document.addEventListener('keydown', onKeydown)
})
onBeforeUnmount(() => {
  cancelClose()
  document.removeEventListener('click', onDocClick)
  window.removeEventListener('resize', onViewportChange)
  window.removeEventListener('scroll', closeDrop, true)
  document.removeEventListener('keydown', onKeydown)
})

function switchLang() {
  let path = route.path
  if (lang.value === 'zh') path = '/en' + (path === '/' ? '' : path)
  else path = path.replace(/^\/en/, '') || '/'
  router.push(path)
}
</script>

<template>
  <nav ref="navRef" class="topnav">
    <div class="dock">
      <router-link class="brand" :to="prefix + '/'" aria-label="GH-Proxy">
        <svg class="brand-logo" viewBox="0 0 32 32" aria-hidden="true">
          <defs>
            <linearGradient id="brandGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="var(--brand-3)" />
              <stop offset="1" stop-color="var(--brand-1)" />
            </linearGradient>
          </defs>
          <rect x="2.5" y="2.5" width="27" height="27" rx="8" fill="var(--icon-bg)" stroke="url(#brandGrad)" stroke-width="1.6" />
          <path d="M17.2 7 11 17.4h4.1l-1.1 7.6L20.9 14.6h-4.1l.4-7.6z" fill="url(#brandGrad)" />
        </svg>
        <span class="brand-name">GH-Proxy</span>
      </router-link>
      <div class="topnav-links">
        <router-link v-for="l in links" :key="l.to" :to="l.to">{{ l.label }}</router-link>

        <div class="nav-dropdown">
          <button
            ref="triggerRef"
            class="dropdown-trigger"
            :class="{ on: dropOpen }"
            @click="toggleDrop"
            @mouseenter="openDrop"
            @mouseleave="scheduleClose"
            :aria-expanded="dropOpen"
          >
            {{ t.nav.services }}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="13" height="13" class="drop-caret" :class="{ up: dropOpen }">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
          <Teleport to="body">
            <transition name="drop">
              <div
                v-if="dropOpen"
                ref="menuRef"
                class="dropdown-menu"
                :style="menuStyle"
                @mouseenter="openDrop"
                @mouseleave="scheduleClose"
              >
                <router-link
                  v-for="s in services"
                  :key="s.to"
                  :to="s.to"
                  class="dropdown-item"
                  :class="{ active: normPath(s.to) === normPath(route.path) }"
                  @click="closeDrop"
                >
                  <span class="dd-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="18" height="18">
                      <path :d="serviceIcons[s.icon]" />
                    </svg>
                  </span>
                  <span class="dd-text">
                    <span class="dd-title">{{ s.title }}</span>
                    <span class="dd-desc">{{ s.desc }}</span>
                  </span>
                </router-link>
              </div>
            </transition>
          </Teleport>
        </div>

        <div class="node-switch" role="group" :aria-label="t.nav.nodeLabel">
          <button
            v-for="n in NODES"
            :key="n.id"
            :class="{ on: nodeId === n.id }"
            @click="setNode(n.id)"
          >{{ n.label[lang] }}</button>
        </div>

        <button class="lang-switch" @click="switchLang">{{ t.nav.lang }}</button>
        <button
          class="theme-switch"
          :title="isDark ? t.nav.themeDark : t.nav.themeLight"
          :aria-label="isDark ? t.nav.themeDark : t.nav.themeLight"
          @click="toggle"
        >
          <svg v-if="isDark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="17" height="17">
            <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z" />
          </svg>
          <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="17" height="17">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </svg>
        </button>
      </div>

      <button
        class="nav-burger"
        :class="{ on: mobileOpen }"
        :aria-expanded="mobileOpen"
        aria-controls="mobile-menu"
        :aria-label="mobileOpen ? t.nav.closeMenu : t.nav.openMenu"
        @click="toggleMobile"
      >
        <svg v-if="!mobileOpen" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" width="20" height="20">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
        <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" width="20" height="20">
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
    </div>

    <Transition name="mmenu">
      <div v-if="mobileOpen" id="mobile-menu" class="mobile-panel">
        <router-link
          v-for="l in links"
          :key="l.to"
          :to="l.to"
          class="m-link"
          :class="{ active: normPath(l.to) === normPath(route.path) }"
          @click="closeMobile"
        >{{ l.label }}</router-link>

        <div class="m-group">{{ t.nav.services }}</div>
        <router-link
          v-for="s in services"
          :key="s.to"
          :to="s.to"
          class="m-link m-service"
          :class="{ active: normPath(s.to) === normPath(route.path) }"
          @click="closeMobile"
        >
          <span class="dd-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="18" height="18">
              <path :d="serviceIcons[s.icon]" />
            </svg>
          </span>
          <span class="m-service-title">{{ s.title }}</span>
        </router-link>

        <div class="m-actions">
          <div class="node-switch" role="group" :aria-label="t.nav.nodeLabel">
            <button
              v-for="n in NODES"
              :key="n.id"
              :class="{ on: nodeId === n.id }"
              @click="setNode(n.id); closeMobile()"
            >{{ n.label[lang] }}</button>
          </div>
          <button class="lang-switch" @click="switchLang">{{ t.nav.lang }}</button>
          <button
            class="theme-switch"
            :title="isDark ? t.nav.themeDark : t.nav.themeLight"
            :aria-label="isDark ? t.nav.themeDark : t.nav.themeLight"
            @click="toggle"
          >
            <svg v-if="isDark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="17" height="17">
              <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z" />
            </svg>
            <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="17" height="17">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </svg>
          </button>
        </div>
      </div>
    </Transition>
  </nav>

  <div class="app-shell">
    <router-view />
  </div>

  <footer class="footer">
    <nav class="footer-links" aria-label="Legal">
      <router-link :to="prefix + '/about'">{{ t.about.title }}</router-link>
      <router-link :to="prefix + '/terms'">{{ t.terms.title }}</router-link>
      <router-link :to="prefix + '/privacy'">{{ t.privacy.title }}</router-link>
      <a class="footer-github" :href="REPO_URL" target="_blank" rel="noopener noreferrer">
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
          <path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/>
        </svg>
        {{ t.footerSource }}
      </a>
    </nav>
    <div class="footer-copy">{{ t.footer }}</div>
  </footer>
</template>
