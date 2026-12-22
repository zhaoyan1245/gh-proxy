import { createRouter, createWebHistory } from 'vue-router'
import { messages } from '../i18n'
import Home from '../views/Home.vue'
import Guide from '../views/Guide.vue'
import Faq from '../views/Faq.vue'
import Docker from '../views/Docker.vue'
import Npm from '../views/Npm.vue'
import SourceForge from '../views/SourceForge.vue'
import OpenSheet from '../views/OpenSheet.vue'
import Legal from '../views/Legal.vue'
import Analytics from '../views/Analytics.vue'

const SITE_URL = 'https://gh.gpt6666.org'

function setMeta(attr, name, content) {
  let el = document.querySelector(`meta[${attr}="${name}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, name)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

const routes = [
  { path: '/', name: 'home', component: Home, meta: { lang: 'zh' } },
  { path: '/guide', name: 'guide', component: Guide, meta: { lang: 'zh' } },
  { path: '/faq', name: 'faq', component: Faq, meta: { lang: 'zh' } },
  { path: '/docker', name: 'docker', component: Docker, meta: { lang: 'zh' } },
  { path: '/npm', name: 'npm', component: Npm, meta: { lang: 'zh' } },
  { path: '/sourceforge', name: 'sourceforge', component: SourceForge, meta: { lang: 'zh' } },
  { path: '/opensheet', name: 'opensheet', component: OpenSheet, meta: { lang: 'zh' } },
  { path: '/about', name: 'about', component: Legal, props: { pageKey: 'about' }, meta: { lang: 'zh' } },
  { path: '/terms', name: 'terms', component: Legal, props: { pageKey: 'terms' }, meta: { lang: 'zh' } },
  { path: '/privacy', name: 'privacy', component: Legal, props: { pageKey: 'privacy' }, meta: { lang: 'zh' } },
  { path: '/analytics', name: 'analytics', component: Analytics, meta: { lang: 'zh' } },
  { path: '/en', name: 'home-en', component: Home, meta: { lang: 'en' } },
  { path: '/en/guide', name: 'guide-en', component: Guide, meta: { lang: 'en' } },
  { path: '/en/faq', name: 'faq-en', component: Faq, meta: { lang: 'en' } },
  { path: '/en/docker', name: 'docker-en', component: Docker, meta: { lang: 'en' } },
  { path: '/en/npm', name: 'npm-en', component: Npm, meta: { lang: 'en' } },
  { path: '/en/sourceforge', name: 'sourceforge-en', component: SourceForge, meta: { lang: 'en' } },
  { path: '/en/opensheet', name: 'opensheet-en', component: OpenSheet, meta: { lang: 'en' } },
  { path: '/en/about', name: 'about-en', component: Legal, props: { pageKey: 'about' }, meta: { lang: 'en' } },
  { path: '/en/terms', name: 'terms-en', component: Legal, props: { pageKey: 'terms' }, meta: { lang: 'en' } },
  { path: '/en/privacy', name: 'privacy-en', component: Legal, props: { pageKey: 'privacy' }, meta: { lang: 'en' } },
  { path: '/en/analytics', name: 'analytics-en', component: Analytics, meta: { lang: 'en' } },
  { path: '/:pathMatch(.*)*', redirect: '/' }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.afterEach((to) => {
  const lang = to.meta.lang === 'en' ? 'en' : 'zh'
  const key = String(to.name).replace(/-en$/, '')
  const seo = messages[lang].seo[key] || messages[lang].seo.home
  const url = SITE_URL + to.path

  document.title = seo.title
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN'

  setMeta('name', 'description', seo.description)
  setMeta('property', 'og:title', seo.title)
  setMeta('property', 'og:description', seo.description)
  setMeta('property', 'og:url', url)
  setMeta('property', 'og:locale', lang === 'en' ? 'en_US' : 'zh_CN')
  setMeta('name', 'twitter:title', seo.title)
  setMeta('name', 'twitter:description', seo.description)

  let canon = document.querySelector('link[rel="canonical"]')
  if (!canon) {
    canon = document.createElement('link')
    canon.rel = 'canonical'
    document.head.appendChild(canon)
  }
  canon.href = url
})

export default router
