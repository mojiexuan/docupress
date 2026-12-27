---
title: 迁移到 DocuPress 2.2.1
description: 从带 Nunjucks 模板的旧 DocuPress 工程迁移，保留页面地址、Markdown 示例和站点资源。
---

DocuPress 2.2.1 在构建时用 TypeScript 组件生成完整的 HTML 页面。升级时可以保留 Markdown 文件和页面地址，把原有 Nunjucks 模板中的导航、布局和样式迁移到站点配置与主题中。构建完成后即可静态部署，也可以生成便携版。

## 从 2.0.0 或 2.2.0 升级 {#from-2}

可以保留原有文章、站点配置和构建命令。在项目根目录运行以下命令，升级 `create-docu` 并重新构建站点。

```bash
npm install -D create-docu@^2.2.1 --include=optional
npm run build
```

从 2.2.0 起，DocuPress 默认使用[渲染引擎主题](/engine/styles)，静态构建会为公开页面生成 Markdown 和 `llms.txt`，有关配置见 [SEO 与 GEO](/guide/seo)。如果从 2.0.0 升级且定制过正文样式，请检查 `docs/.docupress/theme.css` 中的选择器。覆盖样式仍会最后加载。

升级到 2.2.1 后，[代码块的复制按钮](/writing/code#name)会在复制成功时显示对勾，无需修改 Markdown。

## 识别旧工程

如果使用 `create-docu@0.0.4` 创建过项目，旧工程会带有自己的服务、模板与渲染源码。先运行 `npm create docu@latest my-docs` 创建新项目，将 `src/docs/` 下的文章复制到 `my-docs/docs/`，把 `src/public/` 复制到 `my-docs/docs/public/`，再将 `src/.config.yaml` 中的站点字段迁入 `my-docs/docs/.docupress/.config.yaml`。保留新项目的 `package.json`，进入 `my-docs` 执行 `npm run build` 验证迁移。旧项目中的模板可按下表逐项迁移。

如果项目用 `index.js` 启动服务，并在 `views/` 中维护 `.njk` 模板，请先备份文章、配置、模板和静态资源。按[快速开始](/started)安装 2.2.1 命令行工具，在新目录中完成迁移，确认页面和链接正常后再切换站点。

| 旧项目内容 | 在新站中如何处理 |
| --- | --- |
| `docs/*.md` | 保留原文件名和相对目录，检查页首配置与链接 |
| 首页 `views/index.njk` | 将按钮、特性和页脚放进 `docs/index.md` 的 Front Matter |
| 文章 `views/article.njk` | 先用默认文章布局，定制内容移到 `article` 主题组件 |
| `views/layouts` | 按职责替换 `layout`、`head`、`header`、`sidebar`、`outline` 等组件 |
| `views/css`、`views/js` | 覆盖样式放进 `.docupress/theme.css`，公开脚本放进 `public/`，在需要的页面加载 |
| `index.js` 中的模板渲染与服务 | 使用静态构建，需要程序控制时调用 [build](/guide/api) |
| 项目根目录的 `dist/` | 发布目录改为 `docs/.docupress/dist/` |

旧模板中的变量和循环需要用 [TypeScript 主题组件](/guide/theme)表达。正文 `page.content` 已经是 HTML，插入普通文本和属性时请使用 `escapeHtml`。

## 对齐站点配置

把全站字段放进 `docs/.docupress/.config.yaml` 的 `app` 下。首页使用 `slogan`，侧栏条目使用 `name` 和 `link`。旧页面头部若还定义整份 `sidebar`，它会覆盖新站的全局侧栏。需要共用导航时，删除这些重复定义。

旧文档中同一标题可能同时存在于 Front Matter 和正文。默认主题根据 `title` 输出一级标题，每篇正文从 `##` 开始可以避免重复。

## 保留页面地址

以 DocuPress 官方文档为例，以下六个入口沿用原路由。静态部署时若还要使用不带扩展名的旧书签，需同时检查[服务器的地址映射](/guide/deploy#static)。

| 原路由 | 迁移后 |
| --- | --- |
| `/` | [DocuPress 首页](/) |
| `/what` | [什么是 DocuPress？](/what) |
| `/started` | [快速开始](/started) |
| `/yaml` | [YAML 配置](/yaml) |
| `/markdown` | [Markdown 扩展与示例](/markdown) |
| `/markdown-it-docu-press` | [渲染引擎](/markdown-it-docu-press) |

如果页面拆成多篇文章，可在原文中保留带旧 ID 的锚点和指向新文章的链接。保留旧路由也要检查页内跳转，特别是手写的英文 ID 和同名标题。

## 检查渲染差异

- 只用 DocuPress 写文章时，直接测试[接口](/writing/apidoc)、[图表](/writing/diagrams)和[高亮](/writing/code)的原始标记。站点直接使用完整渲染引擎。
- 在自己的应用里调用 `getInstance`、`parseMd` 或 `renderTemplate` 时，请看[渲染引擎 1.x 迁移说明](/engine/migration)。[`createFullMarkdown()`](/engine/full) 自带站点的写作扩展，独立使用时默认关闭原始 HTML。
- 分别从域名和便携目录打开首页、内页以及深层链接。检查分页、菜单、图片、代码、公式和主题切换。外部图片请在断网前按[便携版检查清单](/guide/deploy#portable)确认。
