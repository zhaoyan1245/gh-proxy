# GH-Proxy

自建的一站式开发者加速站：GitHub 下载 / 克隆 / 仓库解析、Docker 等多镜像仓库加速、SourceForge 直链解析、在线表格转 JSON，以及不记录隐私的流量统计。

- 在线演示：<https://gh.gpt6666.org>
- 边缘节点（可选）：<https://cf-proxy.gpt6666.org>
- 前端：Vue 3 + Vite 5 单页应用，中英双语，亮 / 暗 / 跟随系统主题，药丸 Dock 与全断点响应式布局
- 后端：Node.js 22 零依赖流式代理，Docker 一键部署

> 本项目仅用于学习交流与个人部署。请遵守各上游服务条款，勿用于代理违法或侵权内容。

## 功能特性

### GitHub 加速

- Release、Raw、Archive（zip / tar.gz）、Gist、Clone（含 Git smart HTTP）代理下载。
- 域名白名单（`github.com`、`raw.githubusercontent.com`、`codeload.github.com`、`objects.githubusercontent.com` 等），不做开放代理。
- 支持 `Range` 断点续传（206）、Release 302 跳转跟随、大文件流式转发不落盘。
- 私有仓库可透传 `Authorization`；带凭据或带 Range 的请求不写缓存。
- 仓库解析：粘贴仓库链接后，通过三个标签页查看
  - **Releases**：版本、资产大小、下载量与多镜像下载按钮；
  - **分支源码**：分支 / Tag 源码打包；
  - **README**：渲染文档并加速其中的图片链接。

### 容器镜像加速

一个端点兼容多个 Registry V2 协议，服务端代为换取匿名令牌，镜像分层（blob）流式透传：

| 前缀 | 上游 |
| --- | --- |
| `/v2/docker/...`（或直接 `/v2/...`） | Docker Hub `registry-1.docker.io` |
| `/v2/ghcr/...` | GitHub Container Registry `ghcr.io` |
| `/v2/gcr/...` | Google Container Registry `gcr.io` |
| `/v2/quay/...` | Quay `quay.io` |

Docker Hub 可直接作为 `registry-mirrors` 写入 `daemon.json`，页面 `/docker` 提供配置示例与校验命令。

### SourceForge 下载解析

- 粘贴项目地址或 RSS / 文件路径，自动解析文件名、版本、大小、更新时间与直链。
- 优先读取项目 RSS（含文件大小与 MD5），失败时回退 HTML 目录解析；结果内存缓存，遇到上游人机挑战时给出降级提示。

### 表格转 JSON（OpenSheet）

- 公开 Google Sheets 免登录转为 JSON：`/api/sheets?id=<表格ID>&sheet=<工作表>&raw=1`。
- 自动把表头映射为字段名，支持原始值 / 格式化值切换。

### 流量统计

- `/analytics` 页面展示请求分类、状态码与流量趋势；主站与 Cloudflare 边缘节点数据可分别查看。
- 统计只做聚合计数，**不记录访问者 IP、User-Agent 或具体仓库名**；后端不写磁盘，计数仅存于容器内存（重启归零）。

### 前端体验

- 鸿蒙 HarmonyOS Sans 全站字体（拉丁 + 中文，unicode-range 分片按需加载）。
- 药丸 Dock 导航、「加速服务」下拉菜单、移动端汉堡式文档目录。
- 全站 SEO：每页独立 title / description、Open Graph / Twitter Card、canonical、robots.txt、sitemap.xml。
- 关于、服务条款、隐私政策等静态页齐备。

## 技术栈

- **前端**：Vue 3.5、Vue Router 4（history 模式）、markdown-it、Vite 5；无 UI 组件库，样式为手写 CSS 变量与玻璃拟态。
- **后端**：Node.js 22，仅使用内置模块（`http` / `fetch` / `stream` 等），无 npm 运行时依赖。
- **部署**：Docker（`node:22-alpine`，以非 root 用户运行，内置 healthcheck），前端产物只读挂载。
- **可选边缘节点**：`worker.js` + `wrangler.toml`，可部署到 Cloudflare Workers。

## 快速开始（Docker Compose）

```bash
git clone https://github.com/zhaoyan1245/gh-proxy.git
cd gh-proxy

# 1. 构建前端
cd frontend
npm install
npm run build          # 产物在 frontend/dist
cd ..

# 2. 准备站点目录（compose 默认挂载 ./site-dist）
mkdir -p site-dist
cp -r frontend/dist/* site-dist/

# 3. 启动后端
docker compose up -d --build
```

容器仅监听本机 `127.0.0.1:18083`，由前置 Nginx / OpenResty / Caddy 等反向代理提供 HTTPS。

更新前端时，重新 `npm run build` 并同步 `site-dist/` 内容即可（建议清理上一版带 hash 的 `assets/index-*.js、*.css` 孤儿文件）；更新 `server/node-proxy.mjs` 后需要 `docker compose up -d --build` 重建镜像。

## 本地开发

