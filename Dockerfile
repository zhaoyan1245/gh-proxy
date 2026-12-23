FROM node:22-alpine

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080

# 反代代码（静态站点 dist 由 compose 挂载，不打进镜像）
COPY server ./server
RUN mkdir -p /app/dist /app/data && chown node:node /app/dist /app/data

USER node
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8080)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server/node-proxy.mjs"]
