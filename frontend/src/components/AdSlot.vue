<script setup>
import { computed, onMounted, watch, nextTick } from 'vue'
import { useI18n } from '../i18n'
import { useAds } from '../composables/useAds'
import { toGoUrl } from '../utils/go'
import { siteFont, siteFontFamily } from '../utils/siteFont'

const props = defineProps({
  slot: { type: String, required: true },
})

const { t } = useI18n()
const { ads, loadAds } = useAds()

onMounted(() => {
  loadAds()
})

const slotAds = computed(() => ads.value.filter((a) => a.slot === props.slot))

// 匿名曝光/点击上报：同标签页会话内每条广告只计一次曝光，失败静默忽略
function track(event, id) {
  if (!id) return
  try {
    if (event === 'view') {
      const key = `gh-ad-view:${id}`
      if (sessionStorage.getItem(key)) return
      sessionStorage.setItem(key, '1')
    }
    const body = JSON.stringify({ id, event })
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: 'application/json' })
      if (navigator.sendBeacon('/api/ads/hit', blob)) return
    }
    fetch('/api/ads/hit', {
      method: 'POST',
      keepalive: true,
      headers: { 'content-type': 'application/json' },
      body,
    }).catch(() => {})
  } catch {
    /* 统计失败不影响广告展示 */
  }
}

watch(
  slotAds,
  (list) => {
    if (!list.length) return
    nextTick(() => {
      list.forEach((ad) => track('view', ad.id))
    })
  },
  { immediate: true },
)

function adHref(ad) {
  return ad.linkUrl ? toGoUrl(ad.linkUrl) : undefined
}

function linkAttrs(ad) {
  return ad.newTab ? { target: '_blank', rel: 'noopener noreferrer sponsored' } : { rel: 'sponsored' }
}

