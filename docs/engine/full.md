---
title: 完整渲染
description: 用 createFullMarkdown 在自己的应用中复用 DocuPress 的代码高亮、公式、图表、接口文档和目录，或在流式预览结束后一次渲染全文。
---

DocuPress 2.2.0 构建文章时直接使用 `markdown-it-docu-press` 2.2.0 的 `/full` 入口。你也可以在应用中渲染同一篇文章，无需逐个安装、注册写作插件。只需要同步生成基础 HTML 或处理 Token 时，用[轻量入口](/engine/basic)即可。

## 在浏览器显示正文 {#browser}

使用 Node.js 22.12.0 或更高版本，在应用目录安装引擎。默认安装会带上完整渲染所需的依赖，请保留 npm 的可选依赖。已有 DocuPress 站点可以直接使用 [Markdown 扩展](/markdown)，跳过安装和接入步骤。

```bash
npm install markdown-it-docu-press@^2.2.0
```

在 [Vite 原生 TypeScript 项目](/engine/quick-start)中保留 `<div id="app"></div>`，用下面的代码替换 `src/main.ts`。

```ts
import { createFullMarkdown } from "markdown-it-docu-press/full";
import "markdown-it-docu-press/full.css";

const md = await createFullMarkdown();
const source = [
  "## 勾股定理",
  "直角三角形的三边满足 $a^2 + b^2 = c^2$。",
  "- [x] 验证 3、4、5 这组边长",
  "~~~ts\nconst c = Math.hypot(3, 4);\n~~~",
].join("\n\n");

const app = document.querySelector("#app")!;
app.classList.add("dp-markdown");
app.innerHTML = await md.render(source);
```

页面会显示排版后的公式、已勾选的任务和带语法高亮的代码。`full.css` 已包含基础主题和 KaTeX 样式。多篇文章可以复用同一实例。渲染整篇正文用 `await md.render(source)`，短标题等行内内容用同步的 `md.renderInline("阅读 **示例**")`。

## 同时生成正文和目录 {#page}

在 Node.js 中将以下代码保存为 `article.mjs`，执行 `node article.mjs`。CSS 由展示页面加载。

```js
import { createFullMarkdown } from "markdown-it-docu-press/full";

const md = await createFullMarkdown();
const source = "## 安装 {#install}\n\n下载依赖。\n\n## 使用\n\n运行示例。";
const { content, outline } = await md.renderPage(source);
console.log(content);
console.log(outline);
```

`content` 是带标题锚点的正文 HTML，`outline` 是单独的目录 HTML。需要在正文里插入目录时，直接在源文档中单独写一行 `[TOC]`。需要正文和侧栏目录时只调用一次 `renderPage()` 即可。

