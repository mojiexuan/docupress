---
title: 基础渲染
description: 用 render 和 renderInline 输出 HTML，配置渲染实例，检查并修改 Markdown Token。
---

本页使用轻量入口 `createMarkdown()`。渲染整篇文章用 `md.render()`，渲染一行按钮提示用 `md.renderInline()`。两者都能在浏览器和 Node.js 中同步返回字符串。需要站点的代码高亮、目录、公式和图表时，直接使用[完整渲染](/engine/full)。

## 安装与使用 {#使用方式}

在应用的项目目录中安装 `markdown-it-docu-press`。轻量引擎支持 Node.js 20.19.0 及以上版本，完整引擎需要 Node.js 22.12.0 或更高版本。

```bash
npm install markdown-it-docu-press@^2.1.0
```

包内提供 ES 模块、CommonJS 和 TypeScript 类型声明。使用 `/frontmatter` 读取文档头或使用 [`/editor` 构建编辑器预览](/engine/plugins#editor)时，需要[额外安装 `yaml`](/engine/plugins#分离-yaml-和正文)。网页接入示例见[渲染引擎快速开始](/engine/quick-start)。

默认安装包含完整引擎的依赖。只使用轻量入口且确认项目不需要其他可选依赖时，可以在独立环境运行 `npm install markdown-it-docu-press@^2.1.0 --omit=optional`。这个选项会跳过整个项目的可选依赖。

## 渲染第一段文字

将以下代码保存为 `render.mjs`，运行 `node render.mjs`。也可以在支持 npm 模块的前端项目中使用相同的导入语句。

```js
import { createMarkdown } from "markdown-it-docu-press";

const md = createMarkdown();
console.log(md.render("## 今日计划\n\n先写 **接口文档**。"));
console.log(md.renderInline("查看 **示例**"));
```

第一段按块解析，第二段只解析行内标记。输出如下。

```html
<h2>今日计划</h2>
<p>先写 <strong>接口文档</strong>。</p>

查看 <strong>示例</strong>
```

`render()` 同步返回 HTML 片段，不附带页面外壳、标题栏或 CSS。列表、代码块和多段正文用 `render()`，按钮说明、表格单元格等短文本可以用 `renderInline()`。

CommonJS 项目可以直接使用 `require`。

```js
const { createMarkdown } = require("markdown-it-docu-press");
const md = createMarkdown();
console.log(md.renderInline("**已保存**"));
```

## 配置一个实例 {#config}

`createMarkdown(options?)` 返回独立的 `MarkdownEngine`。多个页面或消息可以复用同一个实例。需要不同的渲染规则时，分别创建实例即可。

```ts
import { createMarkdown, type MarkdownOptions } from "markdown-it-docu-press";

const options = {
  markdown: { breaks: true, linkify: true },
  classes: { a: "message-link", pre: "message-code" },
} satisfies MarkdownOptions;

const chat = createMarkdown(options);
const article = createMarkdown();

const text = "项目主页\nhttps://example.org";
console.log(chat.render(text));     // 单个换行生成 <br>，网址生成链接
console.log(article.render(text));  // 保留普通换行和纯文本网址
```

| 选项 | 用途 |
| --- | --- |
| `markdown` | 传给 markdown-it 的原生选项，包括 `breaks`、`linkify`、`typographer`、`html`、`highlight` |
| `classes` | 给标准 HTML 元素追加类名 |
| `components` | 注册或覆盖 `:::` 容器 |
| `defaultComponents` | 默认为 `true`，设为 `false` 可以关闭全部内置容器 |
| `fences` | 按语言名接管代码围栏的渲染 |
| `setup(parser)` | 创建实例时执行一次，用于注册 markdown-it 插件和渲染规则 |

默认关闭原始 HTML、自动链接、单个换行转 `<br>` 和智能排版。对话内容可能来自外部用户或模型，建议保持 `html: false`，并检查自定义组件和插件返回的 HTML。页面主题和扩展的用法见[样式与主题](/engine/styles)。

## 先解析，再渲染 {#tokens}

如果需要在输出前检查链接、收集标题或接入自己的视图组件，先调用 `parse()`。它返回一组 Token，每个 Token 表示一个语法元素，例如标题开始、行内内容或标题结束。行内内容和容器的子节点保存在 `children` 中。

下面的例子为每个二级标题设置带编号的 `id`，正文中的标题文字保持原样。

```ts
import { createMarkdown, type Env, type Token } from "markdown-it-docu-press";

const md = createMarkdown();

function renderArticle(source: string) {
  const env: Env = {};
  const tokens = md.parse(source, env);
  let count = 0;

  function visit(items: Token[]) {
    for (const token of items) {
      if (token.type === "heading_open" && token.tag === "h2") {
        token.attrSet("id", "section-" + ++count);
      }
      if (token.children) visit(token.children);
    }
  }

  visit(tokens);
  return md.renderTokens(tokens, env);
}

console.log(renderArticle("## 安装\n\n## 使用"));
```

结果中的两个标题分别带有 `id="section-1"` 和 `id="section-2"`。需要用原生组件绘制界面时，也可以直接遍历 Token，根据 `type`、`tag` 和 `children` 生成视图。

`env` 是当前文档的解析环境。插件可以在解析时写入信息，并在渲染时读取。对同一份文档，把同一个 `env` 传给 `parse` 和 `renderTokens`。处理下一份文档时新建一个对象，避免引用定义或插件数据串到另一篇文章中。

需要为特定语法更换 HTML 结构时，可以[注册组件和代码围栏](/engine/components)。

<script defer src="/engine-guide.js"></script>
