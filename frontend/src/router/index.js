import { createRouter, createWebHistory } from 'vue-router'
import { messages, LANGS, getPreferredLang, detectBrowserLang } from '../i18n'
import Home from '../views/Home.vue'
import Guide from '../views/Guide.vue'
import Faq from '../views/Faq.vue'
import Docker from '../views/Docker.vue'
import Npm from '../views/Npm.vue'
import SourceForge from '../views/SourceForge.vue'
import OpenSheet from '../views/OpenSheet.vue'
import Legal from '../views/Legal.vue'
import Analytics from '../views/Analytics.vue'
import ApiDocs from '../views/ApiDocs.vue'
import Status from '../views/Status.vue'
import NotFound from '../views/NotFound.vue'
import Admin from '../views/Admin.vue'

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

const publicPages = [
  { path: '', name: 'home', component: Home },
  { path: 'guide', name: 'guide', component: Guide },
  { path: 'faq', name: 'faq', component: Faq },
  { path: 'docker', name: 'docker', component: Docker },
  { path: 'npm', name: 'npm', component: Npm },
  { path: 'sourceforge', name: 'sourceforge', component: SourceForge },
  { path: 'opensheet', name: 'opensheet', component: OpenSheet },
  { path: 'about', name: 'about', component: Legal, props: { pageKey: 'about' } },
  { path: 'terms', name: 'terms', component: Legal, props: { pageKey: 'terms' } },
  { path: 'privacy', name: 'privacy', component: Legal, props: { pageKey: 'privacy' } },
  { path: 'analytics', name: 'analytics', component: Analytics },
  { path: 'status', name: 'status', component: Status },
  { path: 'docs', name: 'docs', component: ApiDocs }
]

const LANG_CODES = LANGS.map((l) => l.code)
const routes = []
for (const code of LANG_CODES) {
  const prefix = code === 'zh' ? '' : `/${code}`
  for (const page of publicPages) {
    routes.push({
      path: page.path ? `${prefix}/${page.path}` : (prefix || '/'),
      name: code === 'zh' ? page.name : `${page.name}-${code}`,
      component: page.component,
      props: page.props,
      meta: { lang: code }
    })
  }
}
routes.push({ path: '/admin', name: 'admin', component: Admin, meta: { lang: 'zh', admin: true } })
for (const code of LANG_CODES) {
  const prefix = code === 'zh' ? '' : `/${code}`
  routes.push({
    path: prefix ? `${prefix}/:pathMatch(.*)*` : '/:pathMatch(.*)*',
    name: code === 'zh' ? 'notfound' : `notfound-${code}`,
    component: NotFound,
    meta: { lang: code }
  })
}

const router = createRouter({
  history: createWebHistory(),
  routes
})

const HTML_LANG = { zh: 'zh-CN', en: 'en', ja: 'ja', ar: 'ar', th: 'th', es: 'es', fr: 'fr', de: 'de' }
const OG_LOCALE = { zh: 'zh_CN', en: 'en_US', ja: 'ja_JP', ar: 'ar_SA', th: 'th_TH', es: 'es_ES', fr: 'fr_FR', de: 'de_DE' }

// 根据浏览器语言自动跳转到对应语言前缀；手动选择过的语言优先
router.beforeEach((to) => {
  if (to.meta.admin) return true
  if (to.meta.lang && to.meta.lang !== 'zh') return true
  const target = getPreferredLang() || detectBrowserLang()
  if (!target || target === 'zh') return true
  const path = to.path === '/' ? `/${target}` : `/${target}${to.path}`
  return { path, query: to.query, hash: to.hash, replace: true }
})

router.afterEach((to) => {
  const lang = messages[to.meta.lang] ? to.meta.lang : 'zh'
  const key = String(to.name).replace(/-(?:en|ja|ar|th|es|fr|de)$/, '')
  const seo = messages[lang].seo[key] || messages[lang].seo.home
  const url = SITE_URL + to.path

  // 管理后台不参与收录，也不套用公开页的 SEO 文案
  if (to.meta.admin) {
    document.title = '管理后台 · GH-Proxy'
    document.documentElement.lang = 'zh-CN'
    document.documentElement.dir = 'ltr'
    setMeta('name', 'robots', 'noindex,nofollow')
    return
  }
  setMeta('name', 'robots', 'index, follow')

  document.title = seo.title
  document.documentElement.lang = HTML_LANG[lang] || 'zh-CN'
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'

  setMeta('name', 'description', seo.description)
  setMeta('property', 'og:title', seo.title)
  setMeta('property', 'og:description', seo.description)
  setMeta('property', 'og:url', url)
  setMeta('property', 'og:locale', OG_LOCALE[lang] || 'zh_CN')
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
