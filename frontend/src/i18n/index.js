import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { ja } from './ja.js'
import { ar } from './ar.js'
import { th as thOverrides } from './th.js'
import { es as esOverrides } from './es.js'
import { fr as frOverrides } from './fr.js'
import { de as deOverrides } from './de.js'

const rawMessages = {
  zh: {
    nav: { home: '首页', guide: '使用指南', faq: '常见问题', api: 'API 调用', docker: 'Docker', services: '加速服务', lang: 'English', themeDark: '切换到白天主题', themeLight: '切换到夜间主题', openMenu: '打开菜单', closeMenu: '关闭菜单', backTop: '返回顶部' },
    speed: {
      title: '节点测速',
      run: '开始测速',
      rerun: '重新测速',
      running: '测速中…',
      current: '当前节点',
      ping: '延迟',
      download: '下载速率',
      testing: '测速中',
      waiting: '等待中',
      fail: '不可用',
      note: '延迟取 3 次健康检查的最优值；下载速率通过拉取 5MB 内存测试数据估算，仅反映当前网络到该节点的链路，手动触发、不记录 IP。',
    },
    services: [
      { to: '/', icon: 'github', title: 'GitHub 加速', desc: 'Release、Raw、Archive、Gist 与 Clone 代理下载' },
      { to: '/docker', icon: 'docker', title: 'Docker 镜像', desc: 'Docker Hub、GHCR、GCR、Quay 拉取加速' },
      { to: '/npm', icon: 'npm', title: 'NPM 加速', desc: 'npm 包元数据与 tarball 下载代理' },
      { to: '/sourceforge', icon: 'sourceforge', title: 'SourceForge 下载', desc: '解析镜像重定向，大文件直链加速' },
      { to: '/opensheet', icon: 'sheets', title: 'Google Sheets 转 JSON', desc: '公开 Google Sheets 免认证转 JSON' },
      { to: '/analytics', icon: 'analytics', title: '流量统计', desc: '实时请求、分类占比与近 60 分钟趋势' }
    ],
    hero: {
      title: 'GH-Proxy',
      subtitle: 'GitHub 全球加速网关',
      tagline: '粘贴仓库链接，解析 Release 版本、分支源码与 README，资产一键加速下载。',
      guide: '开始使用',
      faq: '常见问题',
      docker: 'Docker 加速'
    },
    eco: {
      title: '一站式加速生态',
      cards: [
        { to: '/', icon: 'github', title: 'GitHub 加速', desc: 'Release、Raw、Archive、Gist 与 Clone 代理下载。' },
        { to: '/docker', icon: 'docker', title: 'Docker 镜像加速', desc: 'Docker Hub、GHCR、GCR、Quay 镜像拉取加速。' },
        { to: '/npm', icon: 'npm', title: 'NPM 依赖加速', desc: 'npm 包元数据与 tarball 代理下载，完整性校验不变。' },
        { to: '/sourceforge', icon: 'sourceforge', title: 'SourceForge 下载', desc: '解析镜像重定向，大文件直链加速。' },
        { to: '/opensheet', icon: 'sheets', title: 'Google Sheets 转 JSON', desc: '公开 Google Sheets 免认证转为 JSON 接口。' }
      ]
    },
    features: [
      { title: '流式转发', details: '纯流式透明反代，支持 Range 断点续传与多线程分块下载。' },
      { title: '零数据留存', details: '不缓存、不修改、不记录访问参数，私有仓库凭据不落盘。' },
      { title: '全资源覆盖', details: 'Release、Raw、Archive、Gist、Git Clone 与 GitHub REST API。' }
    ],
    guide: {
      title: '使用指南',
      toc: '目录',
      menu: '目录菜单',
      sections: [
        {
          title: '基本用法',
          desc: '在任意 GitHub 链接前面拼上本站域名即可：',
          code: 'https://gh.gpt6666.org/https://github.com/user/repo/archive/refs/heads/main.zip'
        },
        {
          title: '支持的链接类型',
          table: [
            ['类型', '示例'],
            ['Release 资产', 'https://gh.gpt6666.org/https://github.com/user/repo/releases/download/v1.0/x.zip'],
            ['Raw 文件', 'https://gh.gpt6666.org/https://raw.githubusercontent.com/user/repo/main/README.md'],
            ['分支源码', 'https://gh.gpt6666.org/https://github.com/user/repo/archive/refs/heads/main.zip'],
            ['Gist', 'https://gh.gpt6666.org/https://gist.githubusercontent.com/user/xxxx/raw/...'],
            ['Git Clone', 'git clone https://gh.gpt6666.org/https://github.com/user/repo.git']
          ]
        },
        {
          title: 'Git 全局改写',
          desc: '让所有 github.com 的克隆自动走代理：',
          code: 'git config --global url."https://gh.gpt6666.org/https://github.com/".insteadOf "https://github.com/"'
        },
        {
          title: '私有仓库',
          desc: '私有仓库需要在 URL 里携带凭据。Authorization 头只在本次连接中透传，不写入日志，也不进入边缘缓存。',
          code: 'git clone https://user:TOKEN@gh.gpt6666.org/https://github.com/user/repo.git'
        },
        {
          title: '命令速查',
          list: [
            '下载归档：curl -L -O "https://gh.gpt6666.org/https://github.com/…"',
            '断点续传：wget -c "https://gh.gpt6666.org/…"',
            '克隆：git clone "https://gh.gpt6666.org/https://github.com/…"'
          ]
        },
        {
          title: '其他 GitHub 资源',
          desc: '除 Release、Raw、Archive、Gist 与 Clone 外，以下资源类型同样支持加速：',
          table: [
            ['类型', '链接模板 / 示例', '说明'],
            ['blob 浏览链接', '…/owner/repo/blob/分支/文件', '自动转为 raw 下载，避免下到 HTML 骨架页'],
            ['补丁 / 差异', '…/commit/<hash>.patch · …/pull/<编号>.diff', '文本补丁，可管道给 git apply'],
            ['Atom 订阅', '…/commits/分支.atom · …/releases.atom', 'XML 提交与发版订阅源'],
            ['gh.io 短链', 'gh.io/<slug>', '在服务端跟随跳转后落地资源'],
            ['头像 / 静态图', 'avatars.githubusercontent.com · opengraph.githubassets.com', '用户头像与仓库 OG 封面图']
          ]
        },
        {
          title: 'Git 子模块与排错',
          desc: '配置 insteadOf 后，子模块 .gitmodules 里的地址也会被自动改写：',
          code: 'git config --global url."https://gh.gpt6666.org/https://github.com/".insteadOf "https://github.com/"',
          list: [
            '取消加速：git config --global --unset url."https://gh.gpt6666.org/https://github.com/".insteadOf',
            '大仓库浅克隆：git clone --depth 1 <代理地址>',
            '子模块同步：git submodule update --init --recursive'
          ]
        },
        {
          title: '多 Registry 镜像前缀',
          desc: '除 Docker Hub 外，GHCR、GCR、Quay 按前缀路由到对应上游：',
          table: [
            ['Registry', '代理前缀', '示例引用'],
            ['Docker Hub', '/v2/docker/', 'gh.gpt6666.org/v2/docker/nginx:latest'],
            ['GHCR', '/v2/ghcr/', 'gh.gpt6666.org/v2/ghcr/owner/app:tag'],
            ['GCR', '/v2/gcr/', 'gh.gpt6666.org/v2/gcr/project/app:tag'],
            ['Quay', '/v2/quay/', 'gh.gpt6666.org/v2/quay/user/app:tag']
          ]
        },
        {
          title: '其他部署环境',
          desc: '在 Dockerfile、Compose、K8s 与 Podman 中直接替换镜像引用：',
          code: '# Dockerfile\nFROM gh.gpt6666.org/v2/docker/node:20-alpine\n\n# docker-compose.yml\nimage: gh.gpt6666.org/v2/docker/redis:alpine\n\n# Podman\npodman pull gh.gpt6666.org/v2/docker/nginx:alpine'
        },
        {
          title: 'npm 依赖加速',
          nodeTable: true,
          desc: '本站提供 npm registry 只读代理。把 registry 指向 /npm/ 后，包元数据与 tarball 均经香港主站转发，dist.integrity 校验原样保留；可视化配置与一键复制见「NPM 加速」页面（/npm）。该端点仅由主站 gh.gpt6666.org 提供，Cloudflare 边缘节点暂未开放 /npm。',
          table: [
            ['场景', '命令 / 配置'],
            ['全局设置', 'npm config set registry https://gh.gpt6666.org/npm/'],
            ['单次安装', 'npm install --registry=https://gh.gpt6666.org/npm/'],
            ['项目 .npmrc', 'registry=https://gh.gpt6666.org/npm/'],
            ['指定 scope', '@your-scope:registry=https://gh.gpt6666.org/npm/'],
            ['验证版本', 'npm view nanoid version --registry=https://gh.gpt6666.org/npm/'],
            ['恢复官方源', 'npm config set registry https://registry.npmjs.org/']
          ],
          list: [
            '建议在项目 .npmrc 中同时设置 audit=false、fund=false；本站为只读镜像，登录、发布与 audit 等写请求会返回 405，但不影响依赖安装。',
            'esbuild、puppeteer、electron、node-sass 等在 postinstall 阶段下载的预编译二进制不走 registry，需按各项目文档单独配置二进制镜像。',
            'scoped 包（如 @babel/core）、npm ci 与 lockfile 均可正常使用；tarball 流式转发，不在服务端落盘。'
          ]
        },
        {
          title: '加速节点',
          nodeTable: true,
          desc: '本站由两个节点提供服务，互为备用，用法与链接格式完全一致：',
          table: [
            ['节点', '地址', '定位'],
            ['主站节点（香港 VPS）', 'gh.gpt6666.org', '直连上游，默认入口，不经 Cloudflare 反代'],
            ['边缘节点（Cloudflare Worker）', 'cf-proxy.gpt6666.org', 'CF 边缘转发，主站不可用时的备用入口']
          ]
        }
      ]
    },
    docker: {
      title: 'Docker Hub 加速',
      subtitle: '把本站配置为 Docker Registry 镜像加速器，docker pull 自动走代理',
      mirrorLabel: '本机加速器地址',
      backupLabel: '备用边缘节点（Cloudflare Worker）',
      daemonTitle: '配置 daemon.json',
      daemonDesc: '编辑 /etc/docker/daemon.json（不存在则新建），加入 registry-mirrors：',
      restartTitle: '重启 Docker 生效',
      restartDesc: '保存后重启 Docker 守护进程：',
      restartCmd: 'sudo systemctl restart docker',
      verifyTitle: '验证是否生效',
      verifyDesc: '执行下面命令，能看到 Registry Mirrors 列表即配置成功：',
      verifyCmd: 'docker info | grep -A5 "Registry Mirrors"',
      usageTitle: '拉取用法',
      usageTable: [
        ['类型', '命令'],
        ['官方镜像', 'docker pull nginx'],
        ['用户镜像', 'docker pull user/repo:tag'],
        ['指定版本', 'docker pull nginx:1.27']
      ],
      notes: [
        '仅加速 Docker Hub；其他镜像仓库不在本站范围内。',
        '私有镜像请先在本机 docker login，凭据由 Docker 客户端管理，本站不落盘。',
        '镜像分层数据经流式转发，不在本站磁盘缓存；manifest 元数据仅在内存短暂保留。'
      ],
      copy: '复制',
      copied: '已复制'
    },
    npm: {
      title: 'NPM 加速',
      subtitle: '把 npm registry 指向本站，安装依赖时的包元数据与 tarball 均经香港主站代理，integrity 完整性校验保持不变。',
      endpointLabel: 'Registry 地址（主站节点）',
      endpointNote: 'npm 安装会产生大量包体流量，该端点仅由香港主站 VPS 提供，Cloudflare 边缘节点暂未开放 /npm。',
      steps: [
        {
          id: 'set',
          title: '设置为全局默认源',
          desc: '一条命令写入 npm 全局配置，之后所有 npm install 都走本站：',
          code: 'npm config set registry https://gh.gpt6666.org/npm/'
        },
        {
          id: 'once',
          title: '仅单次安装使用',
          desc: '不修改全局配置，只对本次命令生效：',
          code: 'npm install --registry=https://gh.gpt6666.org/npm/'
        },
        {
          id: 'rc',
          title: '写入项目 .npmrc',
          desc: '在项目根目录提交 .npmrc，团队与 CI 自动使用；本站为只读镜像，建议同时关闭会发起写请求的 audit 与 fund：',
          code: 'registry=https://gh.gpt6666.org/npm/\naudit=false\nfund=false'
        },
        {
          id: 'scope',
          title: '仅让指定作用域走加速',
          desc: '保留默认源，只把某个 scope 的包指向本站（适用于混合源场景）：',
          code: '; .npmrc\n@your-scope:registry=https://gh.gpt6666.org/npm/'
        },
        {
          id: 'verify',
          title: '验证连通与版本查询',
          desc: '能正常返回包版本即说明元数据链路正常：',
          code: 'npm ping --registry=https://gh.gpt6666.org/npm/\nnpm view nanoid version --registry=https://gh.gpt6666.org/npm/'
        },
        {
          id: 'restore',
          title: '恢复官方源',
          desc: '需要切回 npm 官方 registry 时执行：',
          code: 'npm config set registry https://registry.npmjs.org/'
        }
      ],
      binaryTitle: '二进制依赖的限制',
      binaryDesc: 'esbuild、puppeteer、electron、node-sass 等包的预编译二进制是在安装脚本（postinstall）阶段从各自 CDN 或 GitHub Releases 下载的，不属于 registry 元数据与 tarball，本站不代理这部分流量。如需加速，可使用 npmmirror 维护的二进制镜像，具体环境变量以对应项目官方文档为准：',
      binaryUrl: 'https://registry.npmmirror.com/-/binary/',
      binaryLink: '查看 npmmirror 二进制镜像 ↗',
      notes: [
        '仅代理公共包的元数据与 tarball 下载，不支持登录、发布、私有包以及 audit 等写接口。',
        'dist.integrity 与 shasum 原样透传，npm 仍会在本地校验下载包完整性。',
        '元数据实时回源 registry.npmjs.org 并仅作 60 秒短缓存，tarball 流式转发、不在本站落盘。',
        '依赖树较大时会消耗主站 VPS 出站流量；CI 环境建议使用项目级 .npmrc 与 npm ci，避免修改全局配置。'
      ],
      copy: '复制',
      copied: '已复制'
    },
    converter: {
      title: '链接命令转换器',
      placeholder: '粘贴 GitHub 链接，如 github.com/owner/repo/archive/refs/heads/main.zip',
      empty: '输入链接后生成加速命令',
      copy: '复制', copied: '已复制',
      examplesLabel: '快捷示例：',
      tabs: { direct: '直链', clone: 'Git Clone', wget: 'Wget', curl: 'cURL' },
      examples: [
        { label: 'Release 资产', url: 'https://github.com/AdguardTeam/AdGuardHome/releases/download/v0.107.43/AdGuardHome_linux_amd64.tar.gz' },
        { label: '分支源码', url: 'https://github.com/facebook/react/archive/refs/heads/main.zip' },
        { label: 'Raw 文件', url: 'https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh' },
        { label: 'Git 克隆', url: 'https://github.com/torvalds/linux.git' }
      ]
    },
    dconv: {
      placeholder: '输入镜像名，如 nginx:latest 或 ghcr.io/owner/app:tag',
      empty: '输入镜像名后生成加速引用',
      copy: '复制', copied: '已复制',
      examplesLabel: '快捷示例：',
      tabs: { pull: 'docker pull', podman: 'Podman', raw: '镜像引用' },
      examples: [
        { label: 'nginx:latest', url: 'nginx:latest' },
        { label: 'redis:alpine', url: 'redis:alpine' },
        { label: 'node:20-alpine', url: 'node:20-alpine' },
        { label: 'GHCR 示例', url: 'ghcr.io/owner/app:tag' }
      ]
    },
    sf: {
      title: 'SourceForge 下载加速',
      subtitle: '智能解析 SourceForge 镜像重定向，免除多重跳转与限速等待，直连边缘节点。',
      placeholder: '粘贴 SourceForge 文件链接，如 downloads.sourceforge.net/project/sevenzip/...',
      empty: '输入链接后生成加速直链',
      copy: '复制', copied: '已复制',
      examplesLabel: '热门项目：',
      tabs: { direct: '下载直链', wget: 'Wget', curl: 'cURL' },
      examples: [
        { label: '7-Zip', url: 'https://sourceforge.net/projects/sevenzip/files/latest/download' },
        { label: 'Rufus', url: 'https://sourceforge.net/projects/rufus-usb/files/latest/download' },
        { label: 'KeePass', url: 'https://sourceforge.net/projects/keepass/files/latest/download' },
        { label: 'MinGW-w64', url: 'https://sourceforge.net/projects/mingw-w64/files/latest/download' }
      ],
      notesTitle: '使用说明',
      notes: [
        '支持项目文件下载页（/projects/…/files/…/download）与 downloads.sourceforge.net 直链。',
        '代理自动跟随镜像重定向到就近节点；大文件支持断点续传与多线程分块。',
        '仅代理公开可下载文件，不代理项目介绍页等 HTML 网页。'
      ],
      parseTitle: '项目文件解析',
      parseSubtitle: '粘贴 SourceForge 项目主页或文件链接，自动列出目录、可下载文件与加速直链。',
      parsePlaceholder: '粘贴项目链接，如 sourceforge.net/projects/sevenzip/files/',
      parseBtn: '解析项目',
      parsing: '解析中…',
      colName: '名称', colSize: '大小', colDate: '修改时间', colDownloads: '下载量',
      dir: '目录', file: '文件',
      download: '下载',
      openDir: '进入目录',
      parent: '上级目录',
      emptyItems: '该目录暂无可下载文件',
      errBlocked: 'SourceForge 暂时拦截了服务器访问，请稍后再试',
      errFail: '解析失败，请检查链接后重试',
      rssNote: '以下为项目最近发布的安装包列表（来自官方 RSS）；历史版本与完整目录可通过具体文件目录链接浏览。',
      crumbHome: '根目录',
      parseNote: '说明：SourceForge 解析列出 Files 目录中的文件与下载直链；源码托管在项目 Git/SVN 仓库，需另行克隆；README 等文档以文件列表内对应文件为准。'
    },
    sheet: {
      title: 'OpenSheet 表格转 JSON',
      subtitle: '无需 Google Cloud 认证与 API Key，把公开的 Google 表格转换为轻量 JSON 接口。',
      idLabel: '表格链接或 Spreadsheet ID',
      idPlaceholder: '粘贴链接，或输入 /d/ 与 /edit 之间的 ID',
      sheetLabel: '工作表名称或序号（可选）',
      sheetPlaceholder: '如 list 或 1',
      rawLabel: '原始数值',
      go: '生成并预览', loading: '生成中…',
      copy: '复制', copied: '已复制',
      error: '获取失败', errorEmpty: '请先输入表格链接或 ID', empty: '表格暂无数据',
      stepsTitle: '三步上手',
      steps: [
        '在 Google Sheets 右上角「共享」中，将权限设为「知道链接的任何人均可查看」。',
        '从地址栏提取 /d/ 与 /edit 之间的唯一 ID，填入上方输入框。',
        '通过生成的 API 链接获取规范 JSON 数组对象，适配前端或移动端调用。'
      ]
    },
    faq: {
      title: '常见问题',
      toc: '目录',
      menu: '目录菜单',
      items: [
        {
          q: '为什么打开 Releases 发布页是空白？',
          a: '/releases/tag/... 是 GitHub 网页（HTML）。本站只代理可下载的文件，不代理网页浏览——页面的样式、脚本、接口都不走代理，硬打开只会剩下空壳。发布说明请直接访问 GitHub；下载文件请用 /releases/download/版本/文件名 这种资产链接，再在前面拼上本站域名。'
        },
        {
          q: '支持断点续传和多线程下载吗？',
          a: '支持。Range 请求头原样透传，wget -c、aria2 多线程分块都可以正常工作；响应会返回 206 Partial Content 与 Content-Range。'
        },
        {
          q: '为什么有时候慢或者返回 429？',
          a: 'GitHub 会按出口 IP 做速率限制。高峰期匿名请求容易被限流，表现为 403 / 429。可以避开高峰时段、为 api.github.com 配置个人 Token 提高配额，或大文件用多线程分块而不是单连接硬拉。'
        },
        {
          q: '私有仓库安全吗？',
          a: '反代为纯流式转发，不保存请求体；携带 Token 的请求永远不写边缘缓存。Token 只出现在你自己的请求里，不要在公开页面粘贴完整的带凭据链接。'
        },
        {
          q: '哪些内容会被缓存？',
          a: '只缓存「GET + 无 Range + 无 Authorization + 体积可控 + 200」的公共 GET；私有仓库与带断点区间的请求一律不缓存。'
        },
        {
          q: '支持哪些资源？',
          a: 'GitHub：Release 资产、Raw、Archive、Gist、REST API、头像与仓库图片；Docker：Docker Hub、GHCR、GCR、Quay 镜像；npm：公共包元数据与 tarball 只读加速（/npm/）；另含 SourceForge 文件下载代理与公开 Google Sheets 转 JSON。GitHub 网页浏览、Actions 产物、私有仓库页面不在范围内。'
        },
        {
          q: '镜像拉取返回 401 / 403 怎么办？',
          a: '公开镜像匿名即可拉取。401 多为镜像名缺 library/ 前缀或上游未开放；403 表示该镜像私有或需登录。私有镜像请先 docker login 对应上游，再走加速器；本站不保存你的登录凭据。GHCR / GCR / Quay 引用需带对应 registry 前缀（见指南「多 Registry 镜像前缀」）。'
        },
        {
          q: '如何让 npm install 走本站加速？',
          a: '把 npm registry 指向 https://gh.gpt6666.org/npm/ 即可：全局执行 npm config set registry https://gh.gpt6666.org/npm/，单次安装加 --registry=https://gh.gpt6666.org/npm/，或在项目 .npmrc 写入 registry=https://gh.gpt6666.org/npm/。完整示例见「NPM 加速」页（/npm）与使用指南「npm 依赖加速」章节。该端点仅由香港主站提供，Cloudflare 边缘节点暂不支持。'
        },
        {
          q: '为什么 esbuild / puppeteer / electron 的二进制没有加速？',
          a: '这些包的预编译二进制是在安装脚本（postinstall）阶段从各自 CDN 或 GitHub Releases 下载的，不属于 npm 包元数据与 tarball，registry 代理无法覆盖。需要按对应项目的文档单独配置二进制镜像地址；普通 JS 依赖仍正常走本站。'
        },
        {
          q: 'npm 提示 audit 失败或返回 405，能发布包或用私有源吗？',
          a: '本站是公共包只读镜像，不支持登录、发布、私有包以及 audit 等写接口，这些请求会返回 405。install 结束后的 audit 检查失败只是警告，不影响依赖安装；可在 .npmrc 设置 audit=false、fund=false 关闭。需要 npm publish、登录或安装私有包时，请切回官方 registry。'
        },
        {
          q: '下载大文件中断或超时怎么办？',
          a: '优先用 wget -c 或 aria2 断点续传与多线程分块；本站透传 Range。若上游连接被重置，稍后重试即可。请勿在公开页面分享带 Token 的私有下载链接。'
        }
      ]
    },
    about: {
      title: '关于服务',
      sections: [
        {
          title: '服务简介',
          paras: ['本站是面向开发者、科研人员与开源项目维护者提供的中立开源资源镜像加速代理，专注解决跨境网络路由波动导致的 GitHub Release 大文件下载断连、源码克隆缓慢、容器镜像拉取超时、SourceForge 下载缓慢以及公开表格调用不便等日常高频问题。无需本地安装额外软件，在原始资源链接前加上本站域名即可接入加速网络。']
        },
        {
          title: '提供的服务',
          list: [
            'GitHub 资源：Release 资产、Raw 文件、Archive 源码包、Gist、REST API、头像与仓库图片代理下载',
            '容器镜像：Docker Hub、GHCR、GCR、Quay 镜像拉取加速',
            'npm 依赖：公共 npm 包元数据与 tarball 只读代理加速',
            'SourceForge：解析镜像重定向，生成高速直链与命令',
            'OpenSheet：公开 Google Sheets 免认证转换为 JSON 接口'
          ]
        },
        {
          title: '运行原则与安全机制',
          list: [
            '纯流式透明反向代理：数据流在内存中实时转发，不将第三方代码与二进制文件落盘持久化',
            '全链路 HTTPS/TLS 加密：客户端到本站、本站到上游官方源之间均经加密传输',
            '零修改、零审计留存：不篡改资源内容、不注入广告脚本、不记录用户访问的私密业务参数'
          ]
        },
        {
          title: '联系与反馈',
          paras: ['使用过程中如遇节点访问异常、证书问题，或有建设性改进建议，可通过本站使用指南所列渠道与我们联系。']
        }
      ]
    },
    terms: {
      title: '服务条款',
      updated: '最近更新：2026 年 12 月',
      sections: [
        {
          title: '条款确认与适用范围',
          paras: ['欢迎使用本站服务。访问、使用本站提供的页面、转换接口，或通过本站代理下载任何开源资源，即表示您已充分阅读、理解并同意接受本《服务条款》。如不同意本条款的任意内容，请停止使用本服务。']
        },
        {
          title: '合法使用规范与禁止行为',
          list: [
            '本服务仅供正当合法的软件开发、学术科研、镜像分发及自动化构建使用',
            '严禁拉取、中继、分发恶意软件、病毒木马、勒索软件或未经授权的渗透利用工具',
            '严禁用于侵犯第三方知识产权、商业秘密或合法著作权的非法传播',
            '严禁对本站节点或上游 GitHub、Docker Hub、SourceForge 等基础设施发起滥用扫描、CC 攻击或恶意资源耗尽攻击'
          ]
        },
        {
          title: '免责声明与技术中立原则',
          paras: ['本站作为技术中立的流式反向代理工具，不拥有、不控制、也不担保任何第三方托管在 GitHub、Docker Hub、SourceForge 等平台上文件内容的真实性、合法性与完整性。用户需自行对下载或运行的开源脚本与二进制文件进行安全审计，由此产生的风险由使用者自行承担。']
        },
        {
          title: '条款解释与反馈',
          paras: ['如对本服务条款有任何疑问，或需要进行合规举报与版权申诉，可通过本站使用指南所列渠道反馈。']
        }
      ]
    },
    privacy: {
      title: '隐私政策',
      updated: '最近更新：2026 年 12 月',
      sections: [
        {
          title: '信息收集与使用范围',
          paras: ['本站不要求注册个人账号，也不收集身份证件、手机号码、密码或通讯录等敏感隐私信息。在访问和使用加速代理时，服务器仅按互联网标准协议被动记录极少量网络技术日志（如脱敏后的访问 IP、请求路径、User-Agent、响应状态与时间戳），这些日志仅用于防范恶意攻击与统计带宽质量，并在较短的滚动周期内自动清除。']
        },
        {
          title: '代码流与数据传输保密',
          paras: ['代理下载的仓库内容、Release 文件或表格原始数据不会持久化缓存到本地物理磁盘。所有请求均经内存管道透明转发，请求结束即释放；私有仓库与携带凭据的请求不进入公共缓存。']
        },
        {
          title: '第三方服务',
          paras: ['本站不提供支付、注册或账号体系。当页面跳转至 GitHub、Docker Hub、SourceForge、Google Sheets 等第三方平台时，相关数据的收集与处理受对应平台自身隐私政策约束。']
        },
        {
          title: '隐私疑问与反馈',
          paras: ['若对本隐私政策有任何疑问或合规需求，可通过本站使用指南所列渠道反馈。']
        }
      ]
    },
    analytics: {
      title: '流量统计',
      online: '节点在线',
      uptime: '运行时长',
      total: '累计请求',
      bytes: '转发流量',
      success: '成功',
      failed: '失败',
      categoryTitle: '服务分类占比',
      statusTitle: '状态码分布',
      trendTitle: '近 60 分钟请求趋势',
      nodeTitle: '节点与上游',
      nodes: [
        '双节点架构：香港 VPS 主站直连 gh.gpt6666.org，Cloudflare Worker 边缘节点 cf-proxy.gpt6666.org，透明转发至 GitHub、Docker Hub、GHCR、GCR、Quay、SourceForge 与 Google Sheets 官方源',
        '内存计数按天聚合持久化到主站磁盘（保留最近 90 天），容器重启不丢历史趋势；当前进程计数仍从零开始'
      ],
      note: '本页统计仅记录请求总数、分类、状态码与转发字节，不保存访问 IP、User-Agent 或具体仓库名称；历史趋势为主站按天聚合数据。',
      dailyTitle: '近 7 / 30 天请求趋势（主站）',
      dailyNote: '按 Asia/Shanghai 自然日聚合，仅保存计数与字节数；进程当前计数在内存中，每日历史落盘保留 90 天。',
      range7: '近 7 天',
      range30: '近 30 天',
      dailyTotal: '请求',
      dailyBytes: '流量',
      dailyError: '错误',
      edgeNote: 'CF 边缘节点统计由 Worker 经 KV 跨实例聚合，为近似值；实例冷启动后重新累计，转发字节因实例间读写同步可能略偏低，与主站口径存在小幅差异。',
      mainNode: '主站 VPS',
      edgeNode: 'CF 边缘',
      mergedTitle: '双节点汇总',
      offline: '离线 / 暂不可用',
      refresh: '刷新',
      empty: '暂无请求数据',
      cats: { github: 'GitHub', registry: 'Docker 镜像', npm: 'NPM 包', speed: '节点测速', sourceforge: 'SourceForge', sheet: '表格转 JSON' },
      status: { '2xx': '2xx 成功', '3xx': '3xx 重定向', '4xx': '4xx 客户端', '5xx': '5xx 服务端' },
      securityTitle: '安全拦截',
      securityNote: '防护模块按原因聚合的拦截次数，仅做计数，不保存访问 IP、User-Agent 或目标地址；CF 边缘节点与平台级规则的拦截量以 Cloudflare 控制台统计为准。',
      security: { hotlink: '防盗链', rate: '频率限制', busy: '并发限制', quota: '流量配额', blocked: 'IP 黑名单' }
    },
    notice: { maintenance: '维护中', notice: '公告', more: '查看详情', close: '关闭公告' },
    apiDocs: {
      title: '公开 API 文档',
      subtitle: 'GH-Proxy 提供一组只读公开接口，供脚本、机器人与第三方看板直接调用；全部接口无需鉴权，受全站限流保护。',
      baseLabel: '站点根地址',
      copy: '复制',
      copied: '已复制',
      notesTitle: '通用说明',
      notes: [
        '接口均返回 UTF-8 JSON 或二进制流，允许跨域 GET/HEAD；不保存访问 IP、User-Agent 或具体仓库名。',
        '请求受全站分层速率限制与每 IP 日出站配额约束，超限返回 429；高频调用请自行控制频率。',
        '仓库解析接口的 repo 参数格式为 owner/repo；Google Sheets 需要保持“知道链接即可查看”的公开共享状态。'
      ],
      paramsLabel: '参数',
      exampleLabel: '调用示例',
      sections: [
        {
          id: 'github', icon: 'github', title: 'GitHub 加速与解析',
          desc: '在任意 GitHub 链接前拼接站点根地址即可流式转发；仓库解析接口返回结构化元数据。',
          items: [
            { method: 'GET', path: '/https://github.com/{owner}/{repo}/releases/download/{tag}/{file}', title: 'Release / Raw / Archive 代理', desc: '原样拼接完整 GitHub URL，透明转发并支持 Range 断点续传。', code: 'curl -L -O "https://gh.gpt6666.org/https://github.com/clash-verge-rev/clash-verge-rev/releases/download/v2.6.0/Clash.Verge_2.6.0_x64-setup.exe"' },
            { method: 'GET', path: '/api/releases?repo={owner}/{repo}', title: '解析仓库 Releases', desc: '返回最新版本、资产列表、大小与下载地址，结果在内存中短暂缓存。', params: [['repo', '必填，owner/repo 格式的仓库标识']], code: 'curl "https://gh.gpt6666.org/api/releases?repo=clash-verge-rev/clash-verge-rev"' },
            { method: 'GET', path: '/api/branches?repo={owner}/{repo}', title: '解析分支列表', desc: '返回默认分支与分支列表，用于选择源码打包。', params: [['repo', '必填，owner/repo']], code: 'curl "https://gh.gpt6666.org/api/branches?repo=clash-verge-rev/clash-verge-rev"' },
            { method: 'GET', path: '/api/readme?repo={owner}/{repo}', title: '解析 README', desc: '返回仓库元信息、默认分支与 README 原文。', params: [['repo', '必填，owner/repo']], code: 'curl "https://gh.gpt6666.org/api/readme?repo=clash-verge-rev/clash-verge-rev"' }
          ]
        },
        {
          id: 'mirror', icon: 'cube', title: '镜像与转换接口',
          desc: 'Docker、NPM、SourceForge 与 Google Sheets 的一站式加速入口。',
          items: [
            { method: 'GET', path: '/v2/{registry}/{repo}/manifests/{ref}', title: 'Docker Registry 镜像代理', desc: 'Docker 客户端直接拉取 gh.gpt6666.org/{image}，或配置为 registry-mirrors。', code: 'docker pull gh.gpt6666.org/library/nginx:latest' },
            { method: 'GET', path: '/npm/{package}', title: 'NPM Registry 镜像', desc: '代理 package 元数据并改写 tarball 地址，integrity 校验保持不变；仅支持只读安装链路。', code: 'npm config set registry https://gh.gpt6666.org/npm/\nnpm install lodash' },
            { method: 'GET', path: '/api/sf?url={sourceforgeUrl}', title: 'SourceForge 目录解析', desc: '解析项目文件目录或 RSS，返回条目名称、路径、大小与下载链接。', params: [['url', 'SourceForge 项目或文件页面地址'], ['project / path', '可选，代替 url 直接指定项目与子目录']], code: 'curl "https://gh.gpt6666.org/api/sf?url=https://sourceforge.net/projects/sevenzip/"' },
            { method: 'GET', path: '/api/sheets?id={sheetId}&sheet={name}&raw=1', title: 'Google Sheets 转 JSON', desc: '将公开表格转换为对象数组，首行为字段名；raw=1 返回原始显示值。', params: [['id', '必填，Google Sheets 文档 ID'], ['sheet', '可选，工作表名称'], ['raw', '可选，1 表示返回原始值']], code: 'curl "https://gh.gpt6666.org/api/sheets?id=1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms&raw=1"' }
          ]
        },
      ]
    },
    ad: { label: '广告', cta: '了解详情' },
    status: {"title": "服务状态", "subtitle": "查看主站与边缘节点的实时可用性、上游服务状态和最近事件。", "refresh": "刷新状态", "loading": "加载中…", "updated": "更新于", "autoNote": "每 30 秒自动刷新", "maintenance": "维护提示", "loadFail": "状态加载失败，请稍后重试", "nodeTitle": "加速节点", "latency": "延迟", "availability": "可用率", "samples": "近期延迟", "noData": "暂无探测数据", "lastCheck": "最近检查", "services": "上游服务", "servicesNote": "每 5 分钟探测一次", "events": "最近事件", "eventsEmpty": "暂无节点异常事件", "eventUp": "节点已恢复", "eventDown": "节点不可用", "backHome": "返回首页", "viewAnalytics": "查看流量统计", "viewDocs": "API 文档", "overall": {"operational": "所有服务运行正常", "degraded": "部分服务出现波动", "down": "服务暂不可用", "unknown": "正在获取状态"}, "overallDesc": {"operational": "主站节点与上游服务均响应正常。", "degraded": "部分节点或上游服务出现异常，其余功能仍可使用。", "down": "主站与边缘节点均不可用。", "unknown": "正在等待首次巡检结果。"}, "nodeNames": {"main": "主站 VPS", "edge": "CF 边缘"}, "svcNames": {"github": "GitHub", "docker": "Docker Hub", "npm": "NPM", "sourceforge": "SourceForge", "sheets": "Google Sheets"}, "nodeState": {"up": "正常", "down": "不可用", "unknown": "未知"}, "svcState": {"up": "正常", "down": "异常", "unknown": "探测中"}},
    notFound: {"title": "页面不存在", "desc": "你访问的页面不存在，可能链接已失效或输入有误。", "home": "返回首页", "status": "查看服务状态"},
    footer: '© GH-Proxy · GitHub 全球加速网关',
    footerSource: '开源仓库',
    seo: {
      status: {"title": "服务状态 · GH-Proxy", "description": "GH-Proxy 主站与 CF 边缘节点实时可用性、上游服务状态与最近事件，每 30 秒自动刷新。"}, notfound: {"title": "页面不存在 · GH-Proxy", "description": "请求的页面不存在或链接已失效。"},
      home: { title: 'GH-Proxy · GitHub 全球加速网关', description: '粘贴仓库链接，解析 Release 版本、分支源码与 README；Release 资产、Raw、Archive、Gist、Git Clone 与 REST API 流式转发，并提供 Docker Hub 镜像加速。' },
      guide: { title: '使用指南 · GH-Proxy', description: '在任意 GitHub 链接前拼接本站域名即可加速下载；涵盖 Release 资产、Raw、Archive、Gist、Git Clone 与 Git 全局改写的完整用法。' },
      faq: { title: '常见问题 · GH-Proxy', description: 'Releases 页面为何空白、断点续传与多线程下载、429 限流、私有仓库安全、缓存策略与支持资源范围等常见问题解答。' },
      docker: { title: 'Docker Hub 加速 · GH-Proxy', description: '将本站配置为 Docker Registry 镜像加速器，编辑 daemon.json 后重启 Docker，docker pull 自动经代理拉取镜像。' },
      npm: { title: 'NPM 加速 · GH-Proxy', description: '将 npm registry 指向本站，代理包元数据与 tarball 下载，integrity 校验不变；仅支持公共包只读安装链路。' },
      sourceforge: { title: 'SourceForge 下载加速 · GH-Proxy', description: '解析 SourceForge 镜像重定向，生成直链 / Wget / cURL 加速命令，大文件支持断点续传。' },
      opensheet: { title: 'OpenSheet 表格转 JSON · GH-Proxy', description: '公开 Google Sheets 免认证转换为 JSON 接口，输入表格 ID 即可在线预览并复制 API 链接。' },
      about: { title: '关于服务 · GH-Proxy', description: '本站定位，提供的 GitHub、Docker、SourceForge 与表格转 JSON 加速服务，以及运行原则与安全机制说明。' },
      terms: { title: '服务条款 · GH-Proxy', description: '使用本加速服务前的条款确认、合法使用规范、禁止行为与技术中立免责声明。' },
      privacy: { title: '隐私政策 · GH-Proxy', description: '本站信息收集范围、数据传输与内存缓存策略、第三方服务说明与隐私反馈渠道。' },
      analytics: { title: '流量统计 · GH-Proxy', description: '实时请求总数、服务分类占比、状态码分布、近 60 分钟趋势与近 30 天每日历史聚合。' },
      docs: { title: '公开 API 文档 · GH-Proxy', description: 'GH-Proxy 公开接口文档：GitHub 代理与仓库解析、Docker / NPM 镜像、SourceForge 与 Google Sheets 转 JSON。' }
    }
  },

  en: {
    nav: { home: 'Home', guide: 'Guide', faq: 'FAQ', api: 'API Calls', docker: 'Docker', services: 'Services', lang: '简体中文', themeDark: 'Switch to light theme', themeLight: 'Switch to dark theme', openMenu: 'Open menu', closeMenu: 'Close menu', backTop: 'Back to top' },
    speed: {
      title: 'Node Speed Test',
      run: 'Run test',
      rerun: 'Test again',
      running: 'Testing…',
      current: 'Selected',
      ping: 'Latency',
      download: 'Download',
      testing: 'Testing',
      waiting: 'Waiting',
      fail: 'Unavailable',
      note: 'Latency is the best of 3 health checks; download speed is estimated from a 5MB in-memory payload. It reflects only your link to each node, runs on demand, and stores no IP.',
    },
    services: [
      { to: '/', icon: 'github', title: 'GitHub proxy', desc: 'Proxy Release, Raw, Archive, Gist and Clone downloads' },
      { to: '/docker', icon: 'docker', title: 'Docker images', desc: 'Accelerate Docker Hub, GHCR, GCR, Quay pulls' },
      { to: '/npm', icon: 'npm', title: 'npm mirror', desc: 'Proxy npm package metadata and tarball downloads' },
      { to: '/sourceforge', icon: 'sourceforge', title: 'SourceForge', desc: 'Resolve mirror redirects and direct downloads' },
      { to: '/opensheet', icon: 'sheets', title: 'Sheets to JSON', desc: 'Turn public Google Sheets into JSON without auth' },
      { to: '/analytics', icon: 'analytics', title: 'Traffic stats', desc: 'Live requests, category share and last 60 min trend' }
    ],
    hero: {
      title: 'GH-Proxy',
      subtitle: 'GitHub Acceleration Gateway',
      tagline: 'Paste a repo to parse releases, branches and README; download assets through the proxy.',
      guide: 'Get started',
      faq: 'FAQ',
      docker: 'Docker Mirror'
    },
    eco: {
      title: 'One-stop acceleration ecosystem',
      cards: [
        { to: '/', icon: 'github', title: 'GitHub proxy', desc: 'Proxy Release, Raw, Archive, Gist and Clone downloads.' },
        { to: '/docker', icon: 'docker', title: 'Docker image mirror', desc: 'Pull Docker Hub, GHCR, GCR and Quay images through the proxy.' },
        { to: '/npm', icon: 'npm', title: 'npm mirror', desc: 'Proxy npm metadata and tarballs with integrity checks intact.' },
        { to: '/sourceforge', icon: 'sourceforge', title: 'SourceForge mirror', desc: 'Resolve mirror redirects and accelerate large file direct links.' },
        { to: '/opensheet', icon: 'sheets', title: 'Sheets to JSON', desc: 'Turn a public Google Sheet into a JSON API without auth.' }
      ]
    },
    features: [
      { title: 'Streaming proxy', details: 'Pure streaming reverse proxy with Range resume and parallel chunks.' },
      { title: 'Zero retention', details: 'No caching, no modification, no logging of request parameters.' },
      { title: 'Wide coverage', details: 'Release, Raw, Archive, Gist, Git Clone and GitHub REST API.' }
    ],
    guide: {
      title: 'Guide',
      toc: 'Contents',
      menu: 'Menu',
      sections: [
        {
          title: 'Basic usage',
          desc: 'Prepend gh.gpt6666.org to any GitHub URL:',
          code: 'https://gh.gpt6666.org/https://github.com/user/repo/archive/refs/heads/main.zip'
        },
        {
          title: 'Supported URL types',
          table: [
            ['Type', 'Example'],
            ['Release asset', 'https://gh.gpt6666.org/https://github.com/user/repo/releases/download/v1.0/x.zip'],
            ['Raw file', 'https://gh.gpt6666.org/https://raw.githubusercontent.com/user/repo/main/README.md'],
            ['Archive Zip', 'https://gh.gpt6666.org/https://github.com/user/repo/archive/refs/heads/main.zip'],
            ['Gist', 'https://gh.gpt6666.org/https://gist.githubusercontent.com/user/xxxx/raw/...'],
            ['Git Clone', 'git clone https://gh.gpt6666.org/https://github.com/user/repo.git']
          ]
        },
        {
          title: 'Global git rewrite',
          desc: 'Route every github.com clone through the proxy:',
          code: 'git config --global url."https://gh.gpt6666.org/https://github.com/".insteadOf "https://github.com/"'
        },
        {
          title: 'Private repos',
          desc: 'Include credentials in the URL. The Authorization header is forwarded only for the connection; it is not logged or cached at the edge.',
          code: 'git clone https://user:TOKEN@gh.gpt6666.org/https://github.com/user/repo.git'
        },
        {
          title: 'Cheat sheet',
          list: [
            'Archive: curl -L -O "https://gh.gpt6666.org/https://github.com/…"',
            'Resume: wget -c "https://gh.gpt6666.org/…"',
            'Clone: git clone "https://gh.gpt6666.org/https://github.com/…"'
          ]
        },
        {
          title: 'Other GitHub resources',
          desc: 'Beyond Release, Raw, Archive, Gist and Clone, these resource types are also proxied:',
          table: [
            ['Type', 'Template / Example', 'Note'],
            ['blob link', '…/owner/repo/blob/branch/file', 'Rewritten to raw download so you never get an HTML skeleton'],
            ['patch / diff', '…/commit/<hash>.patch · …/pull/<n>.diff', 'Text patches, pipeable to git apply'],
            ['Atom feed', '…/commits/branch.atom · …/releases.atom', 'XML commit and release feeds'],
            ['gh.io short link', 'gh.io/<slug>', 'Follows the redirect server-side to the resource'],
            ['avatar / image', 'avatars.githubusercontent.com · opengraph.githubassets.com', 'User avatars and repo OG cover images']
          ]
        },
        {
          title: 'Submodules and troubleshooting',
          desc: 'Once insteadOf is set, submodule URLs in .gitmodules are rewritten automatically:',
          code: 'git config --global url."https://gh.gpt6666.org/https://github.com/".insteadOf "https://github.com/"',
          list: [
            'Disable: git config --global --unset url."https://gh.gpt6666.org/https://github.com/".insteadOf',
            'Shallow clone: git clone --depth 1 <proxy URL>',
            'Sync submodules: git submodule update --init --recursive'
          ]
        },
        {
          title: 'Multi-registry prefixes',
          desc: 'Besides Docker Hub, GHCR, GCR and Quay route by prefix to their upstream:',
          table: [
            ['Registry', 'Prefix', 'Example reference'],
            ['Docker Hub', '/v2/docker/', 'gh.gpt6666.org/v2/docker/nginx:latest'],
            ['GHCR', '/v2/ghcr/', 'gh.gpt6666.org/v2/ghcr/owner/app:tag'],
            ['GCR', '/v2/gcr/', 'gh.gpt6666.org/v2/gcr/project/app:tag'],
            ['Quay', '/v2/quay/', 'gh.gpt6666.org/v2/quay/user/app:tag']
          ]
        },
        {
          title: 'Other deployment environments',
          desc: 'Replace image references directly in Dockerfile, Compose, K8s and Podman:',
          code: '# Dockerfile\nFROM gh.gpt6666.org/v2/docker/node:20-alpine\n\n# docker-compose.yml\nimage: gh.gpt6666.org/v2/docker/redis:alpine\n\n# Podman\npodman pull gh.gpt6666.org/v2/docker/nginx:alpine'
        },
        {
          title: 'npm dependency mirror',
          nodeTable: true,
          desc: 'This site provides a read-only npm registry proxy. Point your registry at /npm/ and both metadata and tarballs are relayed through the Hong Kong main node, with dist.integrity preserved as-is; see the npm page (/npm) for copy-ready snippets. This endpoint is served by the main node gh.gpt6666.org only; the Cloudflare edge node does not expose /npm yet.',
          table: [
            ['Scenario', 'Command / config'],
            ['Set globally', 'npm config set registry https://gh.gpt6666.org/npm/'],
            ['Single install', 'npm install --registry=https://gh.gpt6666.org/npm/'],
            ['Project .npmrc', 'registry=https://gh.gpt6666.org/npm/'],
            ['One scope only', '@your-scope:registry=https://gh.gpt6666.org/npm/'],
            ['Check a version', 'npm view nanoid version --registry=https://gh.gpt6666.org/npm/'],
            ['Restore official', 'npm config set registry https://registry.npmjs.org/']
          ],
          list: [
            'Also set audit=false and fund=false in the project .npmrc. This is a read-only mirror: login, publish and audit writes return 405, but dependency installation is unaffected.',
            'Prebuilt binaries downloaded during postinstall by esbuild, puppeteer, electron or node-sass do not go through the registry; configure their own binary mirrors per project docs.',
            'Scoped packages (e.g. @babel/core), npm ci and lockfiles work normally; tarballs are streamed and never stored on disk.'
          ]
        },
        {
          title: 'Acceleration nodes',
          nodeTable: true,
          desc: 'The service runs on two nodes that back each other up; usage and URL format are identical:',
          table: [
            ['Node', 'Address', 'Role'],
            ['Main node (HK VPS)', 'gh.gpt6666.org', 'Direct upstream, default entry, not proxied through Cloudflare'],
            ['Edge node (Cloudflare Worker)', 'cf-proxy.gpt6666.org', 'CF edge relay, fallback when the main node is unavailable']
          ]
        }
      ]
    },
    docker: {
      title: 'Docker Hub Mirror',
      subtitle: 'Register this site as a Docker registry mirror so docker pull goes through the proxy',
      mirrorLabel: 'Mirror endpoint',
      backupLabel: 'Fallback edge node (Cloudflare Worker)',
      daemonTitle: 'Configure daemon.json',
      daemonDesc: 'Edit /etc/docker/daemon.json (create it if missing) and add registry-mirrors:',
      restartTitle: 'Restart Docker',
      restartDesc: 'Restart the daemon after saving:',
      restartCmd: 'sudo systemctl restart docker',
      verifyTitle: 'Verify it works',
      verifyDesc: 'Run the command below; the Registry Mirrors list means it is active:',
      verifyCmd: 'docker info | grep -A5 "Registry Mirrors"',
      usageTitle: 'Pull usage',
      usageTable: [
        ['Type', 'Command'],
        ['Official image', 'docker pull nginx'],
        ['User image', 'docker pull user/repo:tag'],
        ['Pin a tag', 'docker pull nginx:1.27']
      ],
      notes: [
        'Docker Hub only; other registries are out of scope.',
        'For private images, run docker login on your machine first; credentials stay with the Docker client and are never stored here.',
        'Layers are streamed through without disk caching on this site; manifest metadata is kept in memory only briefly.'
      ],
      copy: 'Copy',
      copied: 'Copied'
    },
    npm: {
      title: 'npm Mirror',
      subtitle: 'Point your npm registry here so package metadata and tarballs are relayed through the Hong Kong main node, with integrity verification unchanged.',
      endpointLabel: 'Registry endpoint (main node)',
      endpointNote: 'npm installs generate heavy tarball traffic; this endpoint is provided by the Hong Kong VPS only. The Cloudflare edge node does not expose /npm yet.',
      steps: [
        {
          id: 'set',
          title: 'Set as the global default registry',
          desc: 'Write it into npm global config once; every later npm install uses this site:',
          code: 'npm config set registry https://gh.gpt6666.org/npm/'
        },
        {
          id: 'once',
          title: 'Use for a single install',
          desc: 'No global change; applies to this command only:',
          code: 'npm install --registry=https://gh.gpt6666.org/npm/'
        },
        {
          id: 'rc',
          title: 'Commit a project .npmrc',
          desc: 'Add .npmrc at the project root so teammates and CI use it automatically. This is a read-only mirror, so disable audit/fund write calls:',
          code: 'registry=https://gh.gpt6666.org/npm/\naudit=false\nfund=false'
        },
        {
          id: 'scope',
          title: 'Route a single scope only',
          desc: 'Keep the default registry and point just one scope here (mixed-source setups):',
          code: '; .npmrc\n@your-scope:registry=https://gh.gpt6666.org/npm/'
        },
        {
          id: 'verify',
          title: 'Verify connectivity and metadata',
          desc: 'A returned version means the metadata path works:',
          code: 'npm ping --registry=https://gh.gpt6666.org/npm/\nnpm view nanoid version --registry=https://gh.gpt6666.org/npm/'
        },
        {
          id: 'restore',
          title: 'Restore the official registry',
          desc: 'Switch back to the npm official registry:',
          code: 'npm config set registry https://registry.npmjs.org/'
        }
      ],
      binaryTitle: 'Native binary limitation',
      binaryDesc: 'Prebuilt binaries for packages such as esbuild, puppeteer, electron and node-sass are downloaded from their own CDNs or GitHub Releases during postinstall scripts; they are not registry metadata or tarballs and are not proxied here. For mirrors, see the binaries maintained by npmmirror and check each project’s own documentation for the exact environment variables:',
      binaryUrl: 'https://registry.npmmirror.com/-/binary/',
      binaryLink: 'View npmmirror binary mirror ↗',
      notes: [
        'Only public package metadata and tarball downloads are supported; login, publish, private packages and audit writes are not.',
        'dist.integrity and shasum are passed through unchanged, so npm still verifies package integrity locally.',
        'Metadata is fetched live from registry.npmjs.org with a 60s short cache; tarballs are streamed and never stored on disk.',
        'Large dependency trees consume main-node egress; in CI prefer a project-level .npmrc with npm ci instead of changing global config.'
      ],
      copy: 'Copy',
      copied: 'Copied'
    },
    converter: {
      title: 'Link Command Converter',
      placeholder: 'Paste a GitHub URL, e.g. github.com/owner/repo/archive/refs/heads/main.zip',
      empty: 'Paste a link to build the accelerated command',
      copy: 'Copy', copied: 'Copied',
      examplesLabel: 'Examples: ',
      tabs: { direct: 'Direct', clone: 'Git Clone', wget: 'Wget', curl: 'cURL' },
      examples: [
        { label: 'Release asset', url: 'https://github.com/AdguardTeam/AdGuardHome/releases/download/v0.107.43/AdGuardHome_linux_amd64.tar.gz' },
        { label: 'Source archive', url: 'https://github.com/facebook/react/archive/refs/heads/main.zip' },
        { label: 'Raw file', url: 'https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh' },
        { label: 'Git clone', url: 'https://github.com/torvalds/linux.git' }
      ]
    },
    dconv: {
      placeholder: 'Image name, e.g. nginx:latest or ghcr.io/owner/app:tag',
      empty: 'Enter an image to build the accelerated reference',
      copy: 'Copy', copied: 'Copied',
      examplesLabel: 'Examples: ',
      tabs: { pull: 'docker pull', podman: 'Podman', raw: 'Reference' },
      examples: [
        { label: 'nginx:latest', url: 'nginx:latest' },
        { label: 'redis:alpine', url: 'redis:alpine' },
        { label: 'node:20-alpine', url: 'node:20-alpine' },
        { label: 'GHCR sample', url: 'ghcr.io/owner/app:tag' }
      ]
    },
    sf: {
      title: 'SourceForge Mirror',
      subtitle: 'Resolve SourceForge mirror redirects without repeated hops or throttling, straight to an edge node.',
      placeholder: 'Paste a SourceForge file link, e.g. downloads.sourceforge.net/project/sevenzip/...',
      empty: 'Paste a link to build the accelerated direct link',
      copy: 'Copy', copied: 'Copied',
      examplesLabel: 'Popular: ',
      tabs: { direct: 'Direct', wget: 'Wget', curl: 'cURL' },
      examples: [
        { label: '7-Zip', url: 'https://sourceforge.net/projects/sevenzip/files/latest/download' },
        { label: 'Rufus', url: 'https://sourceforge.net/projects/rufus-usb/files/latest/download' },
        { label: 'KeePass', url: 'https://sourceforge.net/projects/keepass/files/latest/download' },
        { label: 'MinGW-w64', url: 'https://sourceforge.net/projects/mingw-w64/files/latest/download' }
      ],
      notesTitle: 'Notes',
      notes: [
        'Supports project file download pages (/projects/…/files/…/download) and downloads.sourceforge.net direct links.',
        'The proxy follows mirror redirects to the nearest node; large files support resume and parallel chunks.',
        'Only publicly downloadable files are proxied; project description pages (HTML) are not.'
      ],
      parseTitle: 'Browse project files',
      parseSubtitle: 'Paste a SourceForge project page or file link to list folders, downloadable files and accelerated links.',
      parsePlaceholder: 'Paste a project link, e.g. sourceforge.net/projects/sevenzip/files/',
      parseBtn: 'Parse project',
      parsing: 'Parsing…',
      colName: 'Name', colSize: 'Size', colDate: 'Modified', colDownloads: 'Downloads',
      dir: 'Folder', file: 'File',
      download: 'Download',
      openDir: 'Open folder',
      parent: 'Parent folder',
      emptyItems: 'No downloadable files in this folder',
      errBlocked: 'SourceForge temporarily blocked the server request, please retry later',
      errFail: 'Parse failed, check the link and retry',
      rssNote: 'Latest releases from the official RSS feed. Older versions and the full folder tree can be browsed via a specific folder link.',
      crumbHome: 'Root',
      parseNote: 'Note: SourceForge parsing lists files and download links under the Files folder; source code lives in the project Git/SVN repository and must be cloned separately; README and docs follow the matching files in the list.'
    },
    sheet: {
      title: 'OpenSheet Sheets to JSON',
      subtitle: 'Turn a public Google Sheet into a lightweight JSON API without Google Cloud auth or an API key.',
      idLabel: 'Sheet link or Spreadsheet ID',
      idPlaceholder: 'Paste a link, or the ID between /d/ and /edit',
      sheetLabel: 'Sheet name or index (optional)',
      sheetPlaceholder: 'e.g. list or 1',
      rawLabel: 'Raw values',
      go: 'Generate & preview', loading: 'Loading…',
      copy: 'Copy', copied: 'Copied',
      error: 'Failed to fetch', errorEmpty: 'Paste a sheet link or ID first', empty: 'No data in the sheet',
      stepsTitle: 'Three steps',
      steps: [
        'Click Share in Google Sheets and set access to “Anyone with the link can view”.',
        'Extract the ID between /d/ and /edit from the address bar and paste it above.',
        'Use the generated API link to get clean JSON row objects for your frontend or app.'
      ]
    },
    faq: {
      title: 'FAQ',
      toc: 'Contents',
      menu: 'Menu',
      items: [
        {
          q: 'Why does opening a Releases page look blank?',
          a: '/releases/tag/... is a GitHub web page (HTML). This service only proxies downloadable files, not web pages — the page\'s styles, scripts and API calls do not go through the proxy, so only an empty shell shows. Read release notes directly on GitHub; for files, use an asset link of the form /releases/download/version/file and prepend this site\'s domain.'
        },
        {
          q: 'Does resume and multi-threaded download work?',
          a: 'Yes. Range headers are forwarded as-is, so wget -c and aria2 chunks work; responses return 206 Partial Content with Content-Range.'
        },
        {
          q: 'Why is it slow or returning 429?',
          a: 'GitHub rate-limits by egress IP. Anonymous requests are throttled during peaks (403 / 429). Avoid peak hours, attach a personal Token for api.github.com to raise quota, or use parallel chunks for large files.'
        },
        {
          q: 'Is it safe for private repos?',
          a: 'The proxy streams without storing the request body. Token-bearing requests are never written to the edge cache. Keep credentialed URLs off public pages.'
        },
        {
          q: 'What gets cached?',
          a: 'Only public GETs that are 200, with no Range and no Authorization, and within size limits. Private repos and ranged requests are never cached.'
        },
        {
          q: 'What resources are supported?',
          a: 'GitHub: release assets, Raw, Archive, Gist, REST API, avatars and repo images; Docker: Docker Hub, GHCR, GCR, Quay images; npm: read-only acceleration for public package metadata and tarballs (/npm/); plus a SourceForge download proxy and public Google Sheets to JSON. GitHub web browsing, Actions artifacts and private repo pages are out of scope.'
        },
        {
          q: 'Pull returns 401 / 403, what now?',
          a: 'Public images pull anonymously. 401 usually means a missing library/ prefix or an unreleased image; 403 means the image is private or requires login. For private images, docker login to the upstream first, then use the mirror; this service never stores your credentials. GHCR / GCR / Quay references need their registry prefix (see "Multi-registry prefixes" in the guide).'
        },
        {
          q: 'How do I route npm install through this mirror?',
          a: 'Point the npm registry at https://gh.gpt6666.org/npm/: run npm config set registry https://gh.gpt6666.org/npm/ globally, add --registry=https://gh.gpt6666.org/npm/ for a single install, or commit registry=https://gh.gpt6666.org/npm/ in a project .npmrc. See the npm page (/npm) and the "npm dependency mirror" guide section for full examples. This endpoint is served by the Hong Kong main node only; the Cloudflare edge node does not support it yet.'
        },
        {
          q: 'Why are esbuild / puppeteer / electron binaries not accelerated?',
          a: 'Their prebuilt binaries are downloaded from their own CDNs or GitHub Releases during postinstall scripts, not as npm metadata or tarballs, so the registry proxy does not cover them. Configure each project’s binary mirror according to its own documentation; ordinary JavaScript dependencies still go through this site.'
        },
        {
          q: 'npm reports audit failures or 405; can I publish or use private packages?',
          a: 'This is a read-only mirror of public packages; login, publish, private packages and audit writes are not supported and return 405. A failed audit after install is only a warning and does not affect installation; set audit=false and fund=false in .npmrc to silence it. Switch back to the official registry for npm publish, login or private packages.'
        },
        {
          q: 'Large files drop or time out',
          a: 'Prefer wget -c or aria2 for resume and parallel chunks; Range is forwarded as-is. Retry if the upstream resets the connection. Never share private download links with Tokens publicly.'
        }
      ]
    },
    about: {
      title: 'About the Service',
      sections: [
        {
          title: 'Overview',
          paras: ['This site is a neutral open-source resource mirror and proxy for developers, researchers and maintainers. It addresses common pain points such as broken GitHub Release downloads, slow source clones, container image pull timeouts, slow SourceForge downloads and inconvenient access to public sheets caused by cross-border routing fluctuations. No extra local software is required: prepend this site’s domain to the original resource link to go through the accelerated network.']
        },
        {
          title: 'What We Offer',
          list: [
            'GitHub: proxy downloads for Release assets, Raw files, Archive tarballs, Gist, REST API, avatars and repo images',
            'Container images: accelerated pulls for Docker Hub, GHCR, GCR and Quay',
            'npm dependencies: read-only proxy acceleration for public package metadata and tarballs',
            'SourceForge: resolve mirror redirects and build fast direct links and commands',
            'OpenSheet: convert public Google Sheets to a JSON API without authentication'
          ]
        },
        {
          title: 'Principles and Security',
          list: [
            'Pure streaming transparent reverse proxy: data is forwarded in memory in real time; third-party code and binaries are never persisted to disk',
            'End-to-end HTTPS/TLS encryption between client and this site, and between this site and upstream sources',
            'Zero modification and no audit retention: resource content is not altered, no ad scripts are injected, and private request parameters are not logged'
          ]
        },
        {
          title: 'Contact and Feedback',
          paras: ['If you encounter node issues, certificate problems, or have suggestions for improvement, please reach out through the channels listed in this site’s guide.']
        }
      ]
    },
    terms: {
      title: 'Terms of Service',
      updated: 'Last updated: December 2026',
      sections: [
        {
          title: 'Acceptance and Scope',
          paras: ['By accessing or using the pages, converters or any resource proxied through this site, you confirm that you have read, understood and agree to these Terms of Service. If you do not agree with any part of these terms, please stop using the service.']
        },
        {
          title: 'Permitted Use and Prohibited Conduct',
          list: [
            'The service is provided only for lawful software development, academic research, mirror distribution and automated builds',
            'Do not pull, relay or distribute malware, trojans, ransomware or unauthorized penetration tools',
            'Do not use it to infringe third-party intellectual property, trade secrets or copyrights',
            'Do not run abuse scans, CC attacks or resource-exhaustion attacks against this site or upstream GitHub, Docker Hub, SourceForge and other infrastructure'
          ]
        },
        {
          title: 'Disclaimer and Neutrality',
          paras: ['As a technically neutral streaming reverse proxy, this site does not own, control or guarantee the authenticity, legality or integrity of files hosted on GitHub, Docker Hub, SourceForge and other platforms. You are responsible for auditing any scripts or binaries you download or run, and assume the risks accordingly.']
        },
        {
          title: 'Interpretation and Feedback',
          paras: ['For questions about these terms, compliance reports or copyright complaints, please use the channels listed in this site’s guide.']
        }
      ]
    },
    privacy: {
      title: 'Privacy Policy',
      updated: 'Last updated: December 2026',
      sections: [
        {
          title: 'Information We Collect',
          paras: ['This site does not require an account and does not collect sensitive details such as ID numbers, phone numbers, passwords or contacts. Servers keep only a minimal amount of standard network technical logs (anonymized IP, request path, User-Agent, response status and timestamp), used only to prevent abuse and measure bandwidth quality, and cleared on a short rolling window.']
        },
        {
          title: 'Data Handling and Caching',
          paras: ['Repository content, Release files or sheet data proxied through this site are not persisted to local disk. Requests are forwarded through an in-memory pipeline and released after completion; private and credential-bearing requests are never placed in the public cache.']
        },
        {
          title: 'Third-Party Services',
          paras: ['This site offers no payment, registration or account system. When you are redirected to GitHub, Docker Hub, SourceForge, Google Sheets or other third-party platforms, their own privacy policies govern the collection and processing of your data.']
        },
        {
          title: 'Questions and Feedback',
          paras: ['If you have questions about this policy or a compliance request, please use the channels listed in this site’s guide.']
        }
      ]
    },
    analytics: {
      title: 'Traffic Stats',
      online: 'Node online',
      uptime: 'Uptime',
      total: 'Total requests',
      bytes: 'Traffic relayed',
      success: 'Success',
      failed: 'Failed',
      categoryTitle: 'By service',
      statusTitle: 'Status code breakdown',
      trendTitle: 'Requests · last 60 minutes',
      nodeTitle: 'Node and upstreams',
      nodes: [
        'Two-node setup: the main node on a Hong Kong VPS, gh.gpt6666.org, and a Cloudflare Worker edge node, cf-proxy.gpt6666.org, transparently forwarding to GitHub, Docker Hub, GHCR, GCR, Quay, SourceForge and Google Sheets upstreams',
        'In-memory counters are also aggregated per day and persisted on the main node for 90 days, so history survives restarts while the current-process counters start from zero'
      ],
      note: 'Only request totals, categories, status codes and relayed bytes are recorded. Visitor IPs, User-Agents and specific repo names are not stored; daily history comes from the main node.',
      dailyTitle: 'Requests · last 7 / 30 days (main node)',
      dailyNote: 'Aggregated by Asia/Shanghai calendar day with counts and bytes only. Current-process counters live in memory; daily history is stored for 90 days.',
      range7: '7 days',
      range30: '30 days',
      dailyTotal: 'Requests',
      dailyBytes: 'Traffic',
      dailyError: 'Errors',
      edgeNote: 'Edge-node stats are aggregated across Worker isolates through KV and are approximate; counters reset after an isolate cold start, and relayed bytes may read slightly low due to cross-isolate sync, so figures can differ a little from the main node.',
      mainNode: 'Main VPS',
      edgeNode: 'CF Edge',
      mergedTitle: 'Combined nodes',
      offline: 'Offline / unavailable',
      refresh: 'Refresh',
      empty: 'No requests yet',
      cats: { github: 'GitHub', registry: 'Docker images', npm: 'npm packages', speed: 'Speed tests', sourceforge: 'SourceForge', sheet: 'Sheets to JSON' },
      status: { '2xx': '2xx success', '3xx': '3xx redirect', '4xx': '4xx client', '5xx': '5xx server' },
      securityTitle: 'Security blocks',
      securityNote: 'Blocks aggregated by reason. Only counters are kept — no IPs, User-Agents or target URLs. Blocks on the CF edge node and platform rules are reported in the Cloudflare dashboard.',
      security: { hotlink: 'Hotlink', rate: 'Rate limit', busy: 'Concurrency', quota: 'Traffic quota', blocked: 'IP blocklist' }
    },
    notice: { maintenance: 'Maintenance', notice: 'Notice', more: 'Learn more', close: 'Dismiss notice' },
    apiDocs: {
      title: 'Public API Docs',
      subtitle: 'GH-Proxy exposes a set of read-only public endpoints for scripts, bots and dashboards. No authentication is required; all endpoints share site-wide rate limits.',
      baseLabel: 'Base URL',
      copy: 'Copy',
      copied: 'Copied',
      notesTitle: 'General notes',
      notes: [
        'All endpoints return UTF-8 JSON or binary streams and allow cross-origin GET/HEAD; no visitor IP, User-Agent or repo name is stored.',
        'Requests are subject to tiered rate limits and a daily per-IP egress quota; exceeding them returns 429.',
        'The repo query parameter uses owner/repo format; Google Sheets must be shared as “anyone with the link can view”.'
      ],
      paramsLabel: 'Parameters',
      exampleLabel: 'Example',
      sections: [
        {
          id: 'github', icon: 'github', title: 'GitHub proxy & parsing',
          desc: 'Prepend the base URL to any GitHub link for streaming proxy, or call the structured parsing endpoints.',
          items: [
            { method: 'GET', path: '/https://github.com/{owner}/{repo}/releases/download/{tag}/{file}', title: 'Release / Raw / Archive proxy', desc: 'Prepend the full GitHub URL verbatim; streams transparently with Range resume support.', code: 'curl -L -O "https://gh.gpt6666.org/https://github.com/clash-verge-rev/clash-verge-rev/releases/download/v2.6.0/Clash.Verge_2.6.0_x64-setup.exe"' },
            { method: 'GET', path: '/api/releases?repo={owner}/{repo}', title: 'Parse repository releases', desc: 'Returns the latest release, assets, sizes and download URLs with a short in-memory cache.', params: [['repo', 'Required, owner/repo']], code: 'curl "https://gh.gpt6666.org/api/releases?repo=clash-verge-rev/clash-verge-rev"' },
            { method: 'GET', path: '/api/branches?repo={owner}/{repo}', title: 'Parse repository branches', desc: 'Returns the default branch and branch list for archive downloads.', params: [['repo', 'Required, owner/repo']], code: 'curl "https://gh.gpt6666.org/api/branches?repo=clash-verge-rev/clash-verge-rev"' },
            { method: 'GET', path: '/api/readme?repo={owner}/{repo}', title: 'Parse README', desc: 'Returns repository metadata, default branch and raw README content.', params: [['repo', 'Required, owner/repo']], code: 'curl "https://gh.gpt6666.org/api/readme?repo=clash-verge-rev/clash-verge-rev"' }
          ]
        },
        {
          id: 'mirror', icon: 'cube', title: 'Mirrors & converters',
          desc: 'Docker, npm, SourceForge and Google Sheets acceleration endpoints.',
          items: [
            { method: 'GET', path: '/v2/{registry}/{repo}/manifests/{ref}', title: 'Docker Registry mirror', desc: 'Pull gh.gpt6666.org/{image} directly or configure it as a registry mirror.', code: 'docker pull gh.gpt6666.org/library/nginx:latest' },
            { method: 'GET', path: '/npm/{package}', title: 'npm registry mirror', desc: 'Proxies package metadata and rewrites tarball URLs while keeping integrity checks intact; read-only install path.', code: 'npm config set registry https://gh.gpt6666.org/npm/\nnpm install lodash' },
            { method: 'GET', path: '/api/sf?url={sourceforgeUrl}', title: 'SourceForge directory parser', desc: 'Parses a project directory or RSS feed into items with names, paths, sizes and download links.', params: [['url', 'SourceForge project or file page URL'], ['project / path', 'Optional alternatives to url']], code: 'curl "https://gh.gpt6666.org/api/sf?url=https://sourceforge.net/projects/sevenzip/"' },
            { method: 'GET', path: '/api/sheets?id={sheetId}&sheet={name}&raw=1', title: 'Google Sheets to JSON', desc: 'Converts a public sheet into an array of objects using the first row as keys; raw=1 keeps displayed values.', params: [['id', 'Required, Google Sheets document ID'], ['sheet', 'Optional worksheet name'], ['raw', 'Optional, 1 for raw values']], code: 'curl "https://gh.gpt6666.org/api/sheets?id=1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms&raw=1"' }
          ]
        },
      ]
    },
    ad: { label: 'Ad', cta: 'Learn more' },
  status: {"title": "Service Status", "subtitle": "Live availability of the main and edge nodes, upstream services and recent events.", "refresh": "Refresh", "loading": "Loading…", "updated": "Updated", "autoNote": "Refreshes every 30 seconds", "maintenance": "Maintenance notice", "loadFail": "Failed to load status. Please try again later.", "nodeTitle": "Acceleration nodes", "latency": "Latency", "availability": "Availability", "samples": "Recent latency", "noData": "No probe data yet", "lastCheck": "Last check", "services": "Upstream services", "servicesNote": "Probed every 5 minutes", "events": "Recent events", "eventsEmpty": "No node incidents recorded", "eventUp": "Node recovered", "eventDown": "Node unavailable", "backHome": "Back to home", "viewAnalytics": "View traffic stats", "viewDocs": "API docs", "overall": {"operational": "All services operational", "degraded": "Partial service degradation", "down": "Service unavailable", "unknown": "Checking status"}, "overallDesc": {"operational": "The main node and upstream services are responding normally.", "degraded": "Some nodes or upstream services are degraded; other features remain available.", "down": "Both the main and edge nodes are unavailable.", "unknown": "Waiting for the first health check."}, "nodeNames": {"main": "Main VPS", "edge": "CF Edge"}, "svcNames": {"github": "GitHub", "docker": "Docker Hub", "npm": "NPM", "sourceforge": "SourceForge", "sheets": "Google Sheets"}, "nodeState": {"up": "Operational", "down": "Unavailable", "unknown": "Unknown"}, "svcState": {"up": "Operational", "down": "Degraded", "unknown": "Checking"}},
  notFound: {"title": "Page not found", "desc": "The page you requested does not exist. The link may be outdated or mistyped.", "home": "Back to home", "status": "Service status"},
    footer: '© GH-Proxy · GitHub Acceleration Gateway',
    footerSource: 'Source Code',
    seo: {
      status: {"title": "Service Status · GH-Proxy", "description": "Live availability of GH-Proxy main and CF edge nodes, upstream services and recent events, refreshed every 30 seconds."}, notfound: {"title": "Page Not Found · GH-Proxy", "description": "The requested page does not exist or the link has expired."},
      home: { title: 'GH-Proxy · GitHub Acceleration Gateway', description: 'Paste a repo to parse releases, branches and README; stream Release assets, Raw, Archive, Gist, Git Clone and REST API, with a Docker Hub mirror.' },
      guide: { title: 'Guide · GH-Proxy', description: 'Prepend this site to any GitHub URL to accelerate downloads, covering Release assets, Raw, Archive, Gist, Git Clone and global git rewrite.' },
      faq: { title: 'FAQ · GH-Proxy', description: 'Why Releases pages look blank, resume and multi-threaded download, 429 throttling, private repo safety, caching policy and supported resources.' },
      docker: { title: 'Docker Hub Mirror · GH-Proxy', description: 'Register this site as a Docker registry mirror: edit daemon.json, restart Docker, and docker pull goes through the proxy automatically.' },
      npm: { title: 'npm Mirror · GH-Proxy', description: 'Point npm at this site to proxy package metadata and tarballs with unchanged integrity checks; public read-only install path only.' },
      sourceforge: { title: 'SourceForge Mirror · GH-Proxy', description: 'Resolve SourceForge mirror redirects and build direct / Wget / cURL accelerated commands with resume support.' },
      opensheet: { title: 'OpenSheet Sheets to JSON · GH-Proxy', description: 'Convert a public Google Sheet to a JSON API without auth; paste the ID to preview and copy the API link.' },
      about: { title: 'About · GH-Proxy', description: 'What this site is, the GitHub, Docker, SourceForge and Sheets-to-JSON accelerators it offers, and its principles and security practices.' },
      terms: { title: 'Terms of Service · GH-Proxy', description: 'Terms acceptance, permitted use, prohibited conduct and the technical-neutrality disclaimer for this acceleration service.' },
      privacy: { title: 'Privacy Policy · GH-Proxy', description: 'What information is collected, how data is handled and cached in memory, third-party services, and how to raise privacy feedback.' },
      analytics: { title: 'Traffic Stats · GH-Proxy', description: 'Live request totals, service share, status codes, last 60-minute trend and 30-day daily history.' },
      docs: { title: 'Public API Docs · GH-Proxy', description: 'GH-Proxy public API reference: GitHub proxy and repo parsing, Docker / npm mirrors, SourceForge and Sheets to JSON.' }
    }
  },
  ja,
  ar
}

