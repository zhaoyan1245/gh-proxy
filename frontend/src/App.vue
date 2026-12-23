<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n, LANGS, setPreferredLang } from './i18n'
import { useTheme } from './composables/useTheme'
import { REPO_URL } from './config'
import { toGoUrl } from './utils/go'
import { applySiteFont } from './utils/siteFont'
import AppIcon from './components/AppIcon.vue'
import AdSlot from './components/AdSlot.vue'

const route = useRoute()
const router = useRouter()
const { lang, t } = useI18n()
const { isDark, toggle } = useTheme()

const prefix = computed(() => (lang.value === 'zh' ? '' : '/' + lang.value))
// 管理后台使用独立布局，隐藏公开导航、页脚与阅读进度浮层
const isAdmin = computed(() => route.path === '/admin' || route.path.startsWith('/admin/'))
const normPath = (p) => (p && p.length > 1 ? p.replace(/\/$/, '') : p || '/')
const links = computed(() => [
  { to: prefix.value + '/', label: t.value.nav.home },
  { to: prefix.value + '/guide', label: t.value.nav.guide },
  { to: prefix.value + '/faq', label: t.value.nav.faq },
  { to: prefix.value + '/docs', label: t.value.nav.api, api: true },
])

const services = computed(() => t.value.services.map((s) => ({ ...s, to: prefix.value + s.to })))

const dropOpen = ref(false)
const triggerRef = ref(null)
const menuRef = ref(null)
const menuStyle = ref({})
let leaveTimer = null

// 语言下拉选择
const langOpen = ref(false)
const langRef = ref(null)
const currentLang = computed(() => LANGS.find((l) => l.code === lang.value) || LANGS[0])
function toggleLang(e) {
  e.stopPropagation()
  closeDrop()
  langOpen.value = !langOpen.value
}
function closeLang() {
  langOpen.value = false
}
function setLang(code) {
  langOpen.value = false
  closeMobile()
  setPreferredLang(code)
  const clean = route.path.replace(/^\/(en|ja|ar|th|es|fr|de)(?=\/|$)/, '') || '/'
  let target = '/'
  if (code && code !== 'zh') target = clean === '/' ? '/' + code : '/' + code + clean
  else target = clean
  if (target === route.path) return
  router.push({ path: target, query: route.query, hash: route.hash })
}

// 移动端汉堡折叠菜单
const navRef = ref(null)
const mobileOpen = ref(false)
function openMobile() {
  mobileOpen.value = true
}
function closeMobile() {
  mobileOpen.value = false
}
function toggleMobile() {
  mobileOpen.value = !mobileOpen.value
}
// 软键盘弹起时，Android 首次点按可能被系统用于收键盘；pointerdown 主动让输入失焦，
// 后续 click 仍会正常派发到按钮完成开关，避免“第一次点没反应”。
function blurActive() {
  const el = document.activeElement
  if (el && typeof el.blur === 'function') el.blur()
}
watch(
  () => route.fullPath,
  () => {
    mobileOpen.value = false
    closeDrop()
    closeLang()
  },
)
// 路由路径切换时回到顶部；仅监听 path，同页 hash 锚点（如指南目录）不受影响
watch(
  () => route.path,
  () => {
    window.scrollTo({ top: 0 })
  },
)
// 菜单展开时锁定背景滚动，减少滚动穿透与移动端地址栏收展造成的视口抖动
watch(mobileOpen, (open) => {
  document.body.style.overflow = open ? 'hidden' : ''
})

// 桌面主导航滑动指示器：实测当前激活链接位置，用 transform/width 过渡
// 站点公告 / 维护模式（公开接口 /api/site）
const siteInfo = ref(null)
const bannerDismissed = ref(false)
const banner = computed(() => {
  const si = siteInfo.value
  if (!si) return null
  if (si.maintenance && si.maintenance.enabled) {
    return { type: 'maintenance', level: 'warning', title: t.value.notice.maintenance, body: si.maintenance.message }
  }
  const a = si.announcement
  if (a && a.enabled && !bannerDismissed.value) {
    return { type: 'announcement', level: a.level || 'info', title: a.title, body: a.body, link: a.link }
  }
  return null
})
async function loadSiteInfo() {
  try {
    const r = await fetch('/api/site', { cache: 'no-store' })
    if (r.ok) {
      siteInfo.value = await r.json()
      applySiteFont(siteInfo.value.font)
    }
  } catch {
    /* 公告接口失败不影响页面 */
  }
}

const primaryRef = ref(null)
const indicatorStyle = ref({
  width: '0px',
  height: '0px',
  transform: 'translateX(0px) translateY(-50%)',
  opacity: 0,
})
let primaryRO = null

