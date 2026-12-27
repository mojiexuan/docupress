# DocuPress

DocuPress 2.2.1 将 Markdown 构建为多页静态网站或可双击打开的 HTML 手册。默认主题使用 TypeScript 组件生成完整的 HTML、元数据和导航，浏览器脚本负责切换主题、展开菜单和跟踪阅读位置。

[官方文档](https://doc.chenjiabao.com/) · [快速开始](https://doc.chenjiabao.com/started.html) · [更新日志](https://github.com/mojiexuan/docupress/blob/main/CHANGELOG.md) · [迁移到 DocuPress 2.2.1](https://doc.chenjiabao.com/guide/migration.html)

DocuPress 直接使用 [markdown-it-docu-press 2.2.1 的完整渲染引擎](https://doc.chenjiabao.com/engine/full.html)生成正文和目录。内置 Shiki 代码高亮、Highlight.js 接口示例、ECharts 双尺寸 SVG、KaTeX 公式、PlantUML、提示容器和脚注等扩展。站点允许原始 HTML，请只构建可信内容。

## 快速开始

DocuPress 的 npm 包名是 [create-docu](https://www.npmjs.com/package/create-docu)，包括脚手架、构建器和主题 API。使用 Node.js 22.12 或更高版本，运行以下命令创建项目。脚手架会自动安装依赖。

```bash
npm create docu@latest my-docs
cd my-docs
npm run build
```

把自己的 Markdown 文件放进 `docs/`，每次只需运行 `npm run build`。例如添加 `docs/指南/安装.md`，就能生成 `docs/.docupress/dist/指南/安装.html`。新项目按目录和文件名自动生成侧栏。可以替换示例文章，编辑 `docs/index.md` 修改首页。

| 目标 | 在项目根目录运行 | 结果 |
| --- | --- | --- |
| 发布静态站点 | `npm run build` | 将 `docs/.docupress/dist/` 里的全部文件上传到静态托管服务 |
| 本地双击阅读 | `npm run build:portable` | 复制整个输出目录，打开 `index.html` |

写作时可以运行 `npm run dev` 实时预览。在新环境安装时请保留开发依赖和可选依赖。若配置了 `omit=optional`，可用 `npm install --include=dev --include=optional` 补全渲染插件。

静态站和便携版都支持在文章右上角点击“复制 MD”。粘贴到文本编辑器即可得到标题和 Markdown 正文，开头的 YAML 配置会被省略。

## 已有文档项目

项目已有 `docs` 时，可把 `create-docu@2` 安装为开发依赖，在 npm 脚本中使用下面两条构建命令。也可以用 `npm install -g create-docu@2 --include=optional` 安装到全局，直接在 `docs` 的上一级执行命令。下面是一个最小的 `docs/index.md`。

```md
---
title: DocuPress
description: 用 Markdown 编写项目文档。
slogan: 从第一篇文档开始。
---
```

### 部署到静态网站

```bash
docupress build docs
```

将 `docs/.docupress/dist/` 中的内容部署到静态托管服务。默认保留图片外链，部署在子目录时请配置 `app.base`。

### 双击 HTML 阅读

```bash
docupress build docs --mode portable
```

便携模式生成相对路径，自动下载外部图片和 PlantUML 图表。**下载失败时保留原外链，继续构建。** 复制整个 `docs/.docupress/dist/` 目录后，双击其中的 `index.html` 即可浏览。保留外链的图片仍需联网才能显示。

两种方式都不需要常驻 Node.js 服务。每次成功构建都会替换同一输出目录的内容。需要同时保留两种版本时，请先将第一份复制到 `docs` 之外。需要随站点分发的公共资源放进 `docs/public/`。

### 便携模式的图片处理

图片会保存到 `dist/assets/images/`。同一地址跨页只请求一次，后续构建会复用 `docs/.docupress/cache/images/`。远程文件内容变化后，可删除该缓存目录重新下载。

便携构建会访问文档和主题中的图片地址，包括携带图表编码的 PlantUML 地址。请只构建可信文档，敏感图表应使用本地图片。普通超链接和代码示例保持原样。自定义 CSS、脚本、音视频和嵌入页面引用的远程资源需要自行本地化。

### 目录与配置

```text
docs/
├── .docupress/
│   └── .config.yaml
├── public/
│   └── logo.svg
├── index.md
└── guide/
    ├── start.md
    └── sample.png
```

站点配置文件为 `docs/.docupress/.config.yaml`。

```yaml
app:
  name: 我的文档
  lang: zh-CN
  siteUrl: https://example.org
  base: /manual/
  cleanUrls: false
  favicon: /logo.svg
  public: /public
  port: 5210
  sidebar:
    - name: 指南
      items:
        - name: 快速开始
          link: /guide/start
```

- 部署在域名根目录时将 `base` 设为 `/`。部署到子目录时设置对应前缀，如 `/manual/`。仅在托管服务能把 `/guide/start` 映射到 `/guide/start.html` 时开启 `cleanUrls`。便携模式忽略这两项。
- `index.md` 使用首页布局，可以在 Front Matter 里设置 `actions`、`features` 和 `footer`。给 `features` 的卡片加上 `link` 即可跳转，设为 `blank: true` 可在新标签页打开。文章可覆盖 `title`、`description`、`sidebar` 等字段。侧栏顺序决定上一篇和下一篇。
- 脚手架启用 `app.autoSidebar`，首页未设置 `actions` 时自动提供“开始阅读”入口。手写 `app.sidebar` 可自定义分组与顺序，`sidebar: []` 隐藏侧栏。
- 导航和 Markdown 链接可写源路由 `/guide/start` 或文档路径 `./guide/start.md#install`。构建时会解析页面路径，保留查询参数和锚点。站内图片可使用同目录的相对路径或公共资源路径。
- `public` 目录下的文件会复制到输出根目录，可覆盖内置图标。与 Markdown 放在一起的常见图片、音视频和 PDF 也会复制。请勿把私有文件放进公开目录。
- `dev` 对普通文章修改只重建变更页。增删文章、修改配置、样式或静态资源时会重新构建站点。修改监听地址或端口后需要重启开发进程。

### 多语言与子菜单

将相同路径的译文放在语言目录下，例如 `docs/started.md` 和 `docs/en/started.md`。在 [站点配置](https://doc.chenjiabao.com/yaml.html) 的 `app.locales` 中声明语言、名称和目录，右上角就能切换到同一篇文章。缺少译文时，菜单链接到目标语言首页。普通导航项也可用 `list` 添加子菜单。

完整渲染支持[代码组、图标与文件名](https://doc.chenjiabao.com/writing/code.html)。复制代码后，按钮原位显示对勾，2 秒后恢复。期间可再次点击复制。

[前端接入](https://doc.chenjiabao.com/engine/frontend.html)把 TypeScript、Vue 3 和 React 放在同一页展示。

### SEO 与 GEO

默认主题在首页标签页显示站点名，文章页显示“文章标题 · 站点名”。没有写 Front Matter 时，文章标题取自正文一级标题或文件名，摘要取自首段。每页包含 Open Graph、Twitter Card 和 JSON-LD 元数据。

- 发布前将 `siteUrl` 换成实际的 HTTP 或 HTTPS 网站源地址。上例部署在 `https://example.org/manual/`，静态构建会生成规范网址和 `sitemap.xml`。未确定域名时可省略 `siteUrl`。
- 静态构建默认还会生成 `llms.txt` 和各页的 Markdown 文件，供阅读工具和 AI 助手使用。设置 `app.geo: false` 可以关闭这些文件及相关链接，仍可复制文章。
- 在页面 Front Matter 中写 `noindex: true` 可从站点地图和 `llms.txt` 中排除该页，并跳过该页的 `.md` 文件。HTML 仍可访问，请勿用它保护私密内容。

更多示例见 [SEO 与 GEO 指南](https://doc.chenjiabao.com/guide/seo.html)。

## 从旧版升级

使用 2.0 或 2.2.0 的项目可以在项目根目录运行 `npm install -D create-docu@^2.2.1 --include=optional`，再用 `npm run build` 重新构建。原有的 Markdown 和站点配置可以继续使用。

用 `create-docu@0.0.4` 创建的工程可先在新目录初始化项目，将原 `src/docs/` 中的 Markdown 复制到 `docs/`，迁移站点配置与公共资源后再构建。

可以沿用原有 Markdown 和站点配置。2.0 移除了 Nunjucks，定制过 `.njk` 模板的项目请按[迁移指南](https://doc.chenjiabao.com/guide/migration.html)把布局迁到主题组件。沿用无扩展名的链接时，检查 `app.cleanUrls` 和托管服务的路由配置。

在 Node.js 脚本中使用 `await build("docs")` 等待站点生成后再复制或上传文件。渲染异常会使构建失败，调用方可以捕获错误并停止部署。

## 在自己的应用中渲染文章

如果应用已有页面布局，在项目中运行 `npm install markdown-it-docu-press@^2.2.1` 即可复用站点的写作扩展。无需逐个安装插件。直接用 DocuPress 建站时可跳过这一步。

```js
import { createFullMarkdown } from "markdown-it-docu-press/full";

const md = await createFullMarkdown();
const source = "## 勾股定理\n\n$a^2 + b^2 = c^2$";
const { content, outline } = await md.renderPage(source);
console.log(content, outline);
```

只需正文时用 `await md.render(source)`。在前端入口中导入 `import "markdown-it-docu-press/full.css"`，给正文容器添加 `dp-markdown` 类。独立使用时原始 HTML 默认关闭。站点构建时显式启用 `markdown: { html: true }`，并负责处理 Front Matter、站内链接和页面布局。更多示例见[完整渲染与流式预览](https://doc.chenjiabao.com/engine/full.html)。

需要把单篇 Markdown 或 AI 回复交给读者下载时，从 `markdown-it-docu-press/export` 导入 `createExporter`。参阅[导出文档](https://doc.chenjiabao.com/engine/export.html)，查看独立 HTML、PDF、可编辑 Word 和 PNG 长图的完整示例。

## 定制主题

新项目和官网使用同一套默认主题。窄屏收起侧栏和大纲，宽屏限制正文行长。DocuPress 自动为文章和首页的 Markdown 正文应用 `markdown-it-docu-press/full.css` 中的样式，按需加载 KaTeX。站点布局、导航、“复制 MD”按钮和首页主视觉由 DocuPress 提供。切换明暗模式时，站点和正文同步切换，标志保留原色。

### 覆盖样式

需要定制时，创建 `docs/.docupress/theme.css`，构建时会在默认样式之后加载。用 `--jxt-*` 调整站点界面，用 `.dp-markdown` 上的 `--dp-*` 调整正文。下面的例子将站点主色和正文链接都改为绿色。更多示例见[主题定制](https://doc.chenjiabao.com/guide/theme.html)。

```css
html[data-theme="Light"] {
  --jxt-main-color: #166453;
}

html[data-theme="Dark"] {
  --jxt-main-color: #6fe7c1;
}

.dp-markdown {
  --dp-accent: var(--jxt-main-color);
}
```

自定义样式输出到 `assets/`，例如可用 `url("../logo.svg")` 引用公共资源。

### 使用 TypeScript 替换组件

新项目可直接导入主题 API。其他项目请先运行 `npm install --save-dev create-docu@2 --include=optional`。

`defineTheme` 支持独立覆盖 `layout`、`head`、`header`、`home`、`article`、`sidebar`、`outline`、`pagination` 和 `footer`。组件可以直接调用默认实现。默认组件会转义配置和标题，正文 `page.content` 与目录 `page.outlineHtml` 是已渲染的 HTML。自定义组件返回可信 HTML，插入文本和属性时请用 `escapeHtml`。

```ts
import { build, defaultTheme, defineTheme, escapeHtml } from "create-docu";

const theme = defineTheme({
  header(context, components) {
    const url = escapeHtml(context.resolveUrl("/guide/start"));
    return defaultTheme.header(context, components)
      + `<a class="guide-link" href="${url}">阅读指南</a>`;
  },
  footer({ page }) {
    return `<footer>${escapeHtml(page.author)}</footer>`;
  },
});

await build("docs", {
  mode: "portable",
  theme,
  css: ".guide-link { color: var(--jxt-main-color); }",
});
```

`build` 和 `dev` 都支持上述选项。`context.page.url` 为原始路由。`context.resolveUrl` 可将站内路径转换为当前模式下的地址，`context.styles` 和 `context.scripts` 已经是最终的资源地址。若完全替换 `layout`，应自行引入所需资源。

## 参与开发

### 安装依赖

以下步骤仅用于从源码开发 DocuPress。建议使用 Node.js 24.15 或更高的 24.x 版本以及 pnpm 12.31.0。从 DocuPress 仓库根目录安装锁文件指定的依赖。渲染引擎直接来自 npm，完整模式需要保留可选依赖。

```bash
pnpm install --frozen-lockfile
```

### 检查与测试

```bash
pnpm lint
pnpm test
```

`pnpm build` 构建 ESM、CommonJS、类型声明和主题资源。`pnpm test` 包含类型检查、构建、页面渲染、两种输出模式、主题扩展、预览和热更新测试。构建使用 TypeScript 6.0.x，升级到 7.x 前需确认 Rollup 插件与 typescript-eslint 都已兼容。

### 构建官方文档

官网源码位于 [docs/](https://github.com/mojiexuan/docupress/tree/main/docs)，包括[快速开始](https://doc.chenjiabao.com/started.html)和 [Markdown 扩展](https://doc.chenjiabao.com/markdown.html)等页面。

在仓库根目录先执行 `pnpm build` 构建 CLI。用 `pnpm docs:build` 生成静态网站，或用 `pnpm docs:portable` 生成可以直接打开的 `docs/.docupress/dist/index.html`。这两个仓库脚本都会先用 Rollup 将[交互体验](https://github.com/mojiexuan/docupress/blob/main/docs/.docupress/playground.js)、[多轮对话示例](https://doc.chenjiabao.com/engine/chat.html)和渲染核心打包到 `docs/public/playground.js`。这两个演示页面共享该文件，普通 DocuPress 项目无需此步骤。

[中英文导出示例](https://doc.chenjiabao.com/engine/export.html)存放在 `docs/public/examples/export/`。更新示例时，在已安装 `markdown-it-docu-press` 2.2 或更高版本的仓库根目录运行 `node docs/.docupress/export-examples.mjs`。脚本从引擎安装包复制两份 Markdown 和可运行脚本，重新生成 HTML、PDF、Word 和 PNG，并更新对应下载文件。生成 PDF 和 PNG 需要 Chrome、Edge 或 Chromium。日常构建官网直接复制已生成的文件，无需安装浏览器。
