---
title: TideKit
description: 潮汐数据开发指南
slogan: 从 24 个逐时读数出发，用 JavaScript 找出一天中的最高和最低潮位，绘制可交互的潮汐曲线。
actions:
  - name: 快速开始
    link: /guide/start
  - name: SDK 参考
    link: /api/sdk
---

<section class="tide-demo" aria-label="月湾模拟潮位">
  <div class="reading">
    <div class="station"><span class="signal"></span>月湾观测站 <span class="station-id">BAY01</span></div>
    <div class="value"><output for="hour" id="height">1.86</output><span>米</span></div>
    <p><time id="moment">14:00</time><span class="separator">/</span><span id="trend">涨潮中</span></p>
  </div>
  <div class="graph">
    <div class="legend"><b>24 小时潮位</b><span>2026.06.18 · 模拟数据</span></div>
    <div class="plot">
      <svg id="series" viewBox="0 0 920 120" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#19b4ad" stop-opacity=".36"/><stop offset="1" stop-color="#19b4ad" stop-opacity=".025"/></linearGradient></defs>
        <path class="guide-lines" d="M0 14H920M0 62H920M0 110H920"/>
        <path id="wash" fill="url(#water)"/>
        <path id="curve" fill="none" stroke="currentColor" stroke-width="3" vector-effect="non-scaling-stroke"/>
      </svg>
      <div class="cursor"><span></span></div>
      <input id="hour" type="range" min="0" max="23" value="14" aria-label="选择观测时间" title="滑动或使用方向键查看逐时读数">
    </div>
    <div class="ticks" aria-hidden="true"><span>00:00</span><span>04:00</span><span>08:00</span><span>12:00</span><span>16:00</span><span>20:00</span><span>23:00</span></div>
  </div>
</section>
<script src="/preview.js" defer></script>

<nav class="paths" aria-label="继续阅读">
  <a href="/guide/data"><span class="symbol data"></span><b>数据与单位</b><span>认识时间、潮位与基准面。</span></a>
  <a href="/guide/curve"><span class="symbol curve"></span><b>潮汐曲线</b><span>把 24 个读数画成一条曲线。</span></a>
  <a href="/guide/compare"><span class="symbol compare"></span><b>对比两个站点</b><span>比较月湾和灯塔岛的潮差。</span></a>
</nav>

<footer class="colophon"><span>TideKit · 教学示例</span><span>由 DocuPress 构建</span></footer>
