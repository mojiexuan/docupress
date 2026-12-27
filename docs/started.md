---
title: 快速开始
description: 用两篇 Markdown 创建 DocuPress 文档站，再构建为可静态部署或离线打开的 HTML。
---

用 `npm create docu@latest` 创建 DocuPress 2.2.0 项目，把 Markdown 文件放进 `docs/`，运行 `npm run build` 即可生成静态网站。

## 安装

### 前置条件

安装 [Node.js](https://nodejs.org/zh-cn/download) 22.12 或更高版本。准备一个终端和一个能编辑 Markdown 的文本编辑器。

### 创建项目 {#安装向导}

在终端运行下面两行命令。可以将 `my-docs` 换成想用的目录名，省略时会提示输入。请使用新目录或空目录。

~~~bash
npm create docu@latest my-docs
cd my-docs
~~~

DocuPress 的 npm 包名是 [create-docu](https://www.npmjs.com/package/create-docu)。创建时会自动安装构建器、默认主题和完整渲染引擎。项目中已经有首页和两篇示例文章，可直接替换。

### 添加文章并构建

新建 `docs/更新日志.md`，写入下面这段内容。不需要为每个文件注册路由。

~~~md
# 更新日志

今天发布了第一份 **DocuPress** 手册。
~~~

这篇文章没有写 YAML 配置。DocuPress 会用正文一级标题“更新日志”作为文章标题，提取首段作为摘要。省略一级标题时，会使用文件名。

回到项目根目录，运行一条命令。

~~~bash
npm run build
~~~

站点在 `docs/.docupress/dist/`。里面有 `index.html` 和 `更新日志.html`，点首页的“开始阅读”即可从侧栏找到文章。把输出目录里的所有内容上传到静态托管服务。想双击本地 HTML 查看时，请改用 [便携构建](#build)。

准备正式发布时，在 `docs/.docupress/.config.yaml` 的 `app` 下填写 `siteUrl`，例如 `https://docs.example.org`。重新构建后会生成规范网址和站点地图。默认发布的 `llms.txt` 和各页的 Markdown 文件不依赖域名，详见 [SEO 与 GEO](/guide/seo)。

写作时可用 `npm run dev` 边改边看。下次在新电脑上安装项目依赖时，请保留完整渲染所需的可选依赖。如果曾设置 `omit=optional`，请在项目里运行 `npm install --include=dev --include=optional`。

已有使用 Nunjucks 模板的站点？请先阅读[迁移到 DocuPress 2.2.0](/guide/migration)，了解如何保留文章、导航和旧链接。

## 目录结构

项目根目录的 `package.json` 定义构建命令，`docs/.docupress/.config.yaml` 保存站点配置。新项目与本站使用同一套默认主题，文章和首页的 Markdown 会自动排版。需要[自定义样式](/guide/theme)时，再创建 `docs/.docupress/theme.css`。

下面用一个两页的小站说明如何替换模板内容。保留配置文件，将示例文章换成自己的文件即可。

~~~text
docs/
├── index.md
└── guide/
    └── intro.md
~~~

### 编写首页

将下面的内容保存到 `docs/index.md`。开头和结尾的三条短横线是 YAML Front Matter 的边界。标题、说明和按钮都会直接出现在首页上。

~~~md
---
title: DocuPress
description: 用 Markdown 构建文档站
slogan: 从第一篇文档开始。
actions:
  - name: 阅读指南
    link: /guide/intro
features:
  - name: 离线阅读
    details: 复制整个输出目录，双击首页即可阅读。
---
~~~

### 写第一篇文章

将下面的内容保存到 `docs/guide/intro.md`。`title` 会生成文章的一级标题，正文从二级标题开始即可。

~~~md
---
title: 欢迎使用 DocuPress
description: 查看站点的第一篇文章。
---

## 第一篇文档

DocuPress 能把 **Markdown** 构建成 HTML。

::: tip 试一试
点击下方链接，回到刚才写好的首页。
:::

[返回首页](/)
~~~

文中的提示容器实际显示为

::: tip 试一试
点击下方链接，回到刚才写好的首页。
:::

[返回首页](/)

## 构建并查看 {#build}

在项目根目录选择一种构建方式。如果想在本机马上看到结果，使用便携模式。

~~~bash
npm run build:portable
~~~

打开 `docs/.docupress/dist/index.html`，点击“阅读指南”。浏览器应当跳转到 `guide/intro.html`。点击文章右上角的“复制 MD”，粘贴到文本编辑器里。第一行是 `# 欢迎使用 DocuPress`，后面是 Markdown 正文，开头的 YAML 配置已省略。静态站也支持同样的操作。

点击“返回首页”，即使地址栏以 `file:///` 开头也可以正常往返。

准备把站点部署到 Web 服务器时，使用默认构建。

~~~bash
npm run build
~~~

将 `docs/.docupress/dist/` 里的内容发布到静态托管服务。若站点挂在子目录下，先按[部署指南](/guide/deploy)设置 `base`。

::: warning 同一个输出目录
每次成功构建都会替换上一次的输出。想同时保留两种版本，先把第一份复制到文档目录之外。请在源文件中修改内容，直接编辑输出的 HTML 会在下次构建时丢失。
:::

## 加入侧栏

新项目开启 `app.autoSidebar`。文件夹自动形成分组，文件名成为侧栏标题。要自定义分组、标题或顺序，将 `docs/.docupress/.config.yaml` 改成下面的配置并重新构建。文章左侧会出现“指南”分组，侧栏顺序也决定了上一篇和下一篇。

~~~yaml
app:
  name: DocuPress
  sidebar:
    - name: 指南
      items:
        - name: 欢迎使用 DocuPress
          link: /guide/intro
~~~

下一步可以[整理项目结构](/guide/structure)，或直接查阅 [YAML 配置](/yaml)添加站点图标、顶栏链接和首页页脚。

## 已有 Markdown 目录

已有 `docs/` 和 `docs/index.md` 时也可以直接构建。将 [create-docu 安装为项目依赖](/guide/api#install)，把以下两条命令分别写入 `package.json` 的 `scripts.build` 和 `scripts.build:portable`。如果已经用 `npm install -g create-docu@2 --include=optional` 安装了全局工具，也可以直接在终端执行其中一条。

~~~bash
docupress build docs
docupress build docs --mode portable
~~~