function updateIndicator() {
  const root = primaryRef.value
  if (!root) return
  const active = root.querySelector('a.router-link-exact-active') || root.querySelector('a.router-link-active')
  if (!active) {
    indicatorStyle.value = { ...indicatorStyle.value, opacity: 0 }
    return
  }
  indicatorStyle.value = {
    width: `${active.offsetWidth}px`,
    height: `${active.offsetHeight}px`,
    transform: `translateX(${active.offsetLeft}px) translateY(-50%)`,
    opacity: 1,
  }
}
function scheduleIndicator() {
  nextTick(() => requestAnimationFrame(updateIndicator))
}
function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}
// 切页时 Dock 轻微联动入场（仅合成属性，结束后无 transform 残留，不影响下拉定位）
function pulseDock() {
  const el = navRef.value
  if (!el || prefersReducedMotion() || typeof el.animate !== 'function') return
  el.animate(
    [
      { opacity: 0.6, transform: 'translateY(-5px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ],
    { duration: 260, easing: 'cubic-bezier(.22,.61,.36,1)' },
  )
}
watch(
  () => route.path,
  () => {
    pulseDock()
    scheduleIndicator()
  },
)
onMounted(() => {
  loadSiteInfo()
  scheduleIndicator()
  if (typeof ResizeObserver !== 'undefined' && primaryRef.value) {
    primaryRO = new ResizeObserver(updateIndicator)
    primaryRO.observe(primaryRef.value)
  }
  window.addEventListener('resize', updateIndicator)
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    document.fonts.ready.then(updateIndicator).catch(() => {})
  }
})
onBeforeUnmount(() => {
  primaryRO?.disconnect()
  window.removeEventListener('resize', updateIndicator)
})

function placeMenu() {
  const tr = triggerRef.value?.getBoundingClientRect()
  if (!tr) return
  const w = 264
  let left = tr.left + tr.width / 2 - w / 2
  left = Math.max(8, Math.min(left, window.innerWidth - w - 8))
  menuStyle.value = { left: `${left}px`, top: `${tr.bottom + 8}px`, width: `${w}px` }
}
function cancelClose() {
  if (leaveTimer) {
    clearTimeout(leaveTimer)
    leaveTimer = null
  }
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
  if (langOpen.value && !langRef.value?.contains(e.target)) closeLang()
  if (mobileOpen.value && navRef.value && !navRef.value.contains(e.target)) closeMobile()
}
function onViewportChange() {
  if (dropOpen.value) placeMenu()
  if (window.innerWidth > 760) closeMobile()
}
function onKeydown(e) {
  if (e.key === 'Escape') {
    closeMobile()
    closeDrop()
    closeLang()
  }
}

// 返回顶部按钮（外圈显示当前阅读进度百分比）
const showTop = ref(false)
const scrollPercent = ref(0)
const TOP_RING_RADIUS = 20
const TOP_RING_LENGTH = 2 * Math.PI * TOP_RING_RADIUS
const topRingOffset = computed(() => TOP_RING_LENGTH * (1 - scrollPercent.value / 100))
let scrollRaf = 0
function updateScrollState() {
  scrollRaf = 0
  const y = window.scrollY || document.documentElement.scrollTop || 0
  const max = document.documentElement.scrollHeight - window.innerHeight
  scrollPercent.value = max > 0 ? Math.min(100, Math.max(0, Math.round((y / max) * 100))) : 0
  // 下滑约半屏后出现、回到首屏上部时隐藏；双阈值滞回避免临界来回闪烁。
  // 不用严格一屏：首页等内容不足两屏时，滚到底也无法触发。
  if (showTop.value) {
    if (y < window.innerHeight * 0.3) showTop.value = false
  } else if (y > window.innerHeight * 0.5) {
    showTop.value = true
  }
}
function onScroll() {
  if (scrollRaf) return
  scrollRaf = requestAnimationFrame(updateScrollState)
}
function backToTop() {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
}
watch(
  () => route.path,
  () => nextTick(updateScrollState),
)

onMounted(() => {
  document.addEventListener('click', onDocClick)
  window.addEventListener('resize', onViewportChange)
  window.addEventListener('scroll', closeDrop, true)
  document.addEventListener('keydown', onKeydown)
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', updateScrollState)
  updateScrollState()
})
onBeforeUnmount(() => {
  cancelClose()
  if (scrollRaf) cancelAnimationFrame(scrollRaf)
  document.body.style.overflow = ''
  document.removeEventListener('click', onDocClick)
  window.removeEventListener('resize', onViewportChange)
  window.removeEventListener('scroll', closeDrop, true)
  document.removeEventListener('keydown', onKeydown)
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', updateScrollState)
})
</script>

<template>
  <div
    v-if="!isAdmin && banner"
    class="site-banner"
    :class="['banner-' + banner.level, 'banner-' + banner.type]"
    role="status"
  >
    <div class="site-banner-inner">
      <span class="site-banner-tag">
        <AppIcon :name="banner.type === 'maintenance' ? 'pulse' : 'megaphone'" class="ico" />
        {{ banner.type === 'maintenance' ? t.notice.maintenance : t.notice.notice }}
      </span>
      <div class="site-banner-text">
        <strong v-if="banner.title">{{ banner.title }}</strong>
        <span v-if="banner.body">{{ banner.body }}</span>
        <template v-if="banner.link">
          <router-link v-if="banner.link.startsWith('/')" :to="banner.link" class="site-banner-link">{{
            t.notice.more
          }}</router-link>
          <a v-else :href="toGoUrl(banner.link)" target="_blank" rel="noopener noreferrer" class="site-banner-link">{{
            t.notice.more
          }}</a>
        </template>
      </div>
      <button
        v-if="banner.type === 'announcement'"
        type="button"
        class="site-banner-close"
        :aria-label="t.notice.close"
        @click="bannerDismissed = true"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          width="15"
          height="15"
        >
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
    </div>
  </div>

  <nav v-if="!isAdmin" ref="navRef" class="topnav">
    <div class="dock">
      <router-link class="brand" :to="prefix + '/'" aria-label="GH-Proxy">
        <svg class="brand-logo" viewBox="0 0 32 32" aria-hidden="true">
          <defs>
            <linearGradient id="brandGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="var(--brand-3)" />
              <stop offset="1" stop-color="var(--brand-1)" />
            </linearGradient>
          </defs>
          <rect
            x="2.5"
            y="2.5"
            width="27"
            height="27"
            rx="8"
            fill="var(--icon-bg)"
            stroke="url(#brandGrad)"
            stroke-width="1.6"
          />
          <path d="M17.2 7 11 17.4h4.1l-1.1 7.6L20.9 14.6h-4.1l.4-7.6z" fill="url(#brandGrad)" />
        </svg>
        <span class="brand-name">GH-Proxy</span>
      </router-link>
      <div class="topnav-links">
        <div class="nav-primary" ref="primaryRef">
          <span class="nav-indicator" :style="indicatorStyle" aria-hidden="true"></span>
          <router-link v-for="l in links" :key="l.to" :to="l.to" :class="{ 'nav-api-link': l.api }">
            <AppIcon v-if="l.api" name="code" class="ico nav-api-ico" />
            {{ l.label }}
          </router-link>
        </div>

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
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              width="13"
              height="13"
              class="drop-caret"
              :class="{ up: dropOpen }"
            >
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
                  <span class="dd-icon" :class="'dd-' + s.icon">
                    <AppIcon :name="s.icon" class="ico" :class="'ic-' + s.icon" />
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

        <div class="lang-select" ref="langRef">
          <button
            type="button"
            class="lang-switch lang-trigger"
            :class="{ on: langOpen }"
            :aria-expanded="langOpen"
            :aria-haspopup="listbox"
            :aria-label="t.nav.lang"
            @click="toggleLang"
          >
            <AppIcon name="globe" class="ico lang-globe" />
            <span>{{ currentLang.label }}</span>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              width="12"
              height="12"
              class="drop-caret"
              :class="{ up: langOpen }"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
          <Transition name="drop">
            <div v-if="langOpen" class="lang-menu" role="listbox" :aria-label="t.nav.lang">
              <button
                v-for="l in LANGS"
                :key="l.code"
                type="button"
                class="lang-option"
                :class="{ active: l.code === lang }"
                role="option"
                :aria-selected="l.code === lang"
                @click="setLang(l.code)"
              >
                <span>{{ l.label }}</span>
                <svg
                  v-if="l.code === lang"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.4"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  width="14"
                  height="14"
                  class="lang-check"
                  aria-hidden="true"
                >
                  <path d="m5 12 4.2 4.2L19 6.5" />
                </svg>
              </button>
            </div>
          </Transition>
        </div>
        <button
          class="theme-switch"
          :title="isDark ? t.nav.themeDark : t.nav.themeLight"
          :aria-label="isDark ? t.nav.themeDark : t.nav.themeLight"
          @click="toggle"
        >
          <svg
            v-if="isDark"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            width="17"
            height="17"
          >
            <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z" />
          </svg>
          <svg
            v-else
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            width="17"
            height="17"
          >
            <circle cx="12" cy="12" r="4" />
            <path
              d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
            />
          </svg>
        </button>
      </div>

      <button
        class="nav-burger"
        :class="{ on: mobileOpen }"
        :aria-expanded="mobileOpen"
        aria-controls="mobile-menu"
        :aria-label="mobileOpen ? t.nav.closeMenu : t.nav.openMenu"
        @pointerdown="blurActive"
        @click="toggleMobile"
      >
        <svg
          v-if="!mobileOpen"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          width="20"
          height="20"
        >
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
        <svg
          v-else
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          width="20"
          height="20"
        >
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
          :class="{ active: normPath(l.to) === normPath(route.path), 'm-api-link': l.api }"
          @click="closeMobile"
        >
          <AppIcon v-if="l.api" name="code" class="ico nav-api-ico" />
          <span>{{ l.label }}</span>
        </router-link>

        <div class="m-group">{{ t.nav.services }}</div>
        <router-link
          v-for="s in services"
          :key="s.to"
          :to="s.to"
          class="m-link m-service"
          :class="{ active: normPath(s.to) === normPath(route.path) }"
          @click="closeMobile"
        >
          <span class="dd-icon" :class="'dd-' + s.icon">
            <AppIcon :name="s.icon" class="ico" :class="'ic-' + s.icon" />
          </span>
          <span class="m-service-title">{{ s.title }}</span>
        </router-link>

        <div class="m-actions">
          <label class="lang-mobile">
            <AppIcon name="globe" class="ico lang-globe" />
            <span class="sr-only">{{ t.nav.lang }}</span>
            <select
              class="lang-select-mobile"
              :value="lang"
              :aria-label="t.nav.lang"
              @change="setLang($event.target.value)"
            >
              <option v-for="l in LANGS" :key="l.code" :value="l.code">{{ l.label }}</option>
            </select>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              width="13"
              height="13"
              class="lang-mobile-caret"
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </label>
          <button
            class="theme-switch"
            :title="isDark ? t.nav.themeDark : t.nav.themeLight"
            :aria-label="isDark ? t.nav.themeDark : t.nav.themeLight"
            @click="toggle"
          >
            <svg
              v-if="isDark"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              width="17"
              height="17"
            >
              <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z" />
            </svg>
            <svg
              v-else
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              width="17"
              height="17"
            >
              <circle cx="12" cy="12" r="4" />
              <path
                d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
              />
            </svg>
          </button>
        </div>
      </div>
    </Transition>
  </nav>

  <div class="app-shell" :class="{ 'admin-shell': isAdmin }">
    <router-view v-slot="{ Component, route: viewRoute }">
      <Transition name="page-slide" mode="out-in">
        <component :is="Component" :key="viewRoute.path" />
      </Transition>
    </router-view>
  </div>

  <div v-if="!isAdmin" class="footer-ad-wrap">
    <AdSlot slot="global_footer" />
  </div>

  <footer v-if="!isAdmin" class="footer">
    <nav class="footer-links" aria-label="Legal">
      <router-link :to="prefix + '/status'">{{ t.status.title }}</router-link>
      <router-link :to="prefix + '/about'">{{ t.about.title }}</router-link>
      <router-link :to="prefix + '/terms'">{{ t.terms.title }}</router-link>
      <router-link :to="prefix + '/privacy'">{{ t.privacy.title }}</router-link>
      <a class="footer-github" :href="toGoUrl(REPO_URL)" target="_blank" rel="noopener noreferrer">
        <AppIcon name="github" class="ico footer-gh-ico" />
        {{ t.footerSource }}
      </a>
    </nav>
    <div class="footer-copy">{{ t.footer }}</div>
  </footer>

  <Transition name="to-top">
    <button
      v-if="showTop && !mobileOpen && !isAdmin"
      type="button"
      class="to-top"
      :title="t.nav.backTop"
      :aria-label="`${t.nav.backTop} ${scrollPercent}%`"
      @click="backToTop"
    >
      <svg class="to-top-ring" viewBox="0 0 46 46" width="46" height="46" aria-hidden="true">
        <circle class="to-top-ring-track" cx="23" cy="23" :r="TOP_RING_RADIUS" />
        <circle
          class="to-top-ring-progress"
          cx="23"
          cy="23"
          :r="TOP_RING_RADIUS"
          :stroke-dasharray="TOP_RING_LENGTH"
          :stroke-dashoffset="topRingOffset"
        />
      </svg>
      <span class="to-top-percent">{{ scrollPercent }}<small>%</small></span>
    </button>
  </Transition>
</template>
