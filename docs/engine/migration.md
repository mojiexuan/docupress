---
title: 从 1.x 迁移到 2.2.0
description: 对照旧版 API 替换单例、文档头解析和模板调用，保留原有的文章预览效果。
---

先找出旧项目中负责解析 YAML、生成正文和渲染外层页面的代码。升级后，用独立的引擎实例生成正文，已有应用继续负责页面布局。

要保留站点的写作扩展，使用 [`createFullMarkdown()`](/engine/full)。默认安装已包含下方文章预览所需的 YAML 解析器。

```bash
npm install markdown-it-docu-press@^2.2.0
```

已有 2.x 项目可以保留现有渲染代码。需要[导出文档](/engine/export)时，从 `markdown-it-docu-press/export` 导入 `createExporter`，传入 `{ engine: md }` 即可复用现有渲染规则。

## 从 1.x 迁移 {#migrate}

旧版把单例、YAML、Markdown 和模板渲染放在同一个对象里。下面是旧项目中常见的调用顺序，供查找迁移位置。

```js
// 适用于 1.1.1
import DocuPress from "markdown-it-docu-press";

const docuPress = DocuPress.getInstance(config);
const { data, content } = docuPress.parseYaml(markdown);
const body = await docuPress.parseMd(content, false, data);

docuPress.render("/views/article.njk", { ...data, content: body });
docuPress.renderTemplate("{{ content | safe }}", { ...data, content: body });
```

1.1.1 的第二个参数决定是否添加文章外层结构。只需要正文时可以直接调用 `parseMd(content)`。更早的 1.0.6 将页面配置放在第二个参数，写作 `parseMd(content, data)`。

| 旧调用或行为 | 2.2.0 中的写法 |
| --- | --- |
| `new DocuPress(config)`、`getInstance(config)`、`setConfig(config)` | 用 `await createFullMarkdown(options)` 创建完整实例，或用 `createMarkdown(options)` 创建轻量实例 |
| `docuPress.parseYaml(markdown)` | 从 `/frontmatter` 子入口导入 `parseYaml` |
| `await docuPress.parseMd(content, false, data)` | 完整引擎用 `await md.render(content)`，轻量引擎用 `md.render(content)` |
| `await docuPress.parseMd(content, true, data)` | 用 `await md.renderPage(content)` 生成正文和目录，由应用或站点主题补上标题、页脚和布局 |
| `render(模板路径, 数据)`、`renderTemplate(模板字符串, 数据)` | 应用自行渲染外壳，或使用 DocuPress 的 TypeScript 主题组件 |
| 自动换行、链接识别、排版优化 | 完整引擎默认开启。轻量引擎通过 `markdown.breaks`、`markdown.linkify`、`markdown.typographer` 分别启用 |
| 内置 Shiki、公式、脚注和目录等 | 完整引擎默认启用。轻量引擎按需使用 `markdown.highlight`、`fences` 或 `setup` 注册插件 |
| 原有提示框样式 | 完整引擎沿用 `.custom-container`，轻量引擎使用 `.dp-container[data-type]` 和 `.dp-container-title`。可以通过 `components` 调整结构 |

尤其要检查旧代码中的 `render`。**2.x 的 `md.render("article.njk")` 会把文件名当作 Markdown 文本处理。** 引擎不读取模板文件，也不会解释模板表达式。

## 旧版扩展对照表 {#extensions}

DocuPress 和独立的[完整引擎](/engine/full)都已集成下表的扩展，直接使用 [Markdown 扩展示例](/markdown)即可。只有选择轻量入口并希望自己搭配插件时，才需要按表配置。

| 旧版功能 | 轻量入口 `createMarkdown()` 的用法 |
| --- | --- |
| 表格、删除线、提示框和折叠面板 | 默认支持。内置容器有 `info`、`tip`、`warning`、`danger`、`details` |
| 任务列表、KaTeX 公式 | 安装并注册 `@mdit/plugin-tasklist` 和 `@mdit/plugin-katex`，见[完整示例](/engine/plugins#task-math) |
| 脚注、缩写、定义列表、Emoji | 分别注册 `markdown-it-footnote`、`markdown-it-abbr`、`markdown-it-deflist`、`markdown-it-emoji` |
| 下标、上标、插入和标记文本 | 分别注册 `markdown-it-sub`、`markdown-it-sup`、`markdown-it-ins`、`markdown-it-mark` |
| 标题锚点、目录、自定义属性 | 注册 `markdown-it-anchor`、`markdown-it-toc-done-right`、`markdown-it-attrs`。对外部输入限制允许的属性 |
| 引用提示、注音、剧透 | 分别注册 `@mdit/plugin-alert`、`@mdit/plugin-ruby`、`@mdit/plugin-spoiler` |
| 图片说明、懒加载和尺寸 | 注册 `@mdit/plugin-figure`、`@mdit/plugin-img-lazyload`、`@mdit/plugin-img-size` |
| 代码高亮 | 同步高亮器传给 `markdown.highlight`。使用 Shiki 时可先初始化高亮器，或在 `parse` 和 `renderTokens` 之间处理代码块 |
| PlantUML | 注册 `@mdit/plugin-plantuml`，生成的图片 URL 需要可访问的 PlantUML 服务 |
| 接口文档、ECharts | 用 `setup` 注册[接口文档和图表插件](/engine/plugins)。`/chart` 解析配置，应用负责调用图表库绘制图表 |

独立使用两种入口时默认转义原始 HTML。渲染用户输入和 AI 回复时，请保持 `markdown.html` 关闭。目录和脚注依赖全文。[完整引擎](/engine/full#stream)在流结束后处理全文，轻量引擎的自定义插件也可以[推迟到结束时执行](/engine/stream#defer-plugins)。

## 用轻量入口预览文章 {id="用-2.0-预览文章"}

下面用轻量入口重写一个简单的文章预览。原先的全局标题作为默认值，当前文档可以通过 YAML 覆盖它。浏览器用原生元素组织标题和正文。

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { parseYaml } from "markdown-it-docu-press/frontmatter";

const md = createMarkdown({
  markdown: { breaks: true, linkify: true, typographer: true },
});

function preview(markdown: string, defaultTitle = "使用说明") {
  const { data, content } = parseYaml(markdown);
  const article = document.createElement("article");
  const heading = document.createElement("h1");
  const body = document.createElement("div");

  heading.textContent = typeof data.title === "string" ? data.title : defaultTitle;
  body.innerHTML = md.render(content);
  article.append(heading, body);
  return article;
}

document.body.append(preview("---\ntitle: 安装\n---\n准备好 **Node.js**。"));
```

已有应用可以继续使用自己的模板系统，把正文 HTML 和经过校验的元数据传给模板。若希望构建为完整站点，DocuPress 提供 [TypeScript 主题组件](/guide/theme)来组织页头、正文、目录和页脚。

## 检查升级结果

用同一篇包含链接、单换行、提示框和代码围栏的文档对比新旧页面。正文格式看[实例配置](/engine/basic#config)，外观差异看[样式与主题](/engine/styles)，自定义语法看[组件与规则](/engine/components)。升级整个文档站请看 [DocuPress 迁移指南](/guide/migration)。