// 语言包按需覆盖：代码块、URL 等通用内容自动继承英文，减少重复维护
function mergeLocale(base, over) {
  if (Array.isArray(base)) {
    if (!Array.isArray(over)) return base
    return base.map((item, i) => (i < over.length ? mergeLocale(item, over[i]) : item))
  }
  if (base && typeof base === 'object') {
    if (!over || typeof over !== 'object') return base
    const out = { ...base }
    for (const key of Object.keys(over)) {
      out[key] = key in base ? mergeLocale(base[key], over[key]) : over[key]
    }
    return out
  }
  return typeof over === 'string' ? over : base
}

export const messages = {
  ...rawMessages,
  th: mergeLocale(rawMessages.en, thOverrides),
  es: mergeLocale(rawMessages.en, esOverrides),
  fr: mergeLocale(rawMessages.en, frOverrides),
  de: mergeLocale(rawMessages.en, deOverrides)
}

export const LANGS = [
  { code: 'zh', label: '简体中文', short: 'ZH', prefix: '' },
  { code: 'en', label: 'English', short: 'EN', prefix: '/en' },
  { code: 'ja', label: '日本語', short: 'JA', prefix: '/ja' },
  { code: 'ar', label: 'العربية', short: 'AR', prefix: '/ar' },
  { code: 'th', label: 'ไทย', short: 'TH', prefix: '/th' },
  { code: 'es', label: 'Español', short: 'ES', prefix: '/es' },
  { code: 'fr', label: 'Français', short: 'FR', prefix: '/fr' },
  { code: 'de', label: 'Deutsch', short: 'DE', prefix: '/de' }
]

