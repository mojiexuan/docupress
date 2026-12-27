---
title: markdown-it-docu-press
description: 用一个 TypeScript 引擎渲染文章、显示 AI 流式回复、加载聊天记录。选择适合你的接入方式。
---

用 Markdown 写文章、做编辑器预览或显示 AI 回复，都可以复用同一个渲染引擎。核心支持浏览器和 Node.js，页面布局和组件由你的应用控制。

<div class="engine-actions">
  <a href="/engine/quick-start">快速开始 <span aria-hidden="true">→</span></a>
  <a href="/engine/playground#demo">体验逐字淡入</a>
</div>

<nav class="engine-paths" aria-label="选择渲染方式">
  <a href="/engine/basic"><strong>已有完整正文</strong><span>把文章或消息一次转成 HTML。</span><code>md.render()</code></a>
  <a href="/engine/stream"><strong>边接收边显示</strong><span>合并分片，保留已渲染的节点。</span><code>md.createStream()</code></a>
  <a href="/engine/typewriter"><strong>让文字逐字出现</strong><span>平滑播放分批到达的 AI 回复。</span><code>createTypewriter()</code></a>
</nav>

## 安装与使用 {#使用方式}

在应用目录安装引擎。DocuPress 2.0 建站时直接使用完整引擎，写文章可以跳过安装，直接看[建站快速开始](/started)和 [Markdown 扩展](/markdown)。

```bash
npm install markdown-it-docu-press@^2.1.0
```

| 选择入口 | 适用场景 | 获取正文 |
| --- | --- | --- |
| [完整渲染](/engine/full) · `/full` | 复用站点的 Shiki 代码高亮、KaTeX 公式、ECharts、PlantUML、接口文档、目录和脚注等扩展 | `await md.render(source)` |
| [轻量渲染](/engine/basic) · 主入口 | 同步生成 HTML、处理 Token、逐字淡入。内置表格、删除线和五种提示与折叠容器 | `md.render(source)` |

例如，用完整引擎同时生成正文和目录，无需再安装写作插件。

```js
import { createFullMarkdown } from "markdown-it-docu-press/full";

const md = await createFullMarkdown();
const { content, outline } = await md.renderPage("## 面积\n\n$S = \\pi r^2$");
console.log(content, outline);
```

在前端展示完整渲染结果时，导入 `markdown-it-docu-press/full.css` 并给容器加上 `dp-markdown` 类。流式接收文章时可以[先显示轻量预览，结束后渲染全文](/engine/full#stream)。

## 渲染第一段文字

下面使用轻量入口。在 Vite 原生 TypeScript 项目中保留 `<div id="app"></div>`，用下面的代码替换 `src/main.ts`。标题和正文会逐字出现，两个分片中的星号会合成一段粗体。

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { createTypewriter } from "markdown-it-docu-press/typewriter";
import "markdown-it-docu-press/theme.css";

const md = createMarkdown();
const target = document.querySelector("#app")!;
target.classList.add("dp-markdown");

const writer = createTypewriter(md, target);
writer.push("## DocuPress\n\n用 **Markdown");
writer.push("** 写好第一份项目文档。");
await writer.end();
```

只展示已有文章时，直接用 `target.innerHTML = md.render(source)`。需要切换框架时，选一份完整示例替换入口文件即可。

## 按项目选择示例

| 我要做什么 | 直接看这里 |
| --- | --- |
| 在现有页面或组件中显示回复 | [原生 TypeScript](/engine/native) · [Vue 3](/engine/vue) · [React](/engine/react) |
| 从接口接收流式回复 | [Fetch 正文流](/engine/fetch) · [SSE 事件流](/engine/sse) |
| 让用户连续追问、停止生成或翻阅旧消息 | [多轮对话](/engine/chat) · [历史消息](/engine/history) |
| 配置主题、折叠卡片或代码预览 | [样式与主题](/engine/styles) · [自定义组件](/engine/components) |
| 渲染带目录、公式和图表的文章 | [完整渲染](/engine/full) |
| 读取 YAML、制作编辑器预览、自定义图表 | [插件扩展](/engine/plugins) |
| 查询类型、性能或升级方法 | [API 参考](/engine/api) · [性能与优化](/engine/performance) · [1.x 迁移](/engine/migration) |

## 配置一个实例 {#config}

`createMarkdown()` 返回一个独立实例。相同规则可以跨消息复用。需要换行、自动链接或不同 CSS 类时，参考[实例配置](/engine/basic#config)。每条正在生成的回复使用独立的流。

## 先解析，再渲染

要在输出前修改标题、提取链接或用原生组件绘制界面，使用 [Token 示例](/engine/basic#tokens)中的 `parse()` 和 `renderTokens()`。

## 渲染模板 {#渲染模板}

独立核心输出正文，宿主应用负责页面布局。原来使用 `render` 加载 Nunjucks 文件或用 `renderTemplate` 渲染模板字符串的项目，可以按 [1.x 迁移说明](/engine/migration)拆分这两步，或用 [DocuPress 主题](/guide/theme)生成整页。

## 核心方法速查

下表适用于轻量入口 `createMarkdown()`。完整引擎的异步方法见 [`/full` API](/engine/api#full)。

| 方法 | 返回值 | 适合场景 |
| --- | --- | --- |
| `md.render(source, env?)` | `string` | 一次生成完整正文 |
| `md.renderInline(source, env?)` | `string` | 只解析行内语法 |
| `md.parse(source, env?)` | `Token[]` | 检查或修改文档结构 |
| `md.renderTokens(tokens, env?)` | `string` | 将已有 Token 渲染为 HTML |
| `md.createStream(options?)` | `MarkdownStream` | 逐段接收文本，获取完整 HTML 或增量补丁 |

常用入口、回调参数和返回类型可在 [API 参考](/engine/api)中查询。

<script defer src="/engine-guide.js"></script>
