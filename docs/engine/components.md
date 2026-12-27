---
title: 自定义组件与规则
description: 用 components 注册容器，按语言名接管代码围栏，用 setup 接入 markdown-it 规则。
---

[创建引擎实例](/markdown-it-docu-press)后，先确定要改的是外观、结构还是语法。只换配色可以覆盖 CSS 变量。需要插入折叠卡片，可以给 `components` 注册一个函数。需要把一种代码块变成预览图，则用 `fences`。

## 注册一个折叠组件

下面注册一个 `answer` 组件。作者可以用 `::: answer` 开始一段解答，在组件内继续写 Markdown。

```ts
import { createMarkdown, type Component } from "markdown-it-docu-press";

const answer: Component = ({ title, html, escapeHtml }) => {
  const label = escapeHtml(title || "查看答案");
  return `<details class="answer"><summary>${label}</summary>${html}</details>`;
};

const md = createMarkdown({ components: { answer } });
const source = [
  ":::: answer 为什么没有自动换行？",
  "默认会把连续两行放进**同一段落**。",
  "",
  "::: tip",
  "要把单个换行变成换行标签，可设置 `breaks: true`。",
  ":::",
  "::::",
].join("\n");

console.log(md.render(source));
```

起始行至少写三个冒号，接上已注册的组件名和可选标题。结束行只写冒号，数量至少与当前起始行相同。上例外层使用四个冒号，内层使用三个，便于分辨嵌套层次。围栏代码中的 `:::` 会作为代码保留。

- 组件名区分大小写，以英文字母开头，后面可用英文字母、数字、下划线或短横线。注册无效名称会抛出 `TypeError`。
- 内置 `info`、`tip`、`warning`、`danger` 和 `details`。同名组件覆盖默认实现。设置 `defaultComponents: false` 可以只保留自己注册的组件。
- 默认提示框使用 `.dp-container[data-type]` 和 `.dp-container-title`。未注册的名称按普通 Markdown 处理。

`Component` 是一个同步函数。`ComponentContext` 提供以下字段。

| 字段 | 含义 |
| --- | --- |
| `name`、`title` | 组件名和标题原文。标题没有经过 HTML 转义 |
| `html` | 已渲染的正文，包括子组件，可以直接放入外层结构 |
| `tokens` | 组件正文的只读 Token 数组 |
| `closed` | 当前输入是否已包含结束标记 |
| `env` | 当前解析环境，例如 `md.render(source, env)` 传入的对象 |
| `escapeHtml(text)` | 将普通文本转义后写入 HTML |

## 接管代码围栏

假设 `~~~preview` 中写的是需要完整接收后才能解析的 JSON。收到结束标记前显示占位文字，解析失败时展示原文。其他语言仍然使用原有的代码渲染规则。

```ts
import { createMarkdown, type FenceRenderer } from "markdown-it-docu-press";

const preview: FenceRenderer = ({ code, meta, closed, escapeHtml }) => {
  if (!closed) return "<p>正在接收数据…</p>";
  let formatted: string;
  try {
    formatted = JSON.stringify(JSON.parse(code), null, 2);
  } catch {
    formatted = code;
  }
  return `<figure><figcaption>${escapeHtml(meta)}</figcaption>`
    + `<pre><code>${escapeHtml(formatted)}</code></pre></figure>`;
};

const md = createMarkdown({ fences: { preview } });
console.log(md.render('~~~preview 查询结果\n{"count":3}\n~~~'));
```

`FenceContext` 的 `language` 是围栏标记后第一个以空白分隔的词，本例为 `preview`。`meta` 是后面的文字，本例为「查询结果」。`code` 是原始代码，`closed`、`env` 和 `escapeHtml` 与组件的含义一致。

如果只想更改高亮效果，可以配置 `markdown.highlight`。回调需要同步返回高亮标记，返回空字符串可让默认渲染器转义代码。异步高亮器可以提前初始化，或者在 `parse()` 和 `renderTokens()` 之间处理代码 Token。流式渲染时，尽量将耗时工作推迟到围栏闭合之后。

## 接入 markdown-it 规则

`setup` 在创建实例时获得底层解析器。可以调用 `parser.use(plugin, options)`，也可以修改它的渲染规则。下面让以 `http://` 或 `https://` 开头的链接在新窗口打开。

```ts
import { createMarkdown } from "markdown-it-docu-press";

const md = createMarkdown({
  setup(parser) {
    parser.renderer.rules.link_open = (tokens, index, options, _env, renderer) => {
      const token = tokens[index]!;
      const href = token.attrGet("href");
      if (typeof href === "string" && /^https?:\/\//i.test(href)) {
        token.attrSet("target", "_blank");
        token.attrSet("rel", "noopener noreferrer");
      }
      return renderer.renderToken(tokens, index, options);
    };
  },
});

console.log(md.renderInline("[示例](https://example.org)"));
```

注册 `setup` 后，引擎默认在每次流式刷新时解析全文，防抖仍然生效。目录、脚注和跨段编号通常依赖整篇文档。像上例这样只依赖当前链接的规则，可以在确认输出一致后启用[增量模式](/engine/stream)。

::: warning 自定义 HTML 的边界
组件、围栏和插件返回的字符串会直接作为 HTML 使用。标题、元数据、代码等原文都要先转义。写入链接时还要检查协议。对不可信输入保持原始 HTML 关闭，必要时在写入页面前净化最终结果。
:::

## 给正文加上主题

在正文容器上加 `dp-markdown`，再导入引擎的 CSS。完整示例见[给正文加上主题](/engine/styles#给正文加上主题)。

## 使用自己的 CSS 类名

`classes` 可为标题、段落、链接和代码等元素追加类名。详见[类名映射示例](/engine/styles#使用自己的-css-类名)。

<script defer src="/engine-guide.js"></script>
