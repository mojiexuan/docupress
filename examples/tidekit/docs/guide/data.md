---
title: 数据与单位
time: '2026-06-18'
description: 了解 TideKit 的站点编号、北京时间和潮位单位，用月湾的逐小时记录计算最高与最低潮位的差值。
---

TideKit 为每个站点提供 2026 年 6 月 18 日的 **24 条整点记录**。调用 `getTides("BAY01")` 读取月湾，换成 `"ISL02"` 就能读取灯塔岛。

::: info 模拟数据
站点和潮位均为虚构，仅供程序演示。每次运行都会得到同一组数值。
:::

## 按小时读取记录

数组从北京时间 00:00 开始，最后一条是 23:00。每条记录包含 `time` 和 `height` 两个字段。以月湾为例，数组下标正好对应小时数。

| 下标 | `time`（北京时间） | `height`（米） |
| ---: | :--- | ---: |
| 0 | 00:00 | 1.40 |
| 4 | 04:00 | 2.82 |
| 10 | 10:00 | 0.42 |
| 23 | 23:00 | 0.78 |

`time` 是固定格式的字符串，直接显示即可。`height` 是数值，读到的 `1.4` 和表格里的 `1.40` 表示相同的高度。

## 计算一天的潮位差

把[快速开始](/guide/start)里的 `demo.mjs` 内容换成下面的代码，再运行 `node demo.mjs`。先用米计算差值，再乘以 100 换算为厘米。

```js {5-6}
import { getTides, getExtremes } from "./tidekit.mjs";

const series = getTides("BAY01");
const { high, low } = getExtremes(series);
const meters = high.height - low.height;
const centimeters = Math.round(meters * 100);

console.log(meters.toFixed(2), "米 =", centimeters, "厘米");
```

月湾的最高记录是 2.82 米，最低记录是 0.42 米。运行结果为 **2.40 米 = 240 厘米**。这里比较的是整点记录，两个整点之间没有采样。

::: tip 在最后一步格式化
`toFixed(2)` 会返回字符串。计算时保留原始数值，输出时再补齐两位小数。
:::

使用 TypeScript 时，把 [tidekit.d.mts](/tidekit.d.mts) 和 [tidekit.mjs](/tidekit.mjs) 放在同一目录。各函数的参数和返回值见 [SDK 参考](/api/sdk)。
