<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useI18n } from '../i18n'
import AppIcon from '../components/AppIcon.vue'

const { t } = useI18n()
const items = t.value.faq.items

const active = ref(0)
const menuOpen = ref(false)
const sectionEls = []

const setEl = (el, i) => {
  if (el) sectionEls[i] = el
}

function jump(i) {
  menuOpen.value = false
  active.value = i
  nextTick(() => {
    const el = sectionEls[i]
    if (!el) return
    const top = el.getBoundingClientRect().top + window.scrollY - 92
    window.scrollTo({ top, behavior: 'smooth' })
  })
}

let observer = null
onMounted(() => {
  const update = () => {
    let idx = -1
    let best = Infinity
    sectionEls.forEach((el, i) => {
      if (!el) return
      const top = el.getBoundingClientRect().top
      if (top >= 52 && top < window.innerHeight * 0.75 && top < best) {
        best = top
        idx = i
      }
    })
    if (idx >= 0) active.value = idx
  }
  observer = new IntersectionObserver(update, { rootMargin: '-90px 0px -10% 0px', threshold: 0 })
  sectionEls.forEach((el) => el && observer.observe(el))
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <div class="doc-wrap">
    <aside class="doc-toc" :class="{ open: menuOpen }">
      <div class="doc-toc-head">
        <span class="doc-toc-title">{{ t.faq.toc }}</span>
        <button class="doc-toc-close" @click="menuOpen = false" :aria-label="t.faq.menu">
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
      <ul>
        <li v-for="(item, i) in items" :key="i" :class="{ on: active === i }">
          <a href="javascript:void(0)" @click="jump(i)">{{ item.q }}</a>
        </li>
      </ul>
    </aside>
    <div v-if="menuOpen" class="doc-mask" @click="menuOpen = false"></div>

    <div class="doc-main">
      <div class="doc-head">
        <h1><AppIcon name="question" class="ico title-ico ic-analytics" />{{ t.faq.title }}</h1>
        <button class="toc-burger" @click="menuOpen = !menuOpen" :aria-label="t.faq.menu">
          <svg
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          >
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
      </div>

      <section v-for="(item, i) in items" :key="i" :id="'sec-' + i" :data-idx="i" :ref="(el) => setEl(el, i)">
        <h2>{{ item.q }}</h2>
        <p>{{ item.a }}</p>
      </section>
    </div>
  </div>
</template>

<style scoped>
.doc-wrap {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  gap: 36px;
  max-width: 1080px;
  margin: 40px auto 60px;
  padding: 0 20px;
}

/* 侧边目录 */
.doc-toc {
  position: sticky;
  top: 96px;
  align-self: start;
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 18px;
  padding: 16px 12px;
}
.doc-toc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 8px 10px;
}
.doc-toc-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--text-1);
  letter-spacing: 0.03em;
}
.doc-toc-close {
  display: none;
  background: none;
  border: none;
  color: var(--text-2);
  cursor: pointer;
  padding: 4px;
  border-radius: 8px;
}
.doc-toc ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.doc-toc li a {
  display: block;
  padding: 9px 12px;
  border-radius: 10px;
  color: var(--text-2);
  font-size: 14px;
  line-height: 1.4;
  border-left: 2px solid transparent;
  transition: 0.18s;
  word-break: break-word;
}
.doc-toc li a:hover {
  color: var(--text-1);
  background: var(--hover-bg);
  text-decoration: none;
}
.doc-toc li.on a {
  color: var(--brand-1);
  background: var(--active-bg);
  border-left-color: var(--brand-2);
  font-weight: 700;
}

.doc-main {
  min-width: 0;
}
.doc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
}
.doc-head h1 {
  margin: 0;
  font-size: 30px;
  color: var(--text-1);
}

/* 汉堡按钮：桌面端隐藏 */
.toc-burger {
  display: none;
  background: var(--chip-bg);
  border: 1px solid var(--border);
  color: var(--text-1);
  border-radius: 12px;
  padding: 10px 12px;
  cursor: pointer;
}
.doc-mask {
  display: none;
}

section {
  scroll-margin-top: 92px;
}

/* 移动端：抽屉式目录 */
@media (max-width: 760px) {
  .doc-wrap {
    grid-template-columns: 1fr;
    gap: 0;
    margin: 28px auto 44px;
    padding: 0 16px;
  }
  .toc-burger {
    display: inline-flex;
    align-items: center;
  }
  .doc-toc-close {
    display: inline-flex;
    align-items: center;
  }

  .doc-toc {
    position: fixed;
    top: 0;
    left: 0;
    bottom: 0;
    z-index: 40;
    width: 270px;
    max-width: 80vw;
    border-radius: 0 18px 18px 0;
    padding: 18px 14px;
    transform: translateX(-100%);
    transition: transform 0.22s ease;
    background: var(--drawer-bg);
  }
  .doc-toc.open {
    transform: translateX(0);
  }
  .doc-mask {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 30;
    background: var(--mask-bg);
  }
  .doc-head h1 {
    font-size: 25px;
  }
}
</style>