DocuPress 先[分离 YAML 和正文](/engine/plugins#分离-yaml-和正文)，渲染时按部署方式转换站内链接，再把 `content` 和 `outline` 分别交给主题的 `page.content` 和 `page.outlineHtml`。页面布局、导航和资源复制由[站点构建器](/guide/api)负责。

需要把文章保存成文件时，用 `createExporter({ engine: md })` 复用这个实例。参见[导出 HTML、PDF、Word 和 PNG](/engine/export)。

## 在高亮前修改 Token {#tokens}

例如，应用将下载页面从 `/download` 移到了 `/releases`。可以给 `renderPage()` 传入 `transformTokens`，在 Markdown 解析后、高亮前改写链接。这个示例只改链接目标，正文和代码中的同名路径会保留。

```ts
import { createFullMarkdown } from "markdown-it-docu-press/full";

const md = await createFullMarkdown();
const { content } = await md.renderPage("[下载](/download) 路径为 /download", {
  transformTokens(tokens) {
    for (const block of tokens) {
      for (const token of block.children ?? []) {
        if (token.type === "link_open" && token.attrGet("href") === "/download") {
          token.attrSet("href", "/releases");
        }
      }
    }
  },
});
console.log(content);
```

对所有文章都生效的配置可以在创建实例时传入。例如 `await createFullMarkdown({ markdown: { breaks: false } })` 保留段落中的普通换行。还可以用 `classes` 添加类名，用 `components`、`fences` 和 `setup` [扩展组件和渲染规则](/engine/components)。完整引擎为每篇文章单独配置解析器，`setup` 会在每次完整渲染时执行。

## 先流式预览，再渲染全文 {#stream}

下面用两段文本模拟一条回复。在 Vite 项目中用它替换 `src/main.ts`。第一次刷新时可以看到公式源码，流结束时公式会排版，文末的脚注也会关联到前面的引用。

```ts
import { createFullMarkdown } from "markdown-it-docu-press/full";
import { createDomSink } from "markdown-it-docu-press/dom";
import "markdown-it-docu-press/full.css";

const md = await createFullMarkdown();
const app = document.querySelector("#app")!;
app.classList.add("dp-markdown");
const stream = md.createStream({
  onUpdate: createDomSink(app),
});

try {
  stream.push("## 面积\n\n圆的面积是 $S = \\pi r^2$。[^r]\n\n");
  stream.flush();
  await new Promise(resolve => setTimeout(resolve, 800));
  stream.push("[^r]: $r$ 表示半径。");
  const html = await stream.end();
  console.log(html);
} finally {
  stream.dispose();
}
```

- 每条回复单独创建一个流。`push(delta)` 同步接收新增文本，预览复用[轻量引擎的增量渲染](/engine/stream)。需要立即显示待处理文本时，调用同步的 `flush()`。
- 预览阶段只处理基础语法和内置容器，保留配置的 `classes`、`breaks` 和 `xhtmlOut`。原始 HTML、自定义组件、围栏回调和 `setup` 在预览时都不执行。
- `await stream.end()` 对整篇 Markdown 执行一次完整渲染。目录、脚注、公式和高亮都可能改变前文，请使用最新的 `html` 更新视图，避免把每次结果拼接起来。
- `dispose()` 同步释放流。正常结束时先等 `end()` 完成。中途取消时可直接调用 `dispose()`，网络请求由应用另行取消。

## 可直接使用的写法 {#syntax}

| 内容 | 示例 |
| --- | --- |
| 锚点、目录、脚注、任务列表、提示框、折叠面板、图片尺寸和行内标记 | [Markdown 扩展](/markdown) |
| Shiki 代码高亮、指定行、差异和聚焦 | [代码高亮](/writing/code) |
| KaTeX 数学公式、ECharts 图表和 PlantUML 时序图 | [图表、公式与 UML](/writing/diagrams) |
| 请求参数、响应表格和高亮示例 | [接口文档](/writing/apidoc) |

完整引擎遇到相应内容时才加载 Shiki、ECharts 和接口示例使用的 Highlight.js。需要自行处理代码围栏时，可以用 `shiki: false` 关闭默认高亮，详见[完整渲染 API](/engine/api#full)。

## 原始 HTML 与外部内容 {#html}

独立调用时默认关闭原始 HTML。DocuPress 构建可信文档时显式启用 `markdown: { html: true }`。处理不可信的用户输入或模型回复时，建议优先使用[轻量入口](/engine/basic)并保持原始 HTML 关闭。如果要用完整渲染，请检查链接和图片 URL，在写入页面前净化预览和最终结果的 HTML。

PlantUML 生成的图片地址包含编码后的图表源码。加载图片时会向图表服务发送这些内容。敏感图表请改用本地图片，详见 [PlantUML 图片说明](/writing/diagrams#uml)。

## 代码组与复制 {#code-blocks}

完整模式默认支持[文件名和代码分组](/writing/code#groups)，DocuPress 自动启用交互。独立前端项目在插入 HTML 之后调用一次 `mountCodeBlocks`。组件卸载或替换正文前调用返回的清理函数。静态 HTML 未运行脚本时仍显示全部示例。

```ts [src/example.ts] icon=ts
import { createFullMarkdown } from "markdown-it-docu-press/full";
import { mountCodeBlocks } from "markdown-it-docu-press/dom";
import "markdown-it-docu-press/full.css";

const md = await createFullMarkdown();
const article = document.querySelector<HTMLElement>("article")!;
article.classList.add("dp-markdown");
article.innerHTML = await md.render("~~~ts [main.ts] icon=ts\nconst n = 1;\n~~~");
const dispose = mountCodeBlocks(article);
// 组件卸载时调用 dispose()
```

`shiki: false` 只关闭语法高亮，仍保留代码组和标题。设置 `codeBlocks: false` 可使用无装饰的围栏输出。自定义围栏渲染器优先。流式输出期间使用轻量预览，调用 `end()` 完成最终渲染后再挂载代码控件。