function htmlDoc(ad) {
  let safe = String(ad.html || '')
  // HTML 广告里的静态外链也接管到站内 /go 跳转；脚本运行时动态写入的链接无法在服务端改写
  try {
    const doc = new DOMParser().parseFromString(`<body>${safe}</body>`, 'text/html')
    doc.querySelectorAll('a[href]').forEach((a) => {
      const h = a.getAttribute('href') || ''
      if (/^https?:\/\//i.test(h)) {
        a.setAttribute('href', toGoUrl(h))
        if (a.getAttribute('target') === '_blank') a.setAttribute('rel', 'noopener noreferrer sponsored')
      }
    })
    safe = doc.body.innerHTML
  } catch {
    /* 解析失败时保持原内容 */
  }
  const family = siteFontFamily(siteFont.value)
  const faces =
    siteFont.value === 'misans'
      ? `@font-face{font-family:"MiSans";src:url("/fonts/misans/MiSans-Regular.woff2") format("woff2");font-weight:400;font-display:swap}@font-face{font-family:"MiSans";src:url("/fonts/misans/MiSans-Bold.woff2") format("woff2");font-weight:700;font-display:swap}`
      : siteFont.value === 'oppo'
        ? `@font-face{font-family:"OPPO Sans 4.0";src:url("/fonts/oppo/OPPOSans4-Regular.woff2") format("woff2");font-weight:400;font-display:swap}@font-face{font-family:"OPPO Sans 4.0";src:url("/fonts/oppo/OPPOSans4-Bold.woff2") format("woff2");font-weight:700;font-display:swap}`
        : `@font-face{font-family:"HarmonyOS Sans SC";src:url("/fonts/harmony/HarmonyOS_Sans_SC_Regular.woff2") format("woff2");font-weight:400;font-display:swap}@font-face{font-family:"HarmonyOS Sans SC";src:url("/fonts/harmony/HarmonyOS_Sans_SC_Bold.woff2") format("woff2");font-weight:700;font-display:swap}`
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${faces}html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:transparent;font-family:${family},-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;}*{box-sizing:border-box;}a{color:inherit;}</style></head><body>${safe}</body></html>`
}
</script>

<template>
  <section v-if="slotAds.length" class="ad-slot" :data-slot="slot" :aria-label="t.ad.label">
    <div class="ad-head">
      <span class="ad-tag">{{ t.ad.label }}</span>
    </div>
    <div class="ad-list">
      <template v-for="ad in slotAds" :key="ad.id">
        <!-- 图片广告 -->
        <component
          :is="ad.linkUrl ? 'a' : 'div'"
          v-if="ad.type === 'image'"
          class="ad-image-card"
          :href="adHref(ad)"
          v-bind="ad.linkUrl ? linkAttrs(ad) : {}"
          @click="ad.linkUrl && track('click', ad.id)"
        >
          <img :src="ad.imageUrl" :alt="ad.alt || ad.name" loading="lazy" decoding="async" />
        </component>

        <!-- 文字广告 -->
        <a
          v-else-if="ad.type === 'text'"
          class="ad-text-card"
          :href="adHref(ad)"
          v-bind="linkAttrs(ad)"
          @click="track('click', ad.id)"
        >
          <span class="ad-text-body">
            <span class="ad-text-title">{{ ad.textTitle }}</span>
            <span v-if="ad.textBody" class="ad-text-desc">{{ ad.textBody }}</span>
          </span>
          <span class="ad-cta">
            {{ ad.cta || t.ad.cta }}
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              width="15"
              height="15"
              aria-hidden="true"
            >
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </span>
        </a>

        <!-- HTML 代码广告：沙箱 iframe，隔离样式与脚本 -->
        <iframe
          v-else-if="ad.type === 'html'"
          class="ad-html-frame"
          :srcdoc="htmlDoc(ad)"
          :title="ad.name || t.ad.label"
          :style="{ height: (Number(ad.height) || 120) + 'px' }"
          sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms"
          loading="lazy"
        ></iframe>
      </template>
    </div>
  </section>
</template>

<style scoped>
.ad-slot {
  margin: 20px 0 0;
}
.ad-head {
  display: flex;
  align-items: center;
  margin-bottom: 7px;
}
.ad-tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 12px;
  letter-spacing: 0.06em;
  color: var(--text-3);
  border: 1px solid var(--divider);
  background: var(--bg-soft);
}
.ad-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ad-image-card {
  display: block;
  overflow: hidden;
  border-radius: 16px;
  line-height: 0;
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  transition:
    border-color 0.18s,
    transform 0.18s,
    box-shadow 0.18s;
}
a.ad-image-card:hover {
  border-color: var(--brand-3);
  transform: translateY(-1px);
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.16);
  text-decoration: none;
}
.ad-image-card img {
  display: block;
  max-width: 100%;
  height: auto;
  margin: 0 auto;
}

.ad-text-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 15px 18px;
  border-radius: 16px;
  color: var(--text-1);
  text-decoration: none;
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  box-shadow: var(--card-shadow);
  transition:
    border-color 0.18s,
    transform 0.18s,
    background 0.18s;
}
.ad-text-card:hover {
  border-color: var(--brand-3);
  background: var(--hover-bg);
  transform: translateY(-1px);
  text-decoration: none;
}
.ad-text-body {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.ad-text-title {
  font-size: 14.5px;
  font-weight: 700;
  color: var(--text-1);
  line-height: 1.5;
}
.ad-text-desc {
  font-size: 13px;
  color: var(--text-2);
  line-height: 1.65;
  overflow-wrap: anywhere;
}
.ad-cta {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 7px 13px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 700;
  color: var(--brand-1);
  background: var(--icon-bg);
  border: 1px solid var(--icon-border);
  white-space: nowrap;
  transition: transform 0.18s ease;
}
.ad-text-card:hover .ad-cta {
  transform: translateX(2px);
}

.ad-html-frame {
  display: block;
  width: 100%;
  border: 0;
  border-radius: 16px;
  background: transparent;
  overflow: hidden;
}

@media (max-width: 600px) {
  .ad-slot {
    margin-top: 16px;
  }
  .ad-text-card {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
    padding: 14px 15px;
  }
  .ad-text-title {
    font-size: 14px;
  }
  .ad-cta {
    padding: 6px 11px;
  }
}
</style>
