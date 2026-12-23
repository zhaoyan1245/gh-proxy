import { ref } from 'vue'

// 公开广告配置：同一次页面生命周期内只请求一次 /api/ads，多个广告位共享结果
const items = ref([])
const loaded = ref(false)
const loading = ref(false)
let pending = null

async function loadAds(force = false) {
  if (loaded.value && !force) return
  if (pending && !force) return pending
  loading.value = true
  pending = (async () => {
    try {
      const r = await fetch('/api/ads', { headers: { accept: 'application/json' }, cache: 'no-store' })
      if (!r.ok) throw new Error('ads_fetch_failed')
      const d = await r.json()
      items.value = Array.isArray(d.items) ? d.items : []
    } catch {
      items.value = []
    } finally {
      loaded.value = true
      loading.value = false
      pending = null
    }
  })()
  return pending
}

export function useAds() {
  return { ads: items, loaded, loading, loadAds }
}
