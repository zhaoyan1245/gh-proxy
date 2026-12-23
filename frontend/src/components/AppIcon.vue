<script setup>
// 品牌与界面图标：自托管 Font Awesome 6 Free 子集（随站点静态资源一起部署，无外部 CDN 请求）
// SourceForge / Google Sheets 在 Font Awesome Free 中没有品牌字形，使用内联 SVG 路径兜底。
defineProps({
  name: { type: String, required: true },
})

const FA = {
  github: 'fa-brands fa-github',
  docker: 'fa-brands fa-docker',
  npm: 'fa-brands fa-npm',
  cloudflare: 'fa-brands fa-cloudflare',
  server: 'fa-solid fa-server',
  gauge: 'fa-solid fa-gauge-high',
  analytics: 'fa-solid fa-chart-line',
  bolt: 'fa-solid fa-bolt',
  shield: 'fa-solid fa-shield-halved',
  target: 'fa-solid fa-bullseye',
  book: 'fa-solid fa-book-open',
  question: 'fa-solid fa-circle-question',
  info: 'fa-solid fa-circle-info',
  scroll: 'fa-solid fa-scroll',
  lock: 'fa-solid fa-shield-halved',
  copy: 'fa-solid fa-copy',
  download: 'fa-solid fa-download',
  link: 'fa-solid fa-link',
  table: 'fa-solid fa-table-cells-large',
  arrow: 'fa-solid fa-arrow-right',
  rocket: 'fa-solid fa-rocket',
  search: 'fa-solid fa-magnifying-glass',
  paste: 'fa-solid fa-paste',
  cube: 'fa-solid fa-cube',
  branch: 'fa-solid fa-code-branch',
  refresh: 'fa-solid fa-rotate-right',
  bell: 'fa-solid fa-bell',
  database: 'fa-solid fa-database',
  key: 'fa-solid fa-key',
  pulse: 'fa-solid fa-heart-pulse',
  megaphone: 'fa-solid fa-bullhorn',
  clock: 'fa-solid fa-clock-rotate-left',
}

const SVG = {
  globe: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z',
  code: 'M9.4 16.6 4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4zm5.2 0 4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4z',
  sourceforge: 'M9.998 1.4648c-.088 0-.1761.0395-.2402.1036L.1016 11.2148c-.1361.1281-.1361.3444 0 .4805l9.1523 9.1348c.064.072.1522.1054.2402.1054.0881 0 .1743-.0414.2383-.1054l1.3692-1.3848c.136-.128.136-.3444 0-.4805l-7.172-7.1738a.4682.4682 0 010-.664l9.0782-9.0782c.1201-.12.1123-.2728.0723-.377-.04-.096-.1444-.207-.3125-.207H9.998zm4.5313 1.5918c-.088 0-.1762.0415-.2402.1055l-1.3926 1.3926c-.1361.128-.1361.3444 0 .4805l7.1719 7.1816c.088.088.1367.208.1367.3281 0 .1201-.0487.24-.1367.3281l-9.0782 9.0782c-.12.12-.1123.2728-.0722.377.04.096.1443.207.3125.207v-.0079H14c.088 0 .1762-.0316.2402-.0957l9.6563-9.6543c.072-.064.1035-.1521.1035-.2402 0-.088-.0395-.1762-.1035-.2402l-9.127-9.1348c-.064-.072-.1521-.1055-.2402-.1055zM11.4336 6.213c-.1125.005-.2164.1007-.211.2383.1442 2.2176-2.6425 2.7635-2.6425 6.246v.0235c0 2.1216 1.6026 3.8418 3.58 3.8418 1.9775 0 3.5782-1.7202 3.5782-3.8418v-.0234c0-.9848-.3679-1.9225-.7442-2.627-.072-.136-.2896-.087-.2656.041.6725 2.9943-1.0156 4.8507-1.0156 2.545 0-3.931-1.3943-5.7162-2.1309-6.3887a.2072.2072 0 00-.1484-.0547Z',
  sheets: 'M11.318 12.545H7.91v-1.909h3.41v1.91zM14.728 0v6h6l-6-6zm1.363 10.636h-3.41v1.91h3.41v-1.91zm0 3.273h-3.41v1.91h3.41v-1.91zM20.727 6.5v15.864c0 .904-.732 1.636-1.636 1.636H4.909a1.636 1.636 0 0 1-1.636-1.636V1.636C3.273.732 4.005 0 4.909 0h9.318v6.5h6.5zm-3.273 2.773H6.545v7.909h10.91v-7.91zm-6.136 4.636H7.91v1.91h3.41v-1.91z',
}
</script>

<template>
  <i v-if="FA[name]" :class="FA[name]" aria-hidden="true"></i>
  <svg v-else-if="SVG[name]" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" :d="SVG[name]" /></svg>
</template>
