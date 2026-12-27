---
title: 编程 API
description: 用 Node.js 调用 DocuPress 构建、开发和预览站点，复用默认主题渲染单页，并为独立的 Markdown 实例编写插件。
---

需要把文档构建接入发布脚本时，从 `create-docu` 导入 `build`。已有 HTML 正文时，使用 `renderTheme` 生成完整页面。只需要将 Markdown 转为 HTML 片段时，可以直接使用 [Markdown 引擎](/markdown-it-docu-press)。

## 安装项目依赖 {#install}

通过 `npm create docu@latest` 创建的项目已经安装了 `create-docu`，可以直接使用以下 API。接入其他项目时，请使用 Node.js 22.12 或更高版本，在项目根目录运行以下命令。

```bash
npm install --save-dev create-docu@2 --include=optional
```

如果应用运行时也需要调用 `renderTheme` 等 API，请将 `create-docu` 放在 `dependencies` 中。包内已包含 TypeScript 类型声明。

## 构建一个站点

按[快速开始](/started#目录结构)准备好 `docs/`。在项目根目录新建 `build-site.mjs`，写入以下代码，然后运行 `node build-site.mjs`。

```js
import { build } from "create-docu";

try {
  await build("docs");
  console.log("文档已生成到 docs/.docupress/dist/");
} catch (error) {
  console.error("文档构建失败", error);
  process.exitCode = 1;
}
```

运行脚本时，相对目录以 Node.js 进程的当前工作目录为准。如果脚本可能从不同目录启动，可以用脚本自身的位置计算绝对路径。

```js
import { fileURLToPath } from "node:url";
import { build } from "create-docu";

const docs = fileURLToPath(new URL("./docs/", import.meta.url));
await build(docs, { mode: "portable" });
```

`build` 的返回类型是 `Promise<void>`。请等它完成后再复制或打包产物。两种模式共用同一个输出目录。要同时发布两份文档，先保存第一份输出，再执行下一次构建。

### 继续使用 CommonJS

已有的 `.cjs` 构建脚本可以保留 `require` 写法。`build("docs")`、`dev("docs")` 和 `preview("docs")` 都可以只传目录。

```js
const { build } = require("create-docu");

build("docs", { mode: "static" }).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
```

## 选择公开接口

| 调用 | 返回值 | 适用场景 |
| --- | --- | --- |
| `build(dir?, options?)` | `Promise<void>` | 生成整站 HTML 和资源 |
| `dev(dir?, options?)` | `Promise<void>` | 初次构建后监听源文件，启动本地开发服务 |
| `preview(dir?, options?)` | `void` | 启动静态服务，查看已有构建结果 |
| `defineTheme(overrides?)` | `Theme` | 复用默认组件并替换选中的组件 |
| `renderTheme(context, overrides?)` | `string` | 将一页数据同步渲染成完整 HTML |
| `escapeHtml(value)` | `string` | 转义文本或带引号的 HTML 属性值 |

`defaultTheme` 是预置的完整主题对象，可以在自定义组件内调用它的同名方法。`build`、`dev` 和 `preview` 省略目录时使用当前工作目录。建议总是显式传入文档目录，以免把项目内其他 Markdown 文件一起发布。

### BuildOptions

`build` 和 `dev` 接受相同的选项。省略 `theme` 和 `css` 即可使用默认主题。整站构建自动包含 `markdown-it-docu-press/full.css` 的正文样式，按需加载 KaTeX。下面的 `css` 只调整文章段落的行高。可以从包入口导入 `BuildOptions` 和 `BuildMode` 类型。

```ts
import { build, type BuildOptions } from "create-docu";

const options = {
  mode: "static",
  base: "/manual/",
  cleanUrls: false,
  css: ".article-content p { line-height: 1.8; }",
} satisfies BuildOptions;

await build("docs", options);
```

| 选项 | 类型 | 行为 |
| --- | --- | --- |
| `mode` | `BuildMode` | `"static"` 生成站点路径，`"portable"` 生成相对路径并尝试保存远程图片 |
| `base` | `string` | 静态部署前缀，默认 `/`。上例中 `/started` 生成 `/manual/started.html` |
| `cleanUrls` | `boolean` | 静态站点是否在页面链接中省略 `.html`，默认 `false` |
| `theme` | `Partial<Theme>` | 替换一个或多个主题组件，也可传入 `defineTheme` 的结果 |
| `css` | `string` | 默认样式之后加载的 CSS 源码。如果另有 `.docupress/theme.css`，则追加在该文件内容之后 |

`mode`、`base` 和 `cleanUrls` 优先采用传入的选项，其次读取[站点配置](/yaml)。便携模式忽略 `base` 与 `cleanUrls`。图片下载失败时保留原外链并继续生成站点，构建日志会显示受影响的页面。

`siteUrl`、`lang`、`geo` 和 `noindex` 写在 `.docupress/.config.yaml` 的 `app` 下。上例若配合 `siteUrl: https://example.org`，静态构建会将 `/started` 的规范网址设为 `https://example.org/manual/started.html`。详见 [SEO 与 GEO](/guide/seo)。

全量构建先把页面写入临时目录。若页面渲染失败，`build` 会拒绝返回的 Promise，原有站点仍可读取。若没有找到任何 Markdown 页面，检查传入的目录和[项目结构](/guide/structure)。

## 开发和预览

编写文档时，开发服务会先生成站点，随后监听修改并通知浏览器刷新。

```js
import { dev } from "create-docu";

await dev("docs", { mode: "static", base: "/manual/" });
```

直接编辑已有文章通常只重建该页。添加或删除文章、修改站点配置、主题样式或本地资源会触发全量构建。修改监听地址、端口或脚本中定义的主题组件后，请重启开发进程。

验收发布产物时，用独立脚本启动预览。`preview` 读取已有的 `.docupress/dist/`，目录不存在会抛出错误。下面的例子先完成构建，再按同一个部署前缀提供服务。

```js
import { build, preview } from "create-docu";

const options = { mode: "static", base: "/manual/" };
await build("docs", options);
preview("docs", options);
```

`preview` 的第二个参数只接受 `mode` 和 `base`，用于匹配产物的访问前缀。已经写入页面的链接不会在预览时重新生成。两种服务都从 `app.host` 和 `app.port` 读取监听设置。默认端口为 `3000`，同一端口一次只能启动一个服务。

::: tip 等待服务启动
`dev` 的 Promise 完成时，文件监听器可能还在初始化。以终端打印的服务地址为准。开发和预览服务会让当前进程保持运行，可用 Ctrl+C 停止。正式发布只需要[构建产物](/guide/deploy)。
:::

## 将已有正文渲染成一页

如果正文来自数据库、在线编辑器或其他构建工具，可以直接组装 `ThemeContext`。下面的例子完全在内存中运行，返回的字符串可交给应用的 HTTP 响应或文件写入逻辑。

```js
import { renderTheme } from "create-docu";

const html = renderTheme({
  page: {
    url: "/guide/notice",
    name: "DocuPress",
    title: "更新说明",
    description: "这次发布包含的改动。",
    content: "<p>新增便携模式，打开首页即可阅读。</p>",
  },
  mode: "static",
  resolveUrl: path => path,
  styles: [],
  scripts: [],
});

console.log(html);
```

这段代码生成的 `<title>` 是“更新说明 · DocuPress”。`renderTheme` 只按传入的数据渲染。这里用了空资源列表和原样返回地址的函数，所以输出中没有主题样式表或交互脚本。需要使用自己的资源时，把浏览器能访问的最终 CSS 地址放入 `styles`，把脚本地址放入 `scripts`。如果还需要扫描文档、解析链接、复制资源、下载图片或生成站点地图，直接使用 `build`。

### 页面数据和组件类型

| 类型 | 使用位置 |
| --- | --- |
| `Config`、`YamlApp` | 站点配置对象及其 `app` 字段 |
| `YamlIndex`、`YamlArticle`、`YamlData` | 首页字段、文章字段及合并后的配置字段 |
| `PageData` | 包含源路由、配置、正文、标题目录和分页信息的页面对象 |
| `ThemeContext` | 页面对象、构建模式、链接解析函数及样式和脚本列表 |
| `Theme`、`ThemeComponent` | 完整主题及单个同步渲染组件 |

`page.url` 是必填的源路由。`/` 选择首页，其他路径选择文章。`page.content` 和 `page.outlineHtml` 应是可信 HTML。提供 `page.pagination.prev` 和 `page.pagination.next` 时，每项使用 `{ name, link }`。手动调用 `renderTheme` 时，这些数据由调用者准备。完整站点构建会自动生成目录和上下篇链接。

整站构建还会为主题准备以下可选的 `PageData` 字段。手动调用 `renderTheme` 时，只在对应文件实际可用时传入链接。

| 字段 | 默认主题如何使用 |
| --- | --- |
| `documentTitle` | 页面标题，尚未拼接站点名。缺少时读取 `title` |
| `markdown` | “复制 MD”使用的纯文本，含文章标题和正文，省去 YAML。复制操作需要主题脚本 |
| `modified` | 来自页面显式填写的有效 `time`，用于结构化数据中的 `dateModified` |
| `canonicalUrl` | 页面完整的 HTTP 或 HTTPS 规范网址 |
| `markdownUrl`、`llmsUrl` | 本页 Markdown 和站点 `llms.txt` 的访问地址 |

## 复用站点的 Markdown 渲染

DocuPress 2.0 调用 [`markdown-it-docu-press/full`](/engine/full) 的 `renderPage()` 生成正文和右侧目录。如果正文来自数据库，又想保留写作扩展，可以在项目中运行 `npm install markdown-it-docu-press@^2.1.0`，再把两个 HTML 片段交给主题。

```js
import { renderTheme } from "create-docu";
import { createFullMarkdown } from "markdown-it-docu-press/full";

const md = await createFullMarkdown();
const { content, outline } = await md.renderPage("## 发布前检查\n\n- [x] 完成构建");
const html = renderTheme({
  page: {
    url: "/release",
    title: "发布说明",
    content,
    outline: { label: "本页内容" },
    outlineHtml: outline,
  },
  mode: "static",
  resolveUrl: path => path,
  styles: [],
  scripts: [],
});
console.log(html);
```

独立引擎默认关闭原始 HTML。站点构建时为可信文档显式启用 `markdown: { html: true }`，并通过 [`transformTokens`](/engine/full#tokens) 转换站内链接。

手动调用 `renderTheme` 时，默认的 `article` 和 `home` 组件已为 `page.content` 添加 `.dp-markdown` 容器。若要使用相同的正文样式，可以在应用的前端入口导入 `markdown-it-docu-press/full.css`。页面布局、导航等站点样式和交互脚本仍需由应用提供。

## 为 Markdown 添加插件

下面的示例会直接导入[轻量引擎](/engine/basic)和它的 `/frontmatter` 入口。除 `create-docu` 外，还需要在项目中安装引擎和 YAML 解析器。

```bash
npm install markdown-it-docu-press@^2.1.0 yaml@^2.9.1
```

### 给独立页面的表格加上样式

下面的例子给 Markdown 表格加一个类名，再用 DocuPress 的主题输出完整 HTML。它依次完成分离页面配置、注册插件、渲染正文和组装页面。

```js
import { defaultTheme, renderTheme } from "create-docu";
import { createMarkdown } from "markdown-it-docu-press";
import { parseYaml } from "markdown-it-docu-press/frontmatter";

function reportTables(parser) {
  parser.core.ruler.push("report_tables", state => {
    for (const token of state.tokens) {
      if (token.type === "table_open") token.attrJoin("class", "report-table");
    }
  });
}

const engine = createMarkdown({
  setup(parser) {
    parser.use(reportTables);
  },
});

const source = `---
title: 发布记录
---

| 版本 | 新增功能 |
| --- | --- |
| 2.0 | 便携构建 |`;

const { data, content } = parseYaml(source);
const html = renderTheme({
  page: {
    url: "/releases",
    name: "DocuPress",
    title: String(data.title ?? "发布记录"),
    content: engine.render(content),
  },
  mode: "static",
  resolveUrl: path => path,
  styles: [],
  scripts: [],
}, {
  head(context, components) {
    return defaultTheme.head(context, components)
      + "<style>.report-table td { padding: 0.5rem 1rem; }</style>";
  },
});

console.log(html);
```

在输出中查找 `<table class="report-table">` 即可确认插件生效。`setup` 在创建引擎时调用一次。处理多份内容时可以复用这个实例，每次为当前页面传入新的文本和元数据。

### 在整站主题里使用自己的渲染器

`BuildOptions` 没有 `setup` 或 `plugins` 字段。需要渲染额外内容时，可以在主题中使用独立的引擎实例。例如下面的组件用行内 Markdown 渲染统一的阅读提示，再把它放到文章正文前面。

```js
import { build, defaultTheme, defineTheme } from "create-docu";
import { createMarkdown } from "markdown-it-docu-press";

const notes = createMarkdown({ classes: { strong: "note-key" } });
const notice = notes.renderInline("阅读示例时，请先确认 **版本号**。");

const theme = defineTheme({
  article(context, components) {
    const page = {
      ...context.page,
      content: `<p class="reading-note">${notice}</p>` + (context.page.content ?? ""),
    };
    return defaultTheme.article({ ...context, page }, components);
  },
});

await build("docs", {
  theme,
  css: ".reading-note .note-key { color: var(--jxt-main-color); }",
});
```

这里的规则只影响阅读提示。原有正文由完整引擎处理，仍保留 [Markdown 扩展](/markdown)、代码高亮和标题目录。若要完全掌控原始 Markdown 的解析顺序，可以像上一节那样由应用负责解析，再调用 `renderTheme`。更多内容见[主题定制](/guide/theme)和[引擎组件](/engine/components)。

## 迁移原有脚本

已有的 DocuPress 站点脚本可以继续传入文档目录。较早的示例还会直接调用 `markdown-it-docu-press` 1.x 的实例方法。升级到 2.x 时，按原来每一步要取得的结果选择接口。

| 以前的调用 | 当前用法 |
| --- | --- |
| `DocuPress.getInstance(config)` | 生成网站时把全局配置放到 `.docupress/.config.yaml`。独立解析时用 `await createFullMarkdown(options)` 或 `createMarkdown(options)` 创建实例 |
| `instance.parseYaml(markdown)` | 从 `markdown-it-docu-press/frontmatter` 导入 `parseYaml`，继续解构 `{ data, content }` |
| `await instance.parseMd(content)` 或 1.1.1 的 `await instance.parseMd(content, false, data)` | 完整引擎用 `await md.render(content)`，轻量引擎用 `md.render(content)`。需要目录时用 `await md.renderPage(content)`，文章标题和页脚交给主题处理，见[引擎迁移指南](/engine/migration#migrate) |
| `instance.render(templatePath, data)` | 用 `defineTheme` 定义页面结构，由 `build` 或 `renderTheme` 调用 |
| `instance.renderTemplate(template, data)` | 在主题组件中返回 HTML 字符串。普通文本和带引号的属性值用 `escapeHtml` 处理 |

旧项目的 `views/article.njk`、`views/index.njk` 和 `views/layouts/` 分别对应当前主题中的 `article`、`home` 和 `layout` 等组件。若项目还需读取 Nunjucks 模板，可以在应用中自行调用模板引擎，将生成的可信 HTML 交给组件。