const LANG_STORAGE_KEY = 'gh-proxy-lang'
let preferredLang
let preferredLoaded = false

export function normalizeLang(input) {
  const base = String(input || '').toLowerCase().split('-')[0]
  return LANGS.some((l) => l.code === base) ? base : null
}
export function getPreferredLang() {
  if (!preferredLoaded) {
    preferredLoaded = true
    try { preferredLang = normalizeLang(localStorage.getItem(LANG_STORAGE_KEY)) } catch { preferredLang = null }
  }
  return preferredLang
}
export function setPreferredLang(code) {
  const normalized = normalizeLang(code)
  preferredLang = normalized
  preferredLoaded = true
  try {
    if (normalized) localStorage.setItem(LANG_STORAGE_KEY, normalized)
  } catch { /* 隐私模式忽略 */ }
}
export function detectBrowserLang() {
  if (typeof navigator === 'undefined') return null
  const list = Array.isArray(navigator.languages) && navigator.languages.length
    ? navigator.languages
    : [navigator.language]
  for (const item of list) {
    const code = normalizeLang(item)
    if (code) return code
  }
  return null
}

export function useI18n() {
  const route = useRoute()
  const lang = computed(() => (messages[route.meta.lang] ? route.meta.lang : 'zh'))
  const t = computed(() => messages[lang.value])
  return { lang, t }
}
