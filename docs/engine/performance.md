---
title: 性能与优化
description: 了解增量解析的适用范围，延迟高亮和全局插件，并用自己的消息测量耗时、解析量与打包体积。
---

优先观察一次更新花了多少时间、解析了多少文本和页面保留了多少节点。先用默认设置跑真实消息，再针对最慢的部分调整。

本页的选项和基准数据针对轻量入口。[完整引擎](/engine/full#stream)在流式预览阶段复用轻量入口，`await stream.end()` 时才执行一次完整渲染。测量完整引擎时，请把最后的异步渲染计入耗时。

| 症状 | 先试什么 |
| --- | --- |
| 小分片太多，频繁修改页面 | 保留[默认防抖](/engine/stream#调节刷新频率)，使用 `createDomSink` |
| 长代码围栏一直在高亮 | 使用 `deferHighlight: true` |
| 脚注、目录等插件反复扫描全文 | 在不依赖中间结果时使用 `deferPlugins: true` |
| 打开长会话卡顿 | [按窗口加载历史消息](/engine/history)，只对最新回复使用流 |
| 想快速读完已返回的长文 | 使用 `writer.finish()`，或直接用[普通流](/engine/stream) |

## 哪些内容需要重新解析

- 标题、段落和已闭合的代码围栏等可以形成稳定边界。对于连续的原生表格，引擎尝试只解析表头、未完成行和新行。对于每行一项的紧凑列表，可以保留前面已完成的项。
- 单行长段落可以直接追加普通文字，行尾空格等到后续正文到达时再显示。遇到可能改变前文的链接、强调等标记，或启用了自动链接和排版替换时，引擎会重新解析段落。DOM 更新器会分段写入很长的文本，减少每次排版的开销。
- 多层内置容器可以复用已经完成的子块。嵌套列表、跨层结构变化、自定义组件等仍可能触发整块重算。
- 普通无缩进代码围栏可以直接追加转义文本。使用 `markdown.highlight` 时，传入 `md.createStream({ deferHighlight: true })`，可在流式输入时先显示纯文本，等独立围栏闭合或 `end()` 时再调用高亮器。自定义围栏和组件可根据 `closed` 推迟耗时操作。
- 后置引用定义会改变前面段落里的链接。例如先收到 `[文档][ref]`，最后才收到 `[ref]: /guide`。引擎会更新此前的链接，补丁可能从 0 开始。原生渲染在定义稳定后可以恢复增量解析。出现新定义或接近引用展开上限时会重新检查全文。
- 使用 `setup` 或启用原始 HTML 时默认全文渲染，防抖照常工作。只有确认扩展完全依赖当前块，才考虑显式设置 `incremental: true`。
- 当前接口只接受追加。修改中间段落、重试整条消息或接收到完整替换文本时，重新调用 `md.render(source)` 或创建新流。

## 让全局插件在结束时执行 {#defer-plugins}

目录、脚注和跨段编号可能改写前文。需要实时显示这些结果时保留默认设置。如果只关心最终结果，可以将全局插件集中到 `end()` 执行。以下示例让每个二级标题记录全文的二级标题总数。

```ts
import { createMarkdown } from "markdown-it-docu-press";

const engine = createMarkdown({
  setup(parser) {
    parser.core.ruler.push("heading-count", ({ tokens, env }) => {
      env.total = tokens.filter(t => t.type === "heading_open" && t.tag === "h2").length;
    });
    parser.renderer.rules.heading_open = (tokens, i, options, env = {}, renderer) => {
      if (tokens[i]!.tag === "h2") tokens[i]!.attrSet("data-total", String(env.total));
      return renderer.renderToken(tokens, i, options);
    };
  },
});

const stream = engine.createStream({ deferPlugins: true });
stream.push("## 安装\n\n");
console.log(stream.flush()); // <h2>安装</h2>
const html = stream.end("## 使用");
console.log(html); // 两个标题都带有 data-total="2"
```

流式预览使用独立的原生解析器，保留配置的样式类和启用的内置容器，关闭原始 HTML、高亮、自定义围栏和自定义组件。结束时原引擎会同步渲染一次全文，可能改变前面的布局。取消流并调用 `dispose()` 时不会执行最终渲染。若应用依赖插件过滤内容或限制 URL，请保留默认模式。

## 用自己的回复对比

把这段代码保存为 `bench.mjs`，在安装了引擎的目录执行 `node bench.mjs`。替换 `source` 就能测自己的内容。如果已经记录了真实分片，可以直接用它们替换 `chunks`。

```js
import { createMarkdown } from "markdown-it-docu-press";

const md = createMarkdown();
const source = "## DocuPress\n\n- 静态部署\n- 便携版\n\n".repeat(100);
const chunks = source.match(/[\s\S]{1,32}/gu) ?? [];
const expected = md.render(source);

function measure(incremental) {
  let parsed = 0;
  const stream = md.createStream({
    incremental,
    debounceMs: 0,
    onUpdate(update) { parsed += update.parsedLength; },
  });
  const start = performance.now();
  for (const text of chunks) stream.push(text);
  const html = stream.end();
  const ms = performance.now() - start;
  stream.dispose();
  if (html !== expected) throw new Error("输出与完整渲染不一致");
  return { incremental, parsed, ms };
}

measure(false);
measure(true);
console.table([measure(false), measure(true)]);
```

`parsed` 可以反映重复解析的工作量。单轮耗时容易受运行环境影响，比较时请多跑几轮，并在浏览器里单独观察布局和绘制。

## 在自己的环境测量性能

拿一段典型的回复，按相同的分片顺序分别传给全文模式和增量模式。将防抖时间设为 0，累加每次更新的 `parsedLength`，就能比较两种模式实际解析了多少文本。流结束后，检查两种模式的 HTML 是否都与 `md.render(source)` 一致。

下表记录了 `markdown-it-docu-press` 2.2.0 在 Windows x64、Node.js 24.22.1 下的测试结果。前两组每片最多 32 个 UTF-16 码元，其余各组每片最多 128 个。耗时取预热后五轮测试的中位数。

| 输入 | 分片数 | 全文模式解析总量 | 增量模式解析总量 | 全文 / 增量耗时 |
| --- | ---: | ---: | ---: | ---: |
| 混合标题、列表、代码和容器 | 293 | 1,378,256 | 14,971 | 124.58 / 2.37 毫秒 |
| 单行长段落 | 200 | 643,200 | 7,296 | 4.45 / 0.31 毫秒 |
| 原生表格 | 88 | 501,202 | 13,400 | 146.10 / 4.19 毫秒 |
| 紧凑列表 | 108 | 753,384 | 15,199 | 115.86 / 3.27 毫秒 |
| 未闭合代码围栏 | 102 | 672,334 | 13,134 | 8.21 / 0.38 毫秒 |
| 三层未闭合容器 | 98 | 620,896 | 17,256 | 56.94 / 2.75 毫秒 |
| 带引用定义的混排 | 102 | 672,383 | 14,977 | 68.35 / 2.61 毫秒 |
| 全局标题计数插件 | 98 | 620,864 | 26,830 | 56.64 / 3.11 毫秒 |

最后一行对比了每次执行插件和启用 `deferPlugins` 两种策略，计入了最终全文渲染。基准没有计入网络、DOM 布局和框架更新。超长段落仍需要浏览器排版，在目标设备上测量后再调整刷新频率。

## 完整模式的流式开销

[完整模式](/engine/full#stream)用轻量核心处理输入，在 `await stream.end()` 时渲染一次全文。基准包含目录、40 个标题、40 个任务、40 个公式和脚注，共 1,497 个 UTF-16 码元。按每片 16 个码元发送，关闭防抖。94 次增量预览合计耗时中位数为 1.52 毫秒，最终完整渲染为 5.49 毫秒。两段耗时分别取预热后五次运行的中位数，未计入首次加载依赖和 DOM 排版。包含大量代码或图表的回复应另外测量首次加载与最终绘制时间。

## 检查前端体积

`markdown-it-docu-press` 的核心入口包含 markdown-it，压缩后约为 116 KiB，经过 gzip 后约为 47 KiB。下表用 esbuild 分别打包 2.2.1 的各个浏览器入口，目标为 ES2020，开启代码压缩，gzip 压缩级别为 9。

| 独立打包的入口 | 压缩后字节数 | gzip 字节数 |
| --- | ---: | ---: |
| 核心，含 markdown-it | 118,891 | 48,021 |
| DOM 更新器 | 6,356 | 2,721 |
| 逐字淡入，含 DOM 更新器 | 9,313 | 4,140 |
| 历史消息窗口 | 1,016 | 514 |
| 接口文档 | 3,991 | 1,953 |
| 图表，含 JSON5 | 33,843 | 10,838 |
| 文档头，含 YAML | 98,212 | 30,738 |
| 编辑器，含核心和 YAML | 232,880 | 84,686 |
| 默认 CSS（`theme.css`） | 6,534 | 1,782 |
| 完整模式初始化 JS，开启代码分割 | 676,487 | 227,465 |
| 导出器初始化 JS，开启代码分割 | 2,717 | 1,462 |

[导出器](/engine/export)一行只统计从导入 `/export` 到创建 `createExporter()` 实例的 JS。首次导出时还会加载正文渲染和对应格式的模块。只使用轻量核心时不会加载导出模块。

完整模式一行统计的是从导入 `/full` 到 `await createFullMarkdown()` 完成所需的 JS，已包含轻量核心。CSS、字体和按内容加载的 Shiki、语法、ECharts、接口示例高亮会产生额外开销。只在 Node.js 构建站点时使用完整模式，读者浏览器无需加载这些渲染器。

这些是各入口单独打包的结果。实际项目的依赖版本、共享模块、压缩配置和所选图表库都会影响最终体积。如果只在构建时读取 YAML，可以在 Node.js 中完成这一步，浏览器只接收页面需要的数据。
