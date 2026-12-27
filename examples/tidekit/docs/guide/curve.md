---
title: 潮汐曲线
description: 查看月湾站 2026 年 6 月 18 日的逐时潮位，用 TideKit 找出最高点、最低点和日内潮差。
time: '2026-06-18'
---

月湾一天里有两次明显的涨落。图中的橙色圆点标出 24 次采样中的最高和最低潮位。

@chartStart
{
  animation: false,
  backgroundColor: 'transparent',
  title: {
    text: '月湾站 · 逐时潮位（米）',
    subtext: 'BAY01    /    2026-06-18    /    北京时间',
    left: 0, top: 0, itemGap: 12,
    textStyle: { fontSize: 22, fontWeight: 600 },
    subtextStyle: { fontSize: 16 }
  },
  grid: { left: 52, right: 32, top: 108, bottom: 48 },
  xAxis: {
    type: 'category', boundaryGap: false,
    data: [
      '00:00', '01:00', '02:00', '03:00', '04:00', '05:00',
      '06:00', '07:00', '08:00', '09:00', '10:00', '11:00',
      '12:00', '13:00', '14:00', '15:00', '16:00', '17:00',
      '18:00', '19:00', '20:00', '21:00', '22:00', '23:00'
    ],
    axisLine: { lineStyle: { color: 'rgba(8,127,134,0.45)' } },
    axisTick: { show: false },
    axisLabel: { interval: 3, margin: 16, fontSize: 16, color: '#486A6D', showMaxLabel: true, hideOverlap: true }
  },
  yAxis: {
    type: 'value', min: 0, max: 3, interval: 0.5,
    axisLabel: { fontSize: 16, margin: 14 },
    splitLine: { lineStyle: { type: 'dashed', color: 'rgba(92,157,155,0.28)' } }
  },
  series: [{
    name: '月湾潮位', type: 'line', smooth: 0.3, smoothMonotone: 'x',
    showSymbol: false,
    lineStyle: { color: '#087F86', width: 4 },
    areaStyle: {
      opacity: 1,
      color: {
        type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
        colorStops: [
          { offset: 0, color: 'rgba(94,213,184,0.38)' },
          { offset: 1, color: 'rgba(174,239,219,0.08)' }
        ]
      }
    },
    data: [
      1.4, 1.85, 2.32, 2.68, 2.82, 2.65, 2.24, 1.72, 1.16, 0.7, 0.42, 0.48,
      0.8, 1.29, 1.86, 2.33, 2.55, 2.48, 2.08, 1.53, 1.02, 0.65, 0.54, 0.78
    ],
    markPoint: {
      symbol: 'circle', symbolSize: 17,
      itemStyle: { color: '#F28B39', borderColor: '#fff', borderWidth: 3 },
      label: { formatter: '{b}', fontSize: 17, fontWeight: 600, distance: 8 },
      data: [
        { type: 'max', name: '04:00 · 2.82 m', label: { position: 'top' } },
        { type: 'min', name: '10:00 · 0.42 m', label: { position: 'bottom' } }
      ]
    }
  }]
}
@chartEnd

## 读出两次涨落 {#read}

从 **04:00** 到 **10:00**，潮位从 2.82 米降到 0.42 米，六小时内下降了 **2.40 米**。下午的峰值出现在 16:00，比凌晨低 0.27 米。

| 时段 | 峰值 | 谷值 | 落差 |
| --- | --- | --- | ---: |
| 凌晨至上午 | 04:00 · 2.82 米 | 10:00 · 0.42 米 | 2.40 米 |
| 下午至夜间 | 16:00 · 2.55 米 | 22:00 · 0.54 米 | 2.01 米 |

## 用 24 个点画一条线 {#draw}

把下面的代码保存到 [tidekit.mjs](/tidekit.mjs) 旁边的 `draw.mjs` 中。运行 `node draw.mjs`，再用浏览器打开生成的 `bay.html`，就能看到一条连接所有样本的折线。

```js {5-6}
import { writeFileSync } from "node:fs";
import { getTides } from "./tidekit.mjs";

const points = getTides("BAY01").map(({ height }, hour) => {
  const x = 12 + hour * 32;
  const y = 252 - height * 80;
  return `${x},${y}`;
});

writeFileSync("bay.html", `<svg viewBox="0 0 760 264">
  <polyline points="${points.join(" ")}" fill="none"
    stroke="#087F86" stroke-width="4" stroke-linejoin="round"/>
</svg>`);
```

横向每隔 32 个单位放一个整点。SVG 的纵坐标向下增大，所以要从零米对应的纵坐标 252 中减去潮位高度，每米换算成 80 个单位。

## 找到四个转折点 {#turns}

用 [getExtremes](/api/sdk#extremes) 可以找到图中的两个橙色圆点。要把下午和晚上的转折也找出来，就比较每个整点前后的潮位变化。两个差值一正一负，表示潮位由涨转落或由落转涨。

在同一目录中单独运行下面的脚本。

```js {6-8}
import { getTides } from "./tidekit.mjs";

const series = getTides("BAY01");
const turns = series.filter(({ height }, i) => {
  if (i === 0 || i === series.length - 1) return false;
  const before = height - series[i - 1].height;
  const after = series[i + 1].height - height;
  return before * after < 0;
});

console.table(turns);
```

::: tip 换一个站点
把 `BAY01` 改为 `ISL02`，再运行一次脚本。灯塔岛只会列出 05:00、11:00 和 17:00 三个时刻。23:00 是[当天最后一条记录](/guide/data)，缺少下一小时的数据，无法判断潮位是否已经转为上涨。
:::

曲线只连接整点样本，无法确定两次采样之间的精确转折时刻。这里使用模拟数据，请勿用于航行或出海决策。
