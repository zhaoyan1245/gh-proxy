<div align="center">

# GH-Proxy

### 一站式开发者加速网关

GitHub 下载与仓库解析 · 多镜像仓库 · npm 依赖 · 节点测速 · SourceForge · 在线表格转 JSON

[![License: MIT](https://img.shields.io/badge/License-MIT-2ea44f?style=flat-square)](./LICENSE)
![Node.js 22](https://img.shields.io/badge/Node.js-22-339933?style=flat-square&logo=node.js&logoColor=white)
![Vue 3.5](https://img.shields.io/badge/Vue-3.5-42b883?style=flat-square&logo=vuedotjs&logoColor=white)
![Vite 5](https://img.shields.io/badge/Vite-5-646cff?style=flat-square&logo=vite&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-ready-2496ed?style=flat-square&logo=docker&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-f38020?style=flat-square&logo=cloudflareworkers&logoColor=white)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen?style=flat-square)](https://github.com/zhaoyan1245/gh-proxy/pulls)

[在线体验](https://gh.gpt6666.org) · [使用指南](https://gh.gpt6666.org/guide) · [常见问题](https://gh.gpt6666.org/faq) · [流量统计](https://gh.gpt6666.org/analytics)

<br/>

<img src="docs/screenshots/home.png" alt="GH-Proxy 首页：链接转换器与节点测速" width="880"/>

</div>

---

## 目录

- [项目简介](#项目简介)
- [界面预览](#界面预览)
- [功能矩阵](#功能矩阵)
- [系统架构](#系统架构)
- [快速开始](#快速开始docker-compose)
- [本地开发](#本地开发)
- [环境变量](#环境变量)
- [HTTP 接口](#http-接口)
- [安全与隐私](#安全与隐私)
- [Cloudflare Worker 边缘节点](#cloudflare-worker-边缘节点)
- [反向代理要点](#反向代理要点)
- [前端站点配置](#前端站点配置)
- [目录结构](#目录结构)
- [免责声明](#免责声明)
- [License](#license)

## 项目简介

GH-Proxy 是一个完全自建的开发者加速站：前端为 Vue 3 + Vite 单页应用（中英双语、亮/暗主题、响应式与移动端汉堡菜单），后端为 Node.js 22 零依赖流式代理，支持 Docker 一键部署；另提供可独立部署到 Cloudflare Workers 的边缘节点，组成「VPS 主站 + CF 边缘」双节点。

> 本项目仅用于学习交流与个人部署，请遵守各上游服务条款与当地法律法规，勿用于代理违法或侵权内容。

## 界面预览

<div align="center">

<img src="docs/screenshots/speedtest.png" alt="双节点延迟与下载速率测速" width="840"/>

<sub>首页内置节点测速：延迟取多次健康检查最优值，带宽通过内存测试流估算，手动触发、不记录 IP。</sub>

<br/><br/>

<img src="docs/screenshots/npm.png" alt="npm 依赖加速配置页" width="840"/>

<sub>npm 只读镜像：元数据 tarball 地址自动改写，integrity / shasum 原样透传。</sub>

<br/><br/>

<img src="docs/screenshots/analytics.png" alt="流量统计与安全拦截面板" width="840"/>

<sub>流量统计：双节点请求量、转发字节、服务分类、状态码与安全拦截聚合，仅内存计数。</sub>

</div>

## 功能矩阵

| 模块 | 能力 | 入口 / 协议 |
| --- | --- | --- |
| **GitHub 加速** | Release / Raw / Archive / Gist / Clone（含 Git smart HTTP），支持 Range 断点续传、302 跟随、大文件流式不落盘 | 粘贴链接生成直链 / `git clone` / `wget` / `curl` 命令 |
| **仓库解析** | Releases 资产、分支/Tag 源码打包、README 渲染并加速其中图片 | 首页解析面板，后端聚合 GitHub API |
| **容器镜像加速** | 一套端点兼容 Docker Hub、GHCR、GCR、Quay 的 Registry V2 协议，自动换取匿名令牌，分层 blob 流式透传 | `/v2/<registry>/...`，可写入 `registry-mirrors` |
| **npm 依赖加速** | 只读代理包元数据与 tarball，改写 `dist.tarball` 回本站，完整性校验不变；提供 `.npmrc` / 单次安装 / CI 配置 | `/npm/<pkg>`，配置页 `/npm` |
| **节点测速** | 主站与边缘节点的健康检查延迟、内存流下载带宽估算，结果可直接用于切换节点 | 首页测速面板；`/health`、`/speedtest` |
| **SourceForge** | 项目 / RSS / 文件路径解析，输出文件名、版本、大小、更新时间与直链，RSS 优先、HTML 兜底 | `/sourceforge`、`/api/sf` |
| **表格转 JSON** | 公开 Google Sheets 免登录转 JSON，表头自动映射字段，支持原始值切换 | `/opensheet`、`/api/sheets` |
| **流量统计** | 双节点请求分类、状态码、转发字节、近 60 分钟趋势与安全拦截计数，重启归零 | `/analytics`、`/api/stats` |
| **安全防护** | 防盗链、分层令牌桶限流、单 IP / 全局并发槽、可选日出站配额、安全响应头、容器资源上限 | 纯内存，可经环境变量开关与调参 |

前端还包含：鸿蒙 HarmonyOS Sans 分片字体、药丸 Dock 与「加速服务」下拉、移动端汉堡折叠菜单、全站 SEO（独立 title/description、OG/Twitter Card、canonical、sitemap），以及关于 / 服务条款 / 隐私政策页面。

## 系统架构

```mermaid
flowchart LR
    User[浏览器 / CLI / CI]
    Main["主站节点<br/>Node.js 22 零依赖流式服务<br/>Docker · 仅绑定 127.0.0.1"]
    Edge["可选边缘节点<br/>Cloudflare Worker<br/>worker/ 目录"]
    Up["GitHub · Docker Hub · GHCR · GCR · Quay<br/>npm registry · SourceForge · Google Sheets"]

    User --> Main
    User --> Edge
    Main --> Up
    Edge --> Up
```

- **主站**：完整功能（含 npm 代理、聚合 API、静态站点与统计），由前置 Nginx / OpenResty / Caddy 终止 HTTPS。
- **边缘节点**：`worker/worker.js` 提供 GitHub / Registry / SourceForge 代理、测速与边缘防护，可在前端节点开关中作为 `CF 边缘` 接入；npm 与聚合 API 当前仅主站提供。

## 快速开始（Docker Compose）

```bash
git clone https://github.com/zhaoyan1245/gh-proxy.git
cd gh-proxy

# 1. 构建前端
cd frontend
npm install
npm run build          # 产物在 frontend/dist
cd ..

# 2. 准备站点目录（compose 默认只读挂载 ./site-dist）
mkdir -p site-dist
cp -r frontend/dist/* site-dist/

# 3. 构建并启动后端
docker compose up -d --build
```

容器仅监听本机 `127.0.0.1:18083`，请使用反向代理提供 HTTPS。

**更新方式**

- 仅前端改动：重新 `npm run build`，同步 `site-dist/` 内容（建议先清理上一版带内容哈希的 `assets/` 孤儿文件）。
- 改动 `server/node-proxy.mjs`、`docker-compose.yml` 或 `Dockerfile`：需执行 `docker compose up -d --build` 重建镜像。

## 本地开发

```bash
# 前端热更新（http://localhost:5173）
cd frontend
npm install
npm run dev

# 另开终端运行后端（SPA 回退 + /api + /v2 + /npm + /speedtest）
SITE_DIR=$PWD/frontend/dist PORT=18102 node server/node-proxy.mjs
```

## 环境变量

后端所有配置均有默认值，可通过 `.env`、`docker-compose.yml` 或部署面板注入。`.gitignore` 默认忽略 `.env*`（保留 `.env.example`）。

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `8080`（镜像内） | 监听端口；compose 映射到宿主机 `18083`。 |
| `SITE_DIR` | `/app/dist` | 前端静态产物目录，不存在时仅提供 API。 |
| `GH_TOKEN` | 空 | 可选 GitHub PAT，提高 `api.github.com` 限额；**切勿提交到仓库**。 |
| `SECURITY_ENABLED` | `1` | 安全防护总开关，设为 `0` 旁路全部防护。 |
| `HOTLINK_ENABLED` | `1` | 防盗链开关。 |
| `HOTLINK_MODE` | `block` | `block` 拦截跨站嵌入；`log` 为观察模式（不落地访问日志）。 |
| `HOTLINK_ALLOW` | 空 | 额外允许的 Referer 域名，逗号分隔；`.` 前缀按后缀匹配。 |
| `RATE_API_PER_MIN` | `60` | `/api/*` 每 IP 每分钟令牌数（约允许 1.5 倍突发）。 |
| `RATE_REGISTRY_PER_MIN` | `240` | `/v2/*` Registry 请求速率。 |
| `RATE_NPM_PER_MIN` | `1200` | `/npm/*` 请求速率（依赖树并发元数据与 tarball 较多）。 |
| `RATE_SPEED_PER_MIN` | `20` | `/speedtest` 测速流速率（测速消耗出站带宽，阈值从紧）。 |
| `RATE_DOWNLOAD_PER_MIN` | `300` | 代理下载请求速率。 |
| `RATE_STATIC_PER_MIN` | `600` | 静态资源请求速率。 |
| `MAX_DOWNLOAD_CONCURRENCY_PER_IP` | `24` | 单 IP 同时进行的下载 / 镜像层流连接数。 |
| `MAX_GLOBAL_STREAMS` | `256` | 全进程并发流上限。 |
| `DAILY_BYTES_PER_IP` | `0` | 每 IP 每个 UTC 日出站字节上限，`0` 关闭；如 `53687091200` 为 50 GiB。 |
| `RATE_WHITELIST_IPS` | 空 | 不限流 IP，逗号分隔；回环地址自动放行。 |
| `TRUST_PROXY` | `1` | 是否信任反代写入的 `X-Real-IP` / `X-Forwarded-For`。 |
| `CLIENT_IP_HEADER` | `x-real-ip` | 取真实 IP 的优先头；`x-forwarded-for` 时取 XFF 最右侧。 |
| `NPM_UPSTREAM` | `https://registry.npmjs.org` | npm 只读镜像上游 registry。 |
| `NPM_PUBLIC_BASE` | 空 | 改写 `dist.tarball` 使用的对外 origin；留空按转发头 / Host 推导。 |
| `NPM_META_MAX_BYTES` | `67108864` | 允许缓冲并改写地址的最大元数据体积（64 MiB），超限流式透传。 |
| `SPEEDTEST_DEFAULT_BYTES` | `5242880` | `/speedtest` 默认下发字节（5 MiB）。 |
| `SPEEDTEST_MAX_BYTES` | `26214400` | `/speedtest?bytes=` 最大下发字节（25 MiB），超出截断。 |

## HTTP 接口

**聚合 API**（JSON，短 TTL 内存缓存）

```text
GET /api/releases?repo=owner/name     # Release 与资产
GET /api/branches?repo=owner/name     # 分支 / Tag 与默认分支
GET /api/readme?repo=owner/name       # README 原文
GET /api/sf?url=<SourceForge 地址>     # SourceForge 解析（也支持 project/path）
GET /api/sheets?id=<ID>&sheet=<名称>&raw=0|1
GET /api/stats                        # 流量与安全聚合快照
```

**容器镜像代理**

```text
/v2/<registry>/<repo>/manifests/<ref>
/v2/<registry>/<repo>/blobs/<digest>
/v2/<registry>/<repo>/tags/list
```

**npm 只读代理**（配置页 `/npm`；裸 `/npm`、`/npm/` 为前端页面）

```text
/npm/<package>
/npm/<package>/<version>
/npm/<package>/-/<tarball>.tgz
/npm/-/ping
```

**节点测速与存活探测**（不回源，内存生成；仅 GET/HEAD，归入 `speed` 防护与统计分类）

```text
/health                     # 轻量存活检查
/speedtest?bytes=5242880    # 下载测速数据，缺省 5 MiB、上限 25 MiB
```

常见错误码：`400 invalid_repo`、`403 hotlink_blocked`、`404 not_found`、`429 rate_limited`、`503 too_many_streams`。

## 安全与隐私

后端防护层全部基于内存，不写磁盘、不保存访问者 IP / User-Agent / 目标仓库名，计数随容器重启清零：

- **防盗链**：仅当「外站 Referer」与明确的嵌入型 `Sec-Fetch-Dest`（`image`/`video`/`script`/`iframe` 等）同时成立才拦截；地址栏跳转、空 Referer、`git clone`、`docker pull`、`curl` 等一律放行。
- **分层限流**：按真实客户端 IP 对 API、Registry、npm、测速、下载、静态资源分别使用令牌桶，超限返回 `429` 与 `Retry-After`。
- **并发与配额**：限制单 IP / 全局流式并发（`503`），可选按实际下发字节统计每 IP 日出站量（`429`）。
- **拦截计数**：按 `hotlink` / `rate` / `busy` / `quota` 聚合到 `/api/stats` 的 `security` 字段并在统计页展示。
- **安全头与资源上限**：页面与 `/api/*` 返回 `X-Content-Type-Options`、`Referrer-Policy`、`X-Frame-Options`；compose 默认 `mem_limit: 512m`、`cpus: "1.0"`。

> 位于反向代理之后时，需由反代设置 `X-Real-IP` 或 `X-Forwarded-For`，否则所有访客可能共享同一限流桶；若直接暴露端口，应设置 `TRUST_PROXY=0`。

## Cloudflare Worker 边缘节点

`worker/` 目录是可独立部署的边缘版本，零运行时依赖，与主站保持相同的 URL 协议（`/<上游链接>`、`/v2/*`、`/speedtest`、`/health`、`/stats`）：

```bash
cd worker
npm install          # 或直接使用 npx wrangler
npx wrangler login
npx wrangler deploy

# 可选：提高 GitHub API 配额（加密 Secret，勿写入配置）
npx wrangler secret put GH_TOKEN
```

可选绑定 KV Namespace（`STATS_KV`）以跨 isolate 聚合 `/stats`，详见 [`worker/README.md`](./worker/README.md) 与 `worker/wrangler.toml` 注释；未绑定时退化为单实例内存统计。Worker 同样内置防盗链与边缘令牌桶，可用 `SECURITY_ENABLED`、`HOTLINK_*`、`RATE_*_PER_MIN` 调整。受 Workers 模型限制，其限流按 isolate 近似生效，全局精确策略建议叠加 Cloudflare 平台规则。

双节点在前端 `frontend/src/config.js` 的 `NODES` 中维护，测速面板与顶栏节点开关共享同一选择状态。

## 反向代理要点

大文件下载与镜像分层对缓冲敏感，前置 Nginx / OpenResty 建议：

```nginx
proxy_buffering off;
proxy_request_buffering off;
client_max_body_size 0;
proxy_read_timeout 3600s;
```

并透传 `Range` / `If-Range`、对下载路径关闭 gzip。带内容哈希的 `assets/*` 由后端设置 `max-age=31536000, immutable`；HTML、`robots.txt`、`sitemap.xml` 使用 `no-cache`；`/api/*`、`/v2/*`、`/npm/*` 不缓存。

## 前端站点配置

站点域名与节点集中在 `frontend/src/config.js`：

```js
export const SITE_URL = 'https://your-domain.example'
export const EDGE_URL = 'https://edge.your-domain.example' // 可选 CF Worker
export const REPO_URL = 'https://github.com/zhaoyan1245/gh-proxy'
```

fork 为自己的站点时，还需替换 `frontend/src/i18n/index.js`、`frontend/src/router/index.js`、`frontend/public/sitemap.xml` 与 `robots.txt` 中的演示域名。

## 目录结构

```text
gh-proxy/
├── docs/
│   └── screenshots/         # README 界面截图
├── frontend/                # Vue 3 + Vite 5 SPA
│   ├── public/              # robots.txt、sitemap.xml、OG 图等
│   └── src/
│       ├── components/      # 链接转换、仓库解析、节点测速等组件
│       ├── composables/     # 主题、加速节点、测速等组合式状态
│       ├── i18n/            # 中英文字典
│       ├── views/           # 首页 / 指南 / FAQ / Docker / NPM / SF / 表格 / 统计 / 法务页
│       ├── App.vue          # 药丸 Dock、下拉菜单、移动汉堡、页脚
│       └── config.js        # 站点域名、节点、仓库地址
├── server/
│   └── node-proxy.mjs       # 零依赖后端：反代、聚合 API、Registry、npm、测速、统计、静态服务
├── worker/                  # 可选 Cloudflare Worker 边缘节点
│   ├── worker.js
│   ├── wrangler.toml
│   ├── package.json
│   └── README.md
├── Dockerfile
├── docker-compose.yml
└── README.md
```

## 免责声明

1. 本项目仅用于学习、研究与个人网络加速，请遵守 GitHub、Docker Hub、npm、SourceForge、Google 等上游服务条款及当地法律法规。
2. 不对任何代理内容的合法性、准确性、可用性负责；请勿用于分发盗版、恶意软件或侵权数据。
3. 公共部署建议自行增加限流、滥用监控与访问控制，避免被上游封禁或产生超额流量费用。
4. 高峰期上游可能按出口 IP 限流（403 / 429），配置 `GH_TOKEN` 可提高 GitHub API 配额。

## License

[MIT](./LICENSE)
