---
title: 常见问题
description: 如何离线阅读、保存示例文件、解释数据差异，以及用自己的采样记录计算极值。
time: '2026-06-18'
---

遇到问题时，可以先用月湾的第一条记录核对环境。执行 `getTides("BAY01")[0]` 应得到 `{ time: "00:00", height: 1.4 }`。

## 示例运行

::: details 为什么点击模块链接后看到的是一页代码？
浏览器可能直接显示 JavaScript 文件。右键点击 [tidekit.mjs](/tidekit.mjs)，选择“链接另存为”，并确认保存后的文件名没有附加 `.txt`。示例代码和模块应放在同一个文件夹。
:::

::: details 为什么会提示找不到模块？
请在导入路径中保留 `./` 和完整的 `.mjs` 后缀。比如从 `demo.mjs` 引用同目录下的 `tidekit.mjs` 时使用 `import { getStations } from "./tidekit.mjs"`。
:::

::: details 需要申请 API 密钥吗？
不需要。两个站点的模拟样本都在下载的模块中。断网后仍然可以运行所有示例。
:::

## 数据解读

### 为什么只有 24 个点？

每小时采样一次。最后一条记录的时间为 23:00，次日 00:00 已经属于下一个日期。

### 曲线上的读数可靠吗？

示例使用虚构数据，适合学习时间序列处理。曲线连接线只起到辅助阅读的作用。要复查每个整点的原始值，请打开[首页](/)，在潮位图上滑动，或用方向键逐小时查看。

### 如何换成自己的数据？

`getExtremes` 接收包含 `time` 和 `height` 的记录数组。换一组测量值，按同样的方式找出最高点。

~~~js
import { getExtremes } from "./tidekit.mjs";

const readings = [
  { time: "09:00", height: 0.73 },
  { time: "10:00", height: 0.52 },
  { time: "11:00", height: 0.68 }
];
console.log(getExtremes(readings).low);
// { time: "10:00", height: 0.52 }
~~~

## 离线阅读

保留解压后的目录结构，双击 `index.html`。图片、主题样式、示例模块和图表都随页面提供。右上角可以切换浅色和深色主题。
