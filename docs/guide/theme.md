---
title: 主题定制
description: 从覆盖明暗配色到替换 TypeScript 组件，学习如何复用 DocuPress 的布局、导航、资源地址和移动端交互。
---

新项目和本站使用同一套默认主题。文章和首页的 Markdown 正文直接采用 `markdown-it-docu-press/full.css` 中的样式。这份样式包含引擎的 `theme.css` 和 KaTeX 样式。DocuPress 只在含公式的页面加载 KaTeX 样式和字体。你可以直接写 Markdown，无需导入 CSS。

站点布局、导航、“复制 MD”按钮和首页的标题、按钮、特性卡片由 DocuPress 控制。切换明暗模式时，站点和正文同步切换，标志保留原色。

需要调整配色或间距时，可以自行创建 `docs/.docupress/theme.css`。需要改变页面结构时，把自定义组件传给 `build` 或 `dev`。两种方式可以一起使用。

## 用一份 CSS 调整全站

下面的示例用 `--jxt-*` 调整站点主色，用 `--dp-accent` 调整正文里的链接和普通提示。行内代码、段落行高和二级标题间距只在文章页调整。在 `docs/.docupress/theme.css` 中按需加入这些规则。

```css
html[data-theme="Light"] {
  --jxt-main-color: #bc421b;
  --jxt-main-hover-color: #992e0d;
}

html[data-theme="Dark"] {
  --jxt-main-color: #f6997a;
  --jxt-main-hover-color: #ffcca1;
}

.dp-markdown[data-theme="light"] {
  --dp-accent: #bc421b;
}

.dp-markdown[data-theme="dark"] {
  --dp-accent: #f6997a;
}

.article-content.dp-markdown :not(pre) > code {
  color: var(--dp-accent);
}

.index-actions-container-action:first-child .index-actions-container-action-link {
  background: #ce4821;
  color: #fff;
}

html[data-theme="Dark"] .index-actions-container-action:first-child .index-actions-container-action-link:hover {
  color: #3b210d;
}

.article-content p {
  line-height: 1.85;
}

.article-content h2 {
  margin-top: 2.5rem;
}

.index-actions-container-action-link {
  border-radius: 0.5rem;
}
```

在脚手架生成的项目根目录运行 `npm run build`。检查首页和任意文章，切换明暗模式，确认链接文字和按钮在两个背景下都容易辨认。若页头没有切换控件，在[站点配置](/yaml)的 `app.operates` 中加入 `- name: theme`。

### 常用变量与选择器

明暗模式的属性值区分大小写。站点用 `html[data-theme="Light"]` 和 `html[data-theme="Dark"]`，正文用 `.dp-markdown[data-theme="light"]` 和 `.dp-markdown[data-theme="dark"]`。将 `--dp-*` 变量写在正文容器上，可以同时调整文章和首页的 Markdown。更多变量见[正文样式与主题](/engine/styles)。

| 想改的部分 | 对应变量或选择器 |
| --- | --- |
| 站点主色与悬停色 | `--jxt-main-color`、`--jxt-main-hover-color` |
| 页面背景、卡片背景 | `--jxt-bg-color-card`、`--jxt-feature-card-bg` |
| 导航与首页标语文字 | `--jxt-text-color-1`、`--jxt-text-color-2`、`--jxt-tagline-color` |
| 分隔线与卡片边框 | `--jxt-border-divider-color`、`--jxt-border-card-color` |
| 正文、标题和链接颜色 | `--dp-text`、`--dp-heading`、`--dp-accent` |
| 正文背景、代码背景和等宽字体 | `--dp-bg`、`--dp-surface`、`--dp-mono` |
| 文章正文和首页 Markdown | `article.article-content.dp-markdown`、`.index-content-container.dp-markdown` |
| 页头和首页标语 | `.mjx-header`、`.index-tagline` |
| 侧栏当前项 | `.article-container-aside [aria-current="page"]` |
| 文章右上角的“复制 MD”按钮 | `.article-copy-md` |
| 文章标题目录 | `.article-outline-content`、`.article-outline-link`，当前章节可用 `.article-outline-link[aria-current="location"]` 选中 |

### 加载顺序与图片路径

