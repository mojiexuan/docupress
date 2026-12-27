---
title: 快速开始
time: '2026-06-18'
description: 下载 TideKit，用 Node.js 在本地找出月湾和灯塔岛一天中最高、最低的整点潮位。
---

把 [tidekit.mjs](/tidekit.mjs) 保存到一个空文件夹。如果浏览器直接显示源码，右键单击链接，选择“链接另存为”。保留文件名和 `.mjs` 扩展名。

TideKit v1.0.0 自带两个虚构站点的数据。电脑上有 Node.js 就能运行，无需安装依赖或联网。

## 读取两个站点的潮位

在同一文件夹新建 `demo.mjs`，写入下面的代码。循环每次取一个站点的 24 条记录，再找出其中最高和最低的两条。

```js {4-5}
import { getStations, getTides, getExtremes } from "./tidekit.mjs";

for (const { id, name } of getStations()) {
  const series = getTides(id);
  const { high, low } = getExtremes(series);
  console.log(id, name);
  console.log("最高", high.time, high.height.toFixed(2), "米");
  console.log("最低", low.time, low.height.toFixed(2), "米");
}
```

## 在本地运行

打开终端，进入存放这两个文件的文件夹，运行以下命令。

```sh
node demo.mjs
```

终端会依次打印月湾和灯塔岛的结果。时间均为 2026 年 6 月 18 日北京时间。

```text
BAY01 月湾
最高 04:00 2.82 米
最低 10:00 0.42 米
ISL02 灯塔岛
最高 05:00 2.61 米
最低 11:00 0.55 米
```

::: tip 试试只看午后
把 `getExtremes(series)` 改为 `getExtremes(series.slice(12))`，保存后再运行一次。此时计算范围从 12:00 开始，月湾的最高值变为 16:00 的 **2.55 米**。
:::

接着可以学习[数据与单位](/guide/data)，或在[潮汐曲线](/guide/curve)上查看月湾一天的涨落。
