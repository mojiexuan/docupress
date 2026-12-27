---
title: 样式与主题
description: 启用默认正文样式，用 CSS 变量更换颜色和字体，或者沿用项目自己的 CSS 类名。
---

DocuPress 默认使用引擎自带的样式，创建项目后直接写 Markdown 即可。独立使用渲染引擎时，给正文外层加上 `dp-markdown`，再按引擎入口选一份样式。已有设计系统时，跳到[使用自己的 CSS 类名](#使用自己的-css-类名)。

| 引擎 | 前端入口中的样式导入 |
| --- | --- |
| [完整渲染](/engine/full#browser) `createFullMarkdown()` | `import "markdown-it-docu-press/full.css";` |
| [轻量渲染](/engine/basic) `createMarkdown()` | `import "markdown-it-docu-press/theme.css";` |

## 给正文加上主题

引擎默认只生成 HTML。下面的示例适用于支持导入 CSS 的前端构建工具。在页面上留出一个容器。

```html
<article id="answer" class="dp-markdown chat"></article>
```

以轻量入口为例，在前端入口中引入样式。

```ts
import { createMarkdown } from "markdown-it-docu-press";
import "markdown-it-docu-press/theme.css";

const md = createMarkdown();
const target = document.querySelector<HTMLElement>("#answer")!;
target.innerHTML = md.render("::: tip 保存草稿\n按 **Ctrl + S** 保存。\n:::");
```

样式只作用于 `.dp-markdown` 范围。代码块和宽表格可横向滚动，图片会随容器缩放。默认跟随系统明暗设置。在容器上添加 `data-theme="dark"` 或 `data-theme="light"` 可以固定主题，删除该属性可恢复跟随系统。Node.js 渲染时只生成 HTML，CSS 由展示页面加载。

```css
.chat.dp-markdown {
  --dp-accent: #087155;
  --dp-font-size: 1rem;
  --dp-line-height: 1.85;
  --dp-spacing: 1.15em;
  --dp-radius: 12px;
  --dp-font: system-ui, sans-serif;
  --dp-mono: ui-monospace, monospace;
}

.chat.dp-markdown[data-theme="dark"] {
  --dp-accent: #79deb7;
}

.chat .dp-container[data-type="tip"] {
  border-inline-start-width: 5px;
}
```

| 变量 | 控制范围 |
| --- | --- |
| `--dp-bg`、`--dp-surface` | 正文背景、代码块与表头等区域的背景 |
| `--dp-text`、`--dp-heading`、`--dp-muted` | 正文、标题、引用等次要文字 |
| `--dp-accent`、`--dp-border` | 链接、普通提示的强调色和分隔线 |
| `--dp-font-size`、`--dp-line-height` | 正文字号与行高 |
| `--dp-spacing`、`--dp-inset` | 段落等块元素的上下间距、代码块和提示框的左右内边距 |
| `--dp-code`、`--dp-code-bg` | 行内代码颜色和代码背景，默认跟随强调色与表面背景色 |
| `--dp-tip`、`--dp-warning`、`--dp-danger`、`--dp-important` | 各类提示的标题和色条 |
| `--dp-radius`、`--dp-font`、`--dp-mono` | 圆角、正文字体和等宽字体 |

DocuPress 的 Markdown 正文也使用这套默认样式，以上变量同样适用。要调整网站顶栏、侧栏或页面布局，请看[站点主题](/guide/theme)。

## 提示框与折叠块 {#admonitions}

[五种提示框](/markdown#gfm)和自定义容器共用引擎默认样式。标题和左侧竖线使用同一种颜色，背景取该颜色的浅色调。嵌套时，每个容器保留自己的颜色。

| 提示标记 | 容器 | 默认配色 | CSS 变量 |
| --- | --- | --- | --- |
| `[!NOTE]` 注 | `::: info` 信息 | 橙红 | `--dp-accent` |
| `[!IMPORTANT]` 重要 | — | 紫 | `--dp-important` |
| `[!TIP]` 提示 | `::: tip` 提示 | 绿 | `--dp-tip` |
| `[!WARNING]` 警告 | `::: warning` 警告 | 琥珀 | `--dp-warning` |
| `[!CAUTION]` 危险 | `::: danger` 危险 | 红 | `--dp-danger` |
| — | `::: details` 折叠块 | 灰 | `--dp-muted` |

轻量入口支持右侧的五种容器。完整入口还支持左侧的 GitHub 风格标记。只想修改“注”的颜色时，可以在默认样式之后覆盖 `.dp-markdown .markdown-alert-note { --dp-marker: #2563eb; }`。

[流式体验](/engine/playground)和[多轮对话](/engine/chat)也使用 `full.css`。交互示例可用 `.dp-example` 包裹 `.dp-toolbar`、`.dp-panes` 和 `.dp-stats`。聊天容器用 `.dp-chat`，消息区用 `.dp-history`，快捷提问区用 `.dp-prompts`。这些类只负责排版，交互逻辑见示例源码。

## 使用自己的 CSS 类名

已经有一套样式时，可以省略 `theme.css`，通过 `classes` 将标准元素映射到自己的类名。引擎会追加类名，保留已有的语言标识等属性。

```ts
import { createMarkdown } from "markdown-it-docu-press";

const md = createMarkdown({
  classes: { h2: "heading", a: "link", pre: "panel", code: "mono" },
});

console.log(md.render("## 例子\n\n~~~js\nlet n = 1;\n~~~"));
```

```html
<h2 class="heading">例子</h2>
<pre class="panel"><code class="mono language-js">let n = 1;
</code></pre>
```

`classes` 的键由 `ElementName` 约束，覆盖 `h1` 到 `h6`、`p`、`blockquote`、`hr`、`ul`、`ol`、`li`、表格元素、`a`、`img`、`em`、`strong`、`s`、`pre` 和 `code`。自定义组件或高亮器直接返回的 HTML 需要自行添加类名。

需要修改输出结构时，可以[注册组件](/engine/components)或[接管代码围栏](/engine/components#接管代码围栏)。
