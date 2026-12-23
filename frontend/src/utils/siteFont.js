import { ref } from 'vue'

export const SITE_FONT_OPTIONS = [
  { id: 'harmony', name: '鸿蒙字体', family: "'HarmonyOS Sans SC'", note: 'HarmonyOS Sans SC · 均衡清晰' },
  { id: 'misans', name: '小米字体', family: "'MiSans'", note: 'MiSans · 简洁现代' },
  { id: 'oppo', name: 'OPPO 字体', family: "'OPPO Sans 4.0'", note: 'OPPO Sans 4.0 · 圆润开阔' },
]

export const SITE_FONT_FILES = {
  harmony: ['/fonts/harmony/HarmonyOS_Sans_SC_Regular.woff2', '/fonts/harmony/HarmonyOS_Sans_SC_Bold.woff2'],
  misans: ['/fonts/misans/MiSans-Regular.woff2', '/fonts/misans/MiSans-Bold.woff2'],
  oppo: ['/fonts/oppo/OPPOSans4-Regular.woff2', '/fonts/oppo/OPPOSans4-Bold.woff2'],
}

const VALID = new Set(Object.keys(SITE_FONT_FILES))

export function normalizeSiteFont(code) {
  return VALID.has(code) ? code : 'harmony'
}

export function siteFontFamily(code) {
  return (SITE_FONT_OPTIONS.find((f) => f.id === normalizeSiteFont(code)) || SITE_FONT_OPTIONS[0]).family
}

function cachedFont() {
  if (typeof document === 'undefined') return 'harmony'
  const attr = document.documentElement.dataset.siteFont
  if (VALID.has(attr)) return attr
  try {
    return normalizeSiteFont(localStorage.getItem('gh-site-font'))
  } catch {
    return 'harmony'
  }
}

export const siteFont = ref(cachedFont())

export function applySiteFont(code) {
  const id = normalizeSiteFont(code)
  siteFont.value = id
  if (typeof document !== 'undefined') document.documentElement.dataset.siteFont = id
  try {
    localStorage.setItem('gh-site-font', id)
  } catch {
    /* 隐私模式忽略 */
  }
}
