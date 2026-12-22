import { ref } from 'vue'
import { NODES } from '../config'

// 手动触发的轻量测速：/health 测往返延迟，/speedtest 拉取固定内存数据测下行带宽。
// 仅在用户点击时运行，不做后台轮询，不采集 IP/UA。

const PING_TIMES = 3
const PING_TIMEOUT_MS = 8000
const DOWNLOAD_BYTES = 5 * 1024 * 1024
const DOWNLOAD_TIMEOUT_MS = 25000

function idleState() {
  return { state: 'idle', ping: null, mbps: null }
}

// 模块级单例：切换路由后保留最近一次测速结果
const results = ref(Object.fromEntries(NODES.map((n) => [n.id, idleState()])))
const running = ref(false)
let runSeq = 0

function patch(id, patchValue) {
  results.value = {
    ...results.value,
    [id]: { ...results.value[id], ...patchValue },
  }
}

async function pingOnce(base) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), PING_TIMEOUT_MS)
  const started = performance.now()
  try {
    const res = await fetch(`${base}/health?_=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
      signal: ctrl.signal,
    })
    if (!res.ok) throw new Error(`health ${res.status}`)
    await res.text()
    return performance.now() - started
  } finally {
    clearTimeout(timer)
  }
}

async function measurePing(base) {
  let best = Infinity
  for (let i = 0; i < PING_TIMES; i += 1) {
    try {
      const ms = await pingOnce(base)
      if (Number.isFinite(ms) && ms < best) best = ms
    } catch {
      // 单次失败继续尝试剩余次数
    }
  }
  return Number.isFinite(best) ? Math.round(best) : null
}

async function measureDownload(base) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), DOWNLOAD_TIMEOUT_MS)
  const started = performance.now()
  let received = 0
  try {
    const res = await fetch(
      `${base}/speedtest?bytes=${DOWNLOAD_BYTES}&_=${Date.now()}`,
      { method: 'GET', cache: 'no-store', signal: ctrl.signal },
    )
    if (!res.ok || !res.body) throw new Error(`speedtest ${res.status}`)

    const reader = res.body.getReader()
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      if (value) received += value.length
    }

    const seconds = (performance.now() - started) / 1000
    // 被中间截断（如限流/超时）则不采信带宽
    if (seconds <= 0 || received < DOWNLOAD_BYTES * 0.9) return null
    return (received * 8) / seconds / 1e6
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

async function runAll() {
  if (running.value) return
  const seq = ++runSeq
  running.value = true

  for (const node of NODES) {
    if (seq !== runSeq) return
    patch(node.id, { state: 'ping', ping: null, mbps: null })

    const ping = await measurePing(node.url)
    if (seq !== runSeq) return
    if (ping == null) {
      patch(node.id, { state: 'error', ping: null, mbps: null })
      continue
    }

    patch(node.id, { state: 'download', ping, mbps: null })
    const mbps = await measureDownload(node.url)
    if (seq !== runSeq) return

    patch(node.id, {
      state: mbps == null ? 'error' : 'done',
      ping,
      mbps: mbps == null ? null : Math.round(mbps * 10) / 10,
    })
  }

  if (seq === runSeq) running.value = false
}

export function useSpeedTest() {
  return { results, running, runAll }
}
