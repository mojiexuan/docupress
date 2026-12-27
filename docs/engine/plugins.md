---
title: 插件扩展
description: 按需导入 YAML、编辑器、接口文档和图表插件，处理未闭合的 Markdown。
---

要复用 DocuPress 的写作扩展，直接使用[完整渲染](/engine/full)，无需逐个安装插件。本页示范如何给轻量引擎添加特定规则、自定义图表输出，以及如何单独处理 YAML 和编辑器预览。

| 入口 | 导出与用途 | 额外准备 |
| --- | --- | --- |
| `markdown-it-docu-press` | `createMarkdown`，创建轻量实例 | 见[安装与使用](/markdown-it-docu-press#使用方式) |
| `markdown-it-docu-press/full` | `createFullMarkdown`，生成带高亮、公式和图表的正文与目录 | 见[完整渲染](/engine/full) |
| `markdown-it-docu-press/export` | `createExporter`，生成 HTML、PDF、Word 和 PNG 文件 | 各格式的环境要求见[文档导出](/engine/export) |
| `markdown-it-docu-press/full.css` | 完整渲染的正文样式 | 添加 `dp-markdown` 容器类 |
| `markdown-it-docu-press/frontmatter` | `parseYaml`，分离 YAML 和正文 | 默认安装包含 `yaml` |
| `markdown-it-docu-press/editor` | `renderDocument`、`renderWriting`，生成[编辑器预览与原文标记](#editor) | 默认安装包含 `yaml` |
| `markdown-it-docu-press/apidoc` | `apiDocPlugin`，解析接口文档指令 | 用 `parser.use` 注册 |
| `markdown-it-docu-press/chart` | `chartPlugin`，解析 JSON5 图表配置 | 提供同步的 `render` 回调 |
| `markdown-it-docu-press/dom` | `createDomSink`，将流式更新应用到元素 | 见[流式增量渲染](/engine/stream) |
| `markdown-it-docu-press/typewriter` | `createTypewriter`，缓冲分片并逐字淡入 | 见[让回复逐字淡入](/engine/typewriter) |
| `markdown-it-docu-press/history` | `createHistoryRenderer`，按范围渲染会话 | 见[加载历史消息](/engine/history) |
| `markdown-it-docu-press/theme.css` | 以 `.dp-markdown` 为作用域的样式 | 见[样式与主题](/engine/styles) |

## 为轻量引擎添加任务列表和公式 {#task-math}

在 Vite 的 TypeScript 项目中，先安装任务列表和数学公式插件。`katex` 提供公式所需的样式和字体。

```sh
npm install markdown-it-docu-press@^2.2.1 @mdit/plugin-tasklist @mdit/plugin-katex katex
```

保留页面里的 `<div id="app"></div>`，将下面的代码放入 `src/main.ts`。

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { tasklist } from "@mdit/plugin-tasklist";
import { katex } from "@mdit/plugin-katex";
import "katex/dist/katex.min.css";

const md = createMarkdown({
  setup(parser) {
    parser.use(tasklist).use(katex);
  },
});

const source = "- [x] 完成推导\n\n$E = mc^2$";
document.getElementById("app")!.innerHTML = md.render(source);
```

页面会显示勾选框和排版后的公式。去掉 `setup` 后，`[x]` 和 `$E = mc^2$` 会保留为文字。注册插件后，流式更新默认仍有防抖，但每次会解析全文。允许在回复结束时再显示公式和勾选框时，可用 `md.createStream({ deferPlugins: true })` 先增量显示正文。

迁移更多语法时，参考[旧版扩展对照表](/engine/migration#extensions)。完整引擎已启用上述插件，使用 `createFullMarkdown()` 时请跳过手动注册。

## 分离 YAML 和正文

文档顶部由分隔线包围的 YAML 称为 Front Matter。默认安装已包含 `yaml`。如果之前跳过了可选依赖，只需要补装 YAML 解析器时，可以运行下面的命令。

```bash
npm install yaml@^2.9.1
```

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { parseYaml, type FrontMatter } from "markdown-it-docu-press/frontmatter";

const source = "---\ntitle: 快速开始\n---\n先安装 **依赖**。";
const { data, content }: FrontMatter = parseYaml(source);
const title = typeof data.title === "string" ? data.title : "未命名";
const html = createMarkdown().render(content);

console.log(title); // 快速开始
console.log(html);  // <p>先安装 <strong>依赖</strong>。</p>
```

`data` 的类型是 `Record<string, unknown>`。在访问字段前检查类型，`content` 则可以直接传给引擎。解析函数不会把标题或其他字段自动插入正文。

- 开始标记 `---` 要位于文档首行，结尾可以是单独一行的 `---` 或 `...`。支持 UTF-8 BOM 以及 LF、CRLF、CR 换行。
- 没有完整分隔符时，`data` 为空对象，`content` 保留原文。流式接收带有文档头的内容时，先收齐文档头再把正文交给渲染流。
- YAML 语法错误会抛出解析异常。顶层应为键值映射，数组、字符串和数字等会触发 `TypeError`。空文档或 `null` 按空对象处理。

## 编辑器预览与原文标记 {#editor}

`/editor` 可以在浏览器、Web Worker 或 Node.js 中处理完整文档。它会检查文档头，即使正文没有 YAML，也需要[上一节的解析器](#分离-yaml-和正文)。

```ts
import {
  extractExcerpt, imageSources, renderDocument, renderWriting,
} from "markdown-it-docu-press/editor";

const source = "# DocuPress\n\n使用 **便携模式**。\n\n![站点图标](logo.png)";
const preview = renderDocument(source);
console.log(preview.headings[0]?.line); // 1

const layout = renderWriting(source);
const mark = layout.marks.find(item => item.kind === "bold");
if (mark) console.log(source.slice(mark.from, mark.to)); // **便携模式**
console.log(extractExcerpt(source, "DocuPress")); // 使用 便携模式。
console.log(imageSources(source)); // ["logo.png"]
```

做独立预览时，`renderDocument` 返回完整正文 HTML 和标题大纲。为编辑区添加标记时，`renderWriting` 一次返回大纲、语法标记、可预览的内容块和表格布局。行号从 1 开始，`from` 和 `to` 是原文的 UTF-16 偏移，可直接传给 `slice`。

相对图片路径保存在 `data-local-image` 中。宿主应用负责校验路径，并从获准访问的目录读取图片。`imageSources` 会解析引用式图片，忽略代码示例中的图片语法。

## 生成接口文档

`apiDocPlugin` 将 `@apiStart` 和 `@apiEnd` 之间的字段整理成请求参数表、响应表和示例代码。以下代码直接生成接口文档 HTML。

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { apiDocPlugin } from "markdown-it-docu-press/apidoc";

const md = createMarkdown({
  setup(parser) {
    parser.use(apiDocPlugin, {
      className: "apidoc user-api",
      onError(error) {
        console.error("接口示例渲染失败", error);
      },
    });
  },
});

const source = [
  "@apiStart",
  "@apiName 查询用户",
  "@apiMethod GET",
  "@apiPath /users/{id}",
  "@apiParam {number} [id=1] <required> 用户编号",
  "@apiSuccess {string} [name] 用户名",
  "@apiSuccessExample {json}",
  '{"name":"林青"}',
  "@apiEnd",
].join("\n");

console.log(md.render(source));
```

默认外层类名为 `apidoc`，还会根据方法追加 `apidoc-get` 等类名。`className` 替换原来的基础类名。要继续使用附带的样式，可以像上例一样保留 `apidoc`。

| `ApiDocPluginOptions` 选项 | 用途 |
| --- | --- |
| `highlight(code, language)` | 返回放入 `<code>` 的高亮 HTML。返回空字符串时使用转义后的代码 |
| `render(data, context)` | 替换整块接口文档的输出，接收类型化的 `ApiDoc` |
| `className`、`onError` | 调整外层类名，或处理渲染异常 |

例如，应用的目录页只需要显示请求方法和路径，可以用下面的配置替换默认表格。

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { apiDocPlugin, type ApiDocPluginOptions } from "markdown-it-docu-press/apidoc";

const compact: ApiDocPluginOptions = {
  render(data, { escapeHtml }) {
    const path = escapeHtml(data.path ?? "/");
    return `<code>${data.method} ${path}</code>`;
  },
};

const md = createMarkdown({
  setup: parser => parser.use(apiDocPlugin, compact),
});

console.log(md.render("@apiStart\n@apiMethod get\n@apiPath /users\n@apiEnd"));
```

`data.method` 会被规范化为大写，缺失或无法识别时为 `ALL`。`header`、`param`、`body`、`success` 和 `error` 是 `ApiField[]`。成功和失败示例分别位于 `successExample`、`errorExample`，包含 `language` 和 `code`。完整字段及写法见[接口文档](/writing/apidoc)。

## 渲染图表

`chartPlugin` 负责读取 `@chartStart` 与 `@chartEnd` 之间的 JSON5 对象。应用可以自行决定生成 SVG、表格还是其他 HTML。插件不会加载 ECharts。

下面只用原生 HTML 的 `<meter>` 元素展示一个百分比。通过类型检查和范围限制后再写入属性，可以避免把任意配置值直接拼入 HTML。

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { chartPlugin, type ChartPluginOptions } from "markdown-it-docu-press/chart";

const meter: ChartPluginOptions = {
  render(options, { escapeHtml }) {
    const { title, value } = options;
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new TypeError("value 应为有限数字");
    }
    const percent = Math.max(0, Math.min(100, value));
    const label = escapeHtml(typeof title === "string" ? title : "进度");
    return `<label>${label} <meter max="100" value="${percent}">${percent}%</meter></label>`;
  },
  onError(error) {
    console.error("图表配置无效", error);
  },
};

const md = createMarkdown({
  setup: parser => parser.use(chartPlugin, meter),
});

console.log(md.render("@chartStart\n{ title: '完成度', value: 72, }\n@chartEnd"));
```

`render` 是必填项，返回图表内部的 HTML 或 SVG。插件在外层生成 `<div class="chart">`，支持通过 `className` 改名。配置的类型是 `Record<string, unknown>`，顶层不能是数组、`null` 或其他基本值。配置中出现 `__proto__`、`constructor` 或 `prototype` 键也会被拒绝。

DocuPress 站点和独立的[完整引擎](/engine/full)都使用 ECharts 生成桌面和移动两种尺寸的 SVG。直接编写[图表与图示](/writing/diagrams)中的示例即可。

## 未闭合与错误处理

两个指令插件都要求起止标记各占一行。输入只有开始标记时，引擎暂时用 `<pre><code>` 显示已转义的原文，不调用 `render` 或 `onError`。这对逐段到达的模型回复很有用。

闭合后，如果图表解析失败或自定义渲染器抛出异常，插件会调用可选的 `onError(error, context)`，然后回退到转义后的源码。`DirectiveContext` 提供指令内部的 `source`、当前 `env`、`className` 和 `escapeHtml`。自定义渲染和高亮回调要同步返回可信 HTML。

## 从 1.x 迁移 {#migrate}

如果项目用过 `getInstance`、`parseMd` 或 `renderTemplate`，参考[新旧写法对照和完整迁移示例](/engine/migration)。

## 检查前端体积

浏览器可单独引入需要的功能。各个入口的压缩体积见[前端体积对照表](/engine/performance#检查前端体积)。
