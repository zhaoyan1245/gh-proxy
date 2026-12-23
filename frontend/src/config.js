// 站点公开域名（静态产物内联，避免运行时再请求配置）
export const SITE_URL = 'https://gh.gpt6666.org'
export const EDGE_URL = 'https://cf-proxy.gpt6666.org'

// 开源仓库地址（页脚入口）；fork 后改成你自己的仓库
export const REPO_URL = 'https://github.com/zhaoyan1245/gh-proxy'

// 双加速节点：主站香港 VPS（直连上游）与 Cloudflare Worker 边缘节点
export const NODES = [
  { id: 'main', url: SITE_URL, label: { zh: '主站 VPS', en: 'Main VPS', ja: 'メイン VPS', ar: 'VPS الرئيسي', th: 'VPS หลัก', es: 'VPS principal', fr: 'VPS principal', de: 'Haupt-VPS' } },
  { id: 'edge', url: EDGE_URL, label: { zh: 'CF 边缘', en: 'CF Edge', ja: 'CF エッジ', ar: 'حافة CF', th: 'ขอบ CF', es: 'Borde CF', fr: 'Bord CF', de: 'CF-Edge' } },
]
