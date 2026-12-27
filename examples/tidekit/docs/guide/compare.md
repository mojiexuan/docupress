---
title: 对比两个站点
description: 在同一时间窗口内计算月湾与灯塔岛的整点潮差，并找出两站读数相差最大的时刻。
time: '2026-06-18'
---

月湾在凌晨 4 点达到当天最高读数，灯塔岛则晚了一个小时。如果只比较凌晨 4 点的数据，我们会漏掉灯塔岛的最高点。下面分别比较两站的日内变化和同一时刻的读数。

## 计算日内潮差

在 [快速开始](/guide/start) 里创建的文件夹中新建 `compare.mjs`。每个站点单独取最大值和最小值，做减法后再保留两位小数。

~~~js {5-6}
import { getStations, getTides, getExtremes } from "./tidekit.mjs";

const rows = getStations().map(({ name, id }) => {
  const series = getTides(id);
  const { high, low } = getExtremes(series);
  const range = high.height - low.height;
  return {
    name, high: high.height.toFixed(2),
    low: low.height.toFixed(2), range: range.toFixed(2)
  };
});

console.table(rows);
~~~

运行 `node compare.mjs`，可以读到下面这组结果。

| 站点 | 最高读数 | 最低读数 | 整点潮差 |
| --- | ---: | ---: | ---: |
| 月湾 | 2.82 m | 0.42 m | **2.40 m** |
| 灯塔岛 | 2.61 m | 0.55 m | **2.06 m** |

月湾这一天的整点潮差比灯塔岛大 **34 厘米**。两站的读数在哪个时刻相差最大？我们需要逐小时比较。

## 逐小时对齐

把下面的代码接到 `compare.mjs` 末尾，用 `time` 作为查找键。这样即使一组数据先后顺序发生变化，也能把同一时刻的两条记录配对。

~~~js
const island = new Map(
  getTides("ISL02").map(point => [point.time, point.height])
);
const gaps = getTides("BAY01")
  .filter(point => island.has(point.time))
  .map(({ time, height }) => ({
    time, gap: Math.abs(height - island.get(time))
  }));

const widest = gaps.reduce((a, b) => a.gap >= b.gap ? a : b);
console.log(widest.time, widest.gap.toFixed(2));
~~~

::: details 展开查看答案
最大的差值出现在 **08:00**。月湾的读数为 1.16 米，灯塔岛的读数为 1.72 米。两者相差 0.56 米。

两个站点的数据都来自同一天、同一时区，且使用相同的模拟基准面，所以可以直接按时间对齐。
:::

## 换成自己的数据

- [x] 时间都换算到同一时区
- [x] 潮位都换算为米
- [ ] 筛选两个站点均有记录的时刻
- [ ] 检查是否存在重复或缺失的时间戳

如果配对后没有记录，先处理空数组，再调用 `reduce`。具体字段约定见 [数据与单位](/guide/data)。
