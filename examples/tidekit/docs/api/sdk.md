---
title: SDK 参考
description: TideKit v1.0.0 的站点查询、逐时潮位和极值计算接口，附返回值与可运行的 JavaScript 示例。
time: '2026-06-18'
---

TideKit v1.0.0 把两个站点的模拟数据放在本地模块里。三个函数都同步返回结果，读取数据时无需联网。

下载 [tidekit.mjs](/tidekit.mjs)。使用 TypeScript 时，把 [tidekit.d.mts](/tidekit.d.mts) 和模块放在同一目录。首次运行可参考[快速开始](/guide/start)。

## getStations() {#stations}

返回站点列表 `Station[]`。每条记录包含 `id` 和 `name`。界面上显示 `name`，查询潮位时传入 `id`。

| 站点 ID | 名称 |
| --- | --- |
| `BAY01` | 月湾 |
| `ISL02` | 灯塔岛 |

```js
import { getStations } from "./tidekit.mjs";

for (const { id, name } of getStations()) {
  console.log(id, name);
}
```

## getTides(stationId) {#tides}

传入一个站点 ID，返回按时间升序排列的 `TidePoint[]`。每站共 **24 条**，从 2026 年 6 月 18 日北京时间 00:00 到 23:00，每小时一条。传入未知站点 ID 会抛出 `RangeError`。

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `time` | `string` | 北京时间，24 小时制，格式为 `HH:mm` |
| `height` | `number` | 该时刻的潮位，单位为米 |

```js
import { getTides } from "./tidekit.mjs";

const series = getTides("BAY01");
console.log(series.length); // 24
console.log(series[0]);     // { time: "00:00", height: 1.4 }
console.log(series[23]);    // { time: "23:00", height: 0.78 }
```

## getExtremes(series) {#extremes}

传入非空采样序列，返回 `{ high, low }`。两个字段都是完整的采样点。用 `high.time` 读取最高点的时刻，用 `high.height` 读取对应潮位。若有并列，取输入中先出现的记录。

```js {3}
import { getTides, getExtremes } from "./tidekit.mjs";

const { high, low } = getExtremes(getTides("BAY01"));
console.log(high); // { time: "04:00", height: 2.82 }
console.log(low);  // { time: "10:00", height: 0.42 }
```

::: details 怎样只看下午的极值？
先按北京时间筛选 12:00 到 17:00 的六条记录，再把这段序列交给同一个函数。

```js
import { getTides, getExtremes } from "./tidekit.mjs";

const afternoon = getTides("BAY01").filter(
  ({ time }) => time >= "12:00" && time < "18:00"
);
const { high } = getExtremes(afternoon);
console.log(high); // { time: "16:00", height: 2.55 }
```
:::

传入空数组会抛出 `RangeError`。如果输入不是数组、`time` 不是字符串或 `height` 不是有限数值，函数会抛出 `TypeError`。

要找出一天中的每个波峰和波谷，参见[潮汐曲线中的转折点](/guide/curve#turns)。
