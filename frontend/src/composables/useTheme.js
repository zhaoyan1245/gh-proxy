import { ref, computed, onMounted, onUnmounted } from 'vue'

const STORAGE_KEY = 'gh-theme'
const theme = ref('dark')
let media = null
let mediaListener = null

function systemTheme() {
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

function apply(next) {
  theme.value = next
  const root = document.documentElement
  root.dataset.theme = next
  root.style.colorScheme = next
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', next === 'light' ? '#f2f7fc' : '#0e1c2e')
}

function init() {
  let stored = null
  try { stored = localStorage.getItem(STORAGE_KEY) } catch (e) { /* ignore */ }
  const resolved = stored === 'light' || stored === 'dark' ? stored : systemTheme()
  apply(resolved)

  media = window.matchMedia('(prefers-color-scheme: light)')
  mediaListener = (e) => {
    let stored = null
    try { stored = localStorage.getItem(STORAGE_KEY) } catch (err) { /* ignore */ }
    if (stored !== 'light' && stored !== 'dark') {
      apply(e.matches ? 'light' : 'dark')
    }
  }
  media.addEventListener('change', mediaListener)
}

let initialized = false

export function useTheme() {
  onMounted(() => {
    if (!initialized) {
      init()
      initialized = true
    }
  })
  onUnmounted(() => {
    if (media && mediaListener) media.removeEventListener('change', mediaListener)
  })

  const isDark = computed(() => theme.value === 'dark')

  function toggle() {
    const next = theme.value === 'light' ? 'dark' : 'light'
    try { localStorage.setItem(STORAGE_KEY, next) } catch (e) { /* ignore */ }
    apply(next)
  }

  return { theme, isDark, toggle }
}
