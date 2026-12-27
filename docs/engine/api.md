---
title: 渲染引擎 API
description: 按入口查找方法、参数、TypeScript 类型、流式事件与补丁结构。
---

主入口导出轻量引擎 `createMarkdown()`，`/full` 导出 DocuPress 站点使用的完整引擎 `createFullMarkdown()`。参数名后的 `?` 表示可选。初次接入可以先跑通[快速开始](/engine/quick-start)。

## 完整渲染 {#full}

从 `markdown-it-docu-press/full` 导入 `createFullMarkdown`。完整示例见[正文与目录](/engine/full#page)和[流式预览](/engine/full#stream)。

| 方法 | 返回值 | 用途 |
| --- | --- | --- |
| `createFullMarkdown(options?)` | `Promise<FullMarkdownEngine>` | 创建完整引擎，可跨文档复用 |
| `md.render(source)` | `Promise<string>` | 生成正文 HTML |
| `md.renderPage(source, options?)` | `Promise<RenderedPage>` | 同时生成正文 `content` 和目录 `outline`，两者都是 HTML 字符串 |
| `md.renderInline(source)` | `string` | 同步处理行内语法 |
| `md.createStream(options?)` | `FullMarkdownStream` | 轻量预览，结束时异步渲染一次全文 |

- `FullMarkdownOptions` 支持 `markdown`、`classes`、`components`、`defaultComponents`、`fences` 和 `setup`。原始 HTML 默认关闭。设为 `shiki: false` 可关闭默认代码围栏高亮，自定义围栏优先。`codeBlocks: false` 可独立关闭代码标题、语言标签和代码组。`language: "en"` 将内置提示和接口文档标签切换为英文，默认语言为中文。
- `RenderPageOptions.transformTokens(tokens)` 在解析后、高亮前同步执行，可以[修改文章中的链接](/engine/full#tokens)。
- `FullStreamOptions` 接受 `debounceMs`、`maxWaitMs`、`onUpdate` 和 `onError`。`push(delta)`、`flush()` 和 `dispose()` 都是同步调用，`end(delta?)` 返回 `Promise<string>`。用 `await` 等待最终 HTML 并捕获渲染异常。
- `onUpdate` 接收下方的 `StreamUpdate`。完整渲染可能替换整段预览。若在完整渲染完成前调用 `dispose()`，本次 `end()` 会返回空字符串，视图不会收到最终更新。

## 文档导出 {#export}

从 `markdown-it-docu-press/export` 导入 `createExporter`。`parse(source)` 同步返回文档对象，第一次请求输出时才渲染。对同一对象调用多个导出方法，可以复用正文和图片解析结果。

| 方法 | 返回值 | 用途 |
| --- | --- | --- |
| `createExporter(options?)` | `Exporter` | 配置导出器，默认使用完整引擎 |
| `exporter.parse(source)` | `ExportDocument` | 接收完整 Markdown 字符串 |
| `doc.toHTML()` | `Promise<string>` | 生成包含样式的独立 HTML 页面 |
| `doc.toPDF()` | `Promise<Uint8Array>` | 按纸张大小和页边距分页 |
| `doc.toDOCX()` | `Promise<Uint8Array>` | 生成可编辑的 Word 文件 |
| `doc.toPNG()` | `Promise<Uint8Array>` | 按指定宽度和倍率生成长图 |

用 `engine` 复用已有实例，或用 `full` 配置新的完整引擎，两者只能选一个。Node.js 生成 PDF、PNG 时默认使用 Chromium，浏览器中需要通过 `adapter` 提供对应的打印或截图方法。详见[文档导出示例](/engine/export)。

## 核心方法速查

主入口的 `createMarkdown(options?: MarkdownOptions): MarkdownEngine` 同步创建轻量引擎。

| 方法 | 返回值 | 适合场景 |
| --- | --- | --- |
| `md.render(source, env?)` | `string` | 一次生成完整正文 |
| `md.renderInline(source, env?)` | `string` | 只解析行内语法 |
| `md.parse(source, env?)` | `Token[]` | 检查或修改文档结构 |
| `md.renderTokens(tokens, env?)` | `string` | 将已有 Token 渲染为 HTML |
| `md.createStream(options?)` | `MarkdownStream` | 逐段接收文本，获取完整 HTML 或增量补丁 |

`source` 是 Markdown 字符串，`env` 是当前文档的解析环境。配置项和 Token 处理见[基础渲染](/engine/basic#config)。

## TypeScript 类型

| 导入位置 | 常用类型 |
| --- | --- |
| `markdown-it-docu-press` | `MarkdownEngine`、`MarkdownOptions`、`ElementName`、`Env`、`Token` |
| 同一主入口，流式更新 | `MarkdownStream`、`StreamOptions`、`StreamUpdate`、`HtmlPatch`、`BlockPatch` |
| 同一主入口，组件和围栏 | `Component`、`ComponentContext`、`FenceRenderer`、`FenceContext` |
| `markdown-it-docu-press/full` | `FullMarkdownEngine`、`FullMarkdownOptions`、`RenderPageOptions`、`RenderedPage`、`FullMarkdownStream`、`FullStreamOptions` |
| `markdown-it-docu-press/export` | `Exporter`、`ExportOptions`、`ExportDocument`、`PageLayout`、`ImageResource`、`BrowserAdapter`、`BrowserRenderOptions` |
| `markdown-it-docu-press/typewriter` | `Typewriter`、`TypewriterOptions` |
| `markdown-it-docu-press/history` | `HistoryRenderer`、`HistoryMessage`、`RenderedMessage` |

```ts
import { createMarkdown, type MarkdownOptions, type StreamOptions } from "markdown-it-docu-press";

const options = { markdown: { breaks: true } } satisfies MarkdownOptions;
const settings: StreamOptions = {
  onUpdate({ html, done }) {
    if (done) console.log(html);
  },
};
const md = createMarkdown(options);
const stream = md.createStream(settings);
stream.end("**DocuPress**");
```

## 流式与浏览器入口

| 创建方式 | 返回值和常用操作 |
| --- | --- |
| 轻量引擎的 `md.createStream(options?)` | `push(delta)` 接收新内容，`flush()` 立即刷新，`end(delta?)` 同步返回最终 HTML |
| `mountCodeBlocks(root, options?)` | 从 `/dom` 导入。给渲染后的 `Document` 或 `HTMLElement` 添加复制按钮和标签切换，替换内容前调用返回的清理函数。见[代码组与复制](/engine/full#code-blocks) |
| `createDomSink(target)` | 从 `/dom` 导入。传入 `Element`，返回可直接交给 `onUpdate` 的函数 |
| `createTypewriter(md, target, options?)` | 从 `/typewriter` 导入。`push(delta)` 后用 `await end(delta?)` 等待动画完成，`finish()` 立即显示已收到的内容 |
| `createHistoryRenderer(md)` | 从 `/history` 导入。`render(messages, start, end)` 返回只读数组，`clear()` 清空缓存 |

普通流和逐字淡入实例均用 `dispose()` 取消。`TypewriterOptions` 支持 `incremental`、`deferHighlight`、`deferPlugins`、`onUpdate` 和 `onError`。`debounceMs` 和 `maxWaitMs` 只用于[普通流的刷新频率](/engine/stream#调节刷新频率)。

## StreamUpdate 字段

| 字段 | 含义 |
| --- | --- |
| `html: string` | 当前完整的 HTML |
| `patch: HtmlPatch` | 相对上一次输出的替换操作 |
| `blockPatch?: BlockPatch` | 适合对 DOM 做局部更新的操作 |
| `stableLength: number` | 当前可复用的 HTML 前缀长度 |
| `parsedLength: number` | 本次解析的 Markdown 长度，包括重算的部分 |
| `done: boolean` | 是否为本次流的最后一次通知 |

## 在自己的界面应用补丁 {#patch}

`update.html` 已经是完整字符串。只在需要精确控制替换范围时读取 `patch`。下面用普通字符串重建结果，方便调试自己的接入代码。

```ts
import { createMarkdown, type StreamUpdate } from "markdown-it-docu-press";

let previous = "";
function onUpdate({ html, patch, done }: StreamUpdate) {
  const { start, deleteCount, html: insert } = patch;
  previous = previous.slice(0, start) + insert
    + previous.slice(start + deleteCount);
  console.assert(previous === html);
  if (done) console.log(previous);
}

const stream = createMarkdown().createStream({ onUpdate });
stream.push("第一段\n\n");
stream.flush();
stream.end("第二段");
```

`patch.start` 和 `patch.deleteCount` 针对**上次的 HTML 字符串**。长度与偏移采用 JavaScript 字符串的 UTF-16 码元，直接配合 `slice` 使用。不要把它们当成 Markdown 源码位置、UTF-8 字节数或 DOM 节点编号。

`stableLength` 表示本次更新后可复用的 HTML 前缀长度。`parsedLength` 表示本次实际解析的源码长度，包括必要的重复解析。没有新内容的完成事件中，`parsedLength` 可以为 0。

较长的块还可能产生 `blockPatch`。`createDomSink` 会自动应用它。每次只应用一种补丁，单独使用上面的字符串补丁也能得到完整结果。

| `kind` | 更新方式 |
| --- | --- |
| `table`、`list` | 保留前 `retain` 个数据行或列表项，用 `rows` 替换余下内容 |
| `code`、`paragraph` | 将 `text` 当作纯文本追加，使用文本节点写入 |
| `container` | 沿最后一个子元素进入第 `depth` 层容器，最外层为 1。保留标题和前 `retain` 个子块，用 `html` 更新余下子块 |

## 异常与取消

- 防抖延时必须是有限的非负数，历史范围必须是有效整数区间，越界会抛出 `RangeError`。
- 同步调用的异常使用 `try/catch` 处理。定时渲染异常可以通过 `onError` 记录。取消网络请求请同时使用 `AbortController`。
- 流已结束后，新一条回复需要创建新的流。参见[提交与结束](/engine/stream#提交与结束)和[逐字淡入](/engine/typewriter)。

YAML、编辑器、接口文档和图表的独立导入路径见[插件扩展](/engine/plugins)。