DocuPress 先加载页面所需的默认样式，再加载自定义样式。自定义样式中，站点的 `.docupress/theme.css` 排在 `build` 或 `dev` 的 `css` 字符串之前。选择器优先级相同时，后面的声明覆盖前面的声明。

构建会把自定义样式写到 `dist/assets/`。CSS 中的相对路径以这个目录为起点。假设背景图位于 `docs/public/pattern.svg`，可以在 `theme.css` 中使用下面的写法。

```css
.index-main {
  background-image: url("../pattern.svg");
  background-repeat: no-repeat;
  background-position: right top;
}
```

这样即使文章位于多层目录，或站点部署在 `/manual/` 下，样式表也能找到同一张图片。便携模式下，CSS 中的外部图片和字体需要自行保存到公共目录并调整路径。

## 用 TypeScript 替换组件

先在项目中[安装 DocuPress](/guide/api#install)。以下示例假设站点有 `docs/index.md` 和 `docs/started.md`。我们将为浏览器添加主题色，并在没有配置页脚的文章末尾增加一个入口。

把下面的代码保存为项目根目录下的 `build-site.mts`。在项目的 TypeScript 环境中执行这个入口。代码也可以直接保存为 `build-site.mjs`，用 Node.js 执行。

```ts
import { build, defaultTheme, defineTheme, escapeHtml } from "create-docu";

const theme = defineTheme({
  head(context, components) {
    return defaultTheme.head(context, components)
      + '<meta name="theme-color" content="#bc421b">';
  },

  footer(context, components) {
    const existing = defaultTheme.footer(context, components);
    if (existing || context.page.url === "/") return existing;

    const href = escapeHtml(context.resolveUrl("/started"));
    return `<footer class="reading-footer">
      <a href="${href}">快速开始</a>
    </footer>`;
  },
});

await build("docs", {
  mode: "portable",
  theme,
  css: `
    .reading-footer { padding: 2rem; text-align: center; }
    .reading-footer a { color: var(--jxt-main-color); }
  `,
});
```

默认 `head` 已经为文章生成“文章标题 · 站点名”，首页使用站点名。调用 `defaultTheme.head` 后追加标签，可保留[页面元数据](/guide/seo#metadata)、图标和样式表。`footer` 先尝试使用页面已有的页脚，没有内容时才生成新链接。

::: tip 选择入口
命令行会自动读取 `.docupress/theme.css`。要使用代码里的组件和 `css` 选项，请运行自己的脚本，或把同一个 `theme` 传给 `dev("docs", { theme })`。仅把脚本放在文档目录中不会启用它。
:::

## 组件之间如何协作

`defineTheme(overrides)` 返回一份完整的只读主题，没有覆盖的组件沿用 `defaultTheme`。组件同步返回 HTML 字符串。下面是默认布局的调用关系。

| 组件 | 默认职责 | 可以改成 |
| --- | --- | --- |
| `layout` | 组装整个 HTML 文档，选择首页或文章页，加载脚本 | 另一种页面骨架 |
| `head` | 输出标题、元数据、图标和样式表标签 | 添加站点元数据 |
| `header` | 显示站点标志、导航及主题切换 | 自定义页头 |
| `home` | 根首页的介绍、按钮、特性及 Markdown 正文 | 产品主页 |
| `article` | 组合正文、复制按钮、菜单、侧栏、目录、日期及上下篇 | 自定义阅读布局 |
| `sidebar` | 按 `page.sidebar` 生成分组导航 | 章节树 |
| `outline` | 包装 `page.outlineHtml` | 可折叠的页内目录 |
| `pagination` | 根据 `page.pagination` 输出上下篇链接 | 自定义翻页栏 |
| `footer` | 根据 `page.footer` 生成站点页脚 | 版权信息和反馈入口 |

第二个参数 `components` 包含当前主题的所有组件。在 `article` 中调用 `components.sidebar(context, components)` 会用到你覆盖的侧栏。在 `article` 内调用 `components.article` 会递归调用自己。要保留原文章布局，应调用 `defaultTheme.article(context, components)`。

自行实现 `article` 或 `home` 时，保留[正文容器的类名](#常用变量与选择器)，并在布局中加载 `context.scripts` 来同步明暗模式。只把正文放进 `.dp-markdown`，把导航、按钮等站点组件放在容器外，避免它们套用正文排版。

### 只改一个组件

例如，想在所有文章的上下篇导航前加一道分隔线，可以保留原来的链接和前后顺序。

```ts
import { build, defaultTheme, type ThemeComponent } from "create-docu";

const pagination: ThemeComponent = (context, components) => {
  if (!context.page.pagination) return "";
  return "<hr>" + defaultTheme.pagination(context, components);
};

await build("docs", { theme: { pagination } });
```

这里直接传入部分组件也有效。需要让正式构建和本地开发共用同一套完整组件时，可以用 `defineTheme` 把它们组织起来。

## 读取页面和资源

每个组件的第一个参数是 `ThemeContext`。使用里面的路径工具，同一份组件就可以用于静态站点和便携站点。

| 字段 | 含义 |
| --- | --- |
| `context.page` | 合并站点配置和页面配置后的 `PageData`，包含正文、目录及分页信息 |
| `context.page.url` | 当前源路由，首页为 `/`，例如 `/guide/theme`，不含部署前缀 |
| `context.page.documentTitle` | 构建时取得的页面标题，未拼接站点名 |
| `context.page.markdown` | 供复制的 Markdown 文本，包含标题和正文，已去掉 YAML Front Matter |
| `context.mode` | 本次构建实际使用的 `static` 或 `portable` |
| `context.resolveUrl(path)` | 把站内页面或资源路径转换为当前页面可用的地址 |
| `context.styles` | 按加载顺序排列的最终样式表地址 |
| `context.scripts` | 当前页面要加载的最终脚本地址 |

生成新链接时调用 `resolveUrl`。例如从 `/guide/theme` 链接到 `/started`，默认静态构建得到 `/started.html`，便携构建得到 `../started.html`。`styles` 和 `scripts` 已经处理过路径，直接使用即可。

### 完全替换布局

如果只想调整页面外框，可以继续复用 `head`、`header`、`home`、`article` 和 `footer`。默认 `head` 已经输出样式表，自定义 `layout` 还需要加入脚本标签。

```ts
import { build, defineTheme, escapeHtml } from "create-docu";

const theme = defineTheme({
  layout(context, components) {
    const body = context.page.url === "/" ? components.home : components.article;
    const scripts = context.scripts.map(src =>
      `<script defer src="${escapeHtml(src)}"></script>`
    ).join("\n");

    return `<!doctype html>
<html lang="${escapeHtml(context.page.lang || "zh-CN")}" data-theme="Light">
  <head>${components.head(context, components)}</head>
  <body>
    ${components.header(context, components)}
    <main class="mjx-main" id="content">${body(context, components)}</main>
    ${components.footer(context, components)}
    ${scripts}
  </body>
</html>`;
  },
});

await build("docs", { theme });
```

## 检查自定义主题

1. **文字和 HTML 分开处理。** 用 `escapeHtml` 转义标题、作者和双引号属性值。`page.content` 与 `page.outlineHtml` 已经是 HTML，直接插入可信内容。自定义链接还要检查来源和允许的协议，HTML 转义本身不会检查地址。
2. **确认移动端菜单可用。** 默认按钮通过 `data-dp-toggle` 和 `aria-controls` 找到面板，并切换 `data-open`。单独替换侧栏或目录时，保留相应的 `id="dp-sidebar"` 或 `id="dp-outline"`。主题切换脚本查找 `.mjx-theme-switch input`。
3. **验证不同目录深度。** 分别检查首页、嵌套文章和返回首页的链接。便携构建完成后移动整个 `dist` 目录并双击首页，确认脚本、图片和样式仍能加载。
4. **试用文章复制。** 要保留“复制 MD”，可复用 `defaultTheme.article` 并加载 `context.scripts`。复制一篇文章并粘贴到文本编辑器，确认标题和正文完整。自定义组件将 `page.markdown` 写入 HTML 时，先用 `escapeHtml` 转义。

如果已有 Markdown 渲染结果，可以用 [`renderTheme` 直接生成 HTML](/guide/api)，也可以单独定制[引擎中的内容组件](/engine/components)。
