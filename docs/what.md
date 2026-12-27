---
title: 什么是 DocuPress？
description: 了解 DocuPress 的构建过程、默认主题和适用场景，以及独立 Markdown 渲染引擎的用法。
---

DocuPress 是一款对 SEO 友好的静态站点生成器，适合写博客、维护技术文档和整理知识库。写好 Markdown，DocuPress 就能生成带导航、目录和代码高亮的 HTML 页面。你可以部署到静态托管服务，也可以把便携版发给读者，双击首页就能阅读。

DocuPress 在 npm 上的包名是 [create-docu](https://www.npmjs.com/package/create-docu)。运行 `npm create docu@latest my-docs` 创建项目，把 Markdown 放进 `my-docs/docs/`，进入 `my-docs` 运行 `npm run build` 即可生成整站。

这套官方文档就是一个完整的 DocuPress 2.2.1 项目，直接使用[引擎的默认样式](/engine/styles)。你看到的首页按钮、左侧章节顺序和本页大纲，分别来自首页配置、全局配置和正文标题。

> [!tip]
> 想先跑起来？跟着[快速开始](/started)写一篇 DocuPress 使用说明，再断开网络打开它。

## 从 Markdown 到页面

1. **找到文章。** DocuPress 扫描文档目录，为每个 Markdown 文件建立路由。根目录的 `index.md` 使用首页布局。
2. **生成正文。** DocuPress 分离 Front Matter，调用 [`markdown-it-docu-press/full`](/engine/full) 的 `renderPage()` 生成带代码高亮、公式和图表的正文以及标题目录。站内链接按部署方式转换。
3. **套用主题。** DocuPress 用 TypeScript 编写的主题组件把正文、导航和页面信息组合成 HTML。默认主题的阅读布局借鉴了 [VitePress](https://vitepress.dev/zh/){target="_blank"}。
4. **写入文件。** 构建器把页面、共享样式、交互脚本和公开资源写入 `docs/.docupress/dist/`，供静态托管或本地浏览。

::: details 查看本页的来源
本页来自 `docs/what.md`。标题来自文件开头的 `title`，章节导航来自 `docs/.docupress/.config.yaml` 的 `app.sidebar`。在页尾点击“下一页”就会打开侧栏中紧跟本页的文章。
:::

## 较少的 JavaScript {#较少的javascript}

打开普通文章时，浏览器收到的 HTML 已包含正文、目录和代码着色。即使禁用脚本，文章仍能阅读，站内链接仍可访问。页面描述、作者和关键词也写进了 HTML，方便搜索引擎读取。

默认主题用一小段脚本管理浅色与深色模式、手机菜单、页面导航和文章复制。点击本页右上角的“复制 MD”，可以拿到标题和 Markdown 正文，省去开头的 YAML 配置。便携版也支持这项操作。

ECharts 在构建阶段生成 SVG，浏览器无需再加载图表库。本站的[交互体验](/engine/playground)和[多轮对话](/engine/chat)在浏览器中运行轻量引擎。

## 使用场景

| 要完成的工作 | 从这里开始 |
| --- | --- |
| 给项目写上手指南或维护知识库 | [整理目录、链接和资源](/guide/structure) |
| 把博客、档案或产品手册交给离线用户 | [制作便携文档](/guide/deploy#portable) |
| 生成站点地图或为 AI 助手提供 Markdown 文档 | [配置 SEO 与 GEO](/guide/seo) |
| 把请求参数、返回值和 JSON 放在同一页 | [渲染接口文档](/writing/apidoc) |
| 给技术文章配上图表、公式或时序图 | [查看图表与公式](/writing/diagrams) |
| 让文档站沿用产品的颜色与导航 | [定制主题](/guide/theme) |

## markdown-it-docu-press

如果应用已有页面布局，可以单独使用 [markdown-it-docu-press](/markdown-it-docu-press)。要保留本站的写作扩展，使用[完整渲染](/engine/full)。只需要同步生成基础 HTML 或 Token 时，使用下面的轻量入口。两种入口都支持浏览器和 Node.js。

~~~ts
import { createMarkdown } from "markdown-it-docu-press";

const md = createMarkdown();
const html = md.renderInline("阅读 **DocuPress** 文档");
// 阅读 <strong>DocuPress</strong> 文档
~~~

同一个实例还可以为每条 AI 回复创建独立的流。查看[增量渲染](/engine/stream)了解防抖、补丁和 DOM 更新的边界。