```bash
# 前端热更新
cd frontend
npm install
npm run dev            # http://localhost:5173

# 另开终端，本地后端（SPA 回退 + /api + /v2 代理）
SITE_DIR=$PWD/frontend/dist PORT=18102 node server/node-proxy.mjs
```

## 环境变量

后端读取以下变量（均有默认值）：

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `8080`（镜像内） | 监听端口；compose 映射到宿主机 `18083`。 |
| `SITE_DIR` | `/app/dist` | 前端静态产物目录，不存在时仅提供 API。 |
| `GH_TOKEN` | 空 | 可选的 GitHub PAT，用于提高 `api.github.com` 限额；**不要把带权限的 Token 提交到仓库**。 |
| `SECURITY_ENABLED` | `1` | 安全防护总开关，设为 `0` 完全旁路（限流/防盗链/并发/配额全部关闭）。 |
| `HOTLINK_ENABLED` | `1` | 防盗链开关。 |
| `HOTLINK_MODE` | `block` | `block` 拦截跨站嵌入；`log` 为观察模式（当前不落地访问日志）。 |
| `HOTLINK_ALLOW` | 空 | 额外允许的 Referer 域名，逗号分隔；以 `.` 开头按后缀匹配，如 `.example.com`。 |
| `RATE_API_PER_MIN` | `60` | `/api/*` 每 IP 每分钟令牌数（约允许 1.5 倍突发）。 |
| `RATE_REGISTRY_PER_MIN` | `240` | `/v2/*` Registry 请求速率。 |
| `RATE_DOWNLOAD_PER_MIN` | `300` | 代理下载请求速率。 |
| `RATE_STATIC_PER_MIN` | `600` | 静态资源请求速率。 |
| `MAX_DOWNLOAD_CONCURRENCY_PER_IP` | `24` | 单 IP 同时进行的下载 / 镜像层流连接数。 |
| `MAX_GLOBAL_STREAMS` | `256` | 全进程并发流上限，保护带宽与连接数。 |
| `DAILY_BYTES_PER_IP` | `0` | 每 IP 每个 UTC 日出站字节上限，`0` 关闭；如 `53687091200` 为 50 GiB。 |
| `RATE_WHITELIST_IPS` | 空 | 不限流的 IP，逗号分隔；回环地址自动放行。 |
| `TRUST_PROXY` | `1` | 是否信任反代写入的 `X-Real-IP` / `X-Forwarded-For`。 |
| `CLIENT_IP_HEADER` | `x-real-ip` | 取真实 IP 的优先头；设为 `x-forwarded-for` 时取 XFF 最右侧（可信反代追加的地址）。 |

`GH_TOKEN` 可写在 `docker-compose.yml` 同级的 `.env` 或部署平台的密钥管理中，`.gitignore` 已默认忽略 `.env*`。其余阈值同样可通过 `.env` 或 1Panel 环境变量覆盖。

## 防盗链与防刷

后端内置零依赖、纯内存的防护层（不写磁盘、不记录访问者 IP / UA / 具体 URL，重启计数清零）：

- **防盗链**：仅当请求同时满足「外站 Referer」与「明确的嵌入型 `Sec-Fetch-Dest`（`image`/`video`/`script`/`iframe` 等）」时返回 `403`。浏览器地址栏与外站链接跳转（`Sec-Fetch-Dest: document`）、空 Referer、`git clone`、`docker pull`、`curl`/`wget` 等命令行一律放行，避免误伤正常分享与自动化使用。
- **分层限流**：按真实客户端 IP 对 API、Registry、下载、静态资源分别使用令牌桶；超限返回 `429` 与 `Retry-After`。
- **并发控制**：限制单 IP 与全局的流式下载 / 镜像层并发连接数，超限返回 `503`，响应结束或中断即释放槽位。
- **流量配额（可选）**：设置 `DAILY_BYTES_PER_IP` 后按实际下发字节统计每 IP 日出站量，超额对新下载返回 `429`；默认关闭，避免影响多线程大文件下载。
- **拦截原因计数**：各类拦截按原因累计到 `GET /api/stats` 的 `security` 字段（`hotlink` / `rate` / `busy` / `quota`），流量统计页直接展示；仍只做聚合计数，不保存 IP、UA 或目标地址。
- **基础安全响应头**：本站页面与 `/api/*` 默认返回 `X-Content-Type-Options: nosniff`、`Referrer-Policy: strict-origin-when-cross-origin`、`X-Frame-Options: SAMEORIGIN`。下载透传流与 Registry 协议响应不叠加这些头，以免改变二进制内容或镜像协议语义。
- **容器资源上限**：`docker-compose.yml` 默认配置 `mem_limit: 512m`、`cpus: "1.0"`，避免高并发连接缓冲拖垮宿主机，可按实际机器规格调整。

> 服务位于 OpenResty 等反向代理之后时，需由反代设置 `X-Real-IP` 或 `X-Forwarded-For`，否则容器内看到的是网关地址，可能导致所有访客共享同一个限流桶。Docker 端口仅绑定 `127.0.0.1` 时可默认信任这些转发头；若直接暴露端口，应设置 `TRUST_PROXY=0`。

