# GH-Fast · Cloudflare Workers 边缘节点

主站之外的可选边缘节点，零运行时依赖，`worker.js` 即全部逻辑。与 VPS 主站使用相同的 URL 协议（`/<上游完整链接>`、`/v2/*`、`/speedtest`、`/health`、`/stats`），可在前端右上角「节点切换」中作为 `CF 边缘` 接入。

## 部署

```bash
cd worker
npm install        # 或直接使用 npx wrangler，无需安装
npx wrangler login
npx wrangler deploy
```

部署后在 Cloudflare 控制台绑定自定义域名（如 `edge.example.com`），或直接使用 `*.workers.dev` 地址。

## 可选配置

- **KV 统计**：创建 KV Namespace，按 `wrangler.toml` 注释填入 `STATS_KV` 的 `id`。未绑定时 `/stats` 退化为单 isolate 内存计数，不影响代理功能。
- **GitHub Token**：`npx wrangler secret put GH_TOKEN`，提高 `api.github.com` 配额；不要写入 `wrangler.toml`。
- **防护变量**：`SECURITY_ENABLED`、`HOTLINK_ENABLED`、`HOTLINK_ALLOW`、`RATE_API_PER_MIN`、`RATE_REGISTRY_PER_MIN`、`RATE_DOWNLOAD_PER_MIN`、`RATE_SPEED_PER_MIN` 等可在 Worker 变量中覆盖。

> Workers 的限流与内存计数按 isolate 隔离，仅抑制单边缘实例内的突发；需要全局精确限流时，请叠加 Cloudflare 平台的 Rate Limiting 规则。
