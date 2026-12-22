import { ref, computed } from 'vue'
import { NODES } from '../config'

const STORAGE_KEY = 'gh-proxy-node'

// 模块级单例：全站共享当前选中的加速节点，刷新后保留
const nodeId = ref('main')

function load() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (NODES.some((n) => n.id === stored)) nodeId.value = stored
  } catch (e) { /* 隐私模式 / 无 localStorage 时忽略 */ }
}
load()

export function useProxyNode() {
  const node = computed(() => NODES.find((n) => n.id === nodeId.value) || NODES[0])
  const nodeUrl = computed(() => node.value.url)

  function setNode(id) {
    if (!NODES.some((n) => n.id === id)) return
    nodeId.value = id
    try { localStorage.setItem(STORAGE_KEY, id) } catch (e) { /* ignore */ }
  }

  return { NODES, nodeId, node, nodeUrl, setNode }
}