## 前端站点配置

站点域名与加速节点集中在 `frontend/src/config.js`：

```js
export const SITE_URL = 'https://your-domain.example'
export const EDGE_URL = 'https://edge.your-domain.example' // 可选的 CF Worker
export const REPO_URL = 'https://github.com/zhaoyan1245/gh-proxy'
```

若 fork 为自己的站点，除该文件外，还需全局替换演示域名 `gh.gpt6666.org`，主要分布在：

- `frontend/src/i18n/index.js`（页面示例命令与文案）
- `frontend/src/router/index.js`（SEO canonical / sitemap 域名）
- `frontend/public/sitemap.xml`、`frontend/public/robots.txt`

## HTTP 接口

聚合接口返回 JSON，带短 TTL 内存缓存：

- `GET /api/releases?repo=owner/name`：最新 Release 与最近若干版本及资产。
- `GET /api/branches?repo=owner/name`：分支 / Tag 与默认分支。
- `GET /api/readme?repo=owner/name`：README 原文。
- `GET /api/sf?url=<SourceForge 地址>`（或 `project` / `path` 参数）：SourceForge 项目与文件解析。
- `GET /api/sheets?id=<表格ID>&sheet=<名称>&raw=0|1`：公开表格转 JSON。
- `GET /api/stats`：聚合流量统计快照。

常见错误码：`400 invalid_repo`、`404 not_found`、`429 rate_limited`。

容器镜像代理：

```text
/v2/<registry>/<repo>/manifests/<ref>
/v2/<registry>/<repo>/blobs/<digest>
/v2/<registry>/<repo>/tags/list
```

## 反向代理要点

大文件下载与镜像分层对缓冲敏感，前置代理建议：

- 关闭请求 / 响应缓冲：`proxy_buffering off`、`proxy_request_buffering off`；
- 放开请求体与响应大小限制：`client_max_body_size 0`；
- 透传 `Range` / `If-Range`，对下载路径关闭 gzip；
- 拉长读写超时（如 `3600s`），避免大文件传输中断。

带内容哈希的 `assets/*` 已由后端设置 `max-age=31536000, immutable`；HTML、`robots.txt`、`sitemap.xml` 使用 `no-cache`；`/api/*` 与 `/v2/*` 不缓存。

## Cloudflare Worker（可选）

`worker.js` 提供可独立部署到 Cloudflare Workers 的边缘版本，配置见 `wrangler.toml`：

```bash
npx wrangler deploy
# 如需提高 GitHub API 配额：
npx wrangler secret put GH_TOKEN
```

Worker 与 VPS 主站可作为双节点在前端切换；节点列表在 `frontend/src/config.js` 的 `NODES` 中维护。

Worker 同样内置基于 `CF-Connecting-IP` 的防盗链与单 isolate 内存令牌桶，可用 `RATE_API_PER_MIN` / `RATE_REGISTRY_PER_MIN` / `RATE_DOWNLOAD_PER_MIN` / `RATE_STATIC_PER_MIN`、`HOTLINK_ALLOW`、`HOTLINK_ENABLED`、`SECURITY_ENABLED=0` 调整。受 Workers 模型限制，限流仅在单个 isolate 内近似生效，且被拦截请求不写 KV（避免被刷时放大写入量）；需要全局精确限流时，建议叠加 Cloudflare 平台的 Rate Limiting 与 Hotlink Protection 规则。

## 目录结构

```text
gh-proxy/
├── frontend/               # Vue 3 + Vite 5 SPA
│   ├── public/             # robots.txt、sitemap.xml、OG 图等静态资源
│   └── src/
│       ├── components/     # 仓库解析、链接 / 镜像名转换器等
│       ├── composables/    # 主题、加速节点等组合式状态
│       ├── i18n/           # 中英文字典
│       ├── views/          # 首页 / 指南 / FAQ / Docker / SF / 表格 / 统计 / 法务页
│       ├── App.vue         # 药丸 Dock、下拉菜单、页脚
│       └── config.js       # 站点域名、节点、仓库地址
├── server/
│   └── node-proxy.mjs      # 零依赖后端：反代、聚合 API、Registry、统计、静态服务
├── Dockerfile
├── docker-compose.yml
├── worker.js               # 可选 Cloudflare Worker 版本
└── wrangler.toml
```

## 免责声明

1. 本项目仅用于学习、研究与个人网络加速，请遵守 GitHub、Docker Hub、SourceForge、Google 等上游服务的条款与当地法律法规。
2. 不对任何代理内容的合法性、准确性、可用性负责；请勿用于分发盗版、恶意软件或侵权数据。
3. 公共部署建议自行增加限流（如 `limit_req` / `limit_conn`）、滥用监控与访问控制，避免被上游封禁或产生超额流量费用。
4. 高峰期上游可能按出口 IP 限流（403 / 429），配置 `GH_TOKEN` 可提高 GitHub API 配额。

## License

[MIT](./LICENSE)
