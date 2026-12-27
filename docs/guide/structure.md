---
title: 目录、链接与资源
description: 以 DocuPress 官方文档为例，了解页面路由、相对链接、公共文件和共享资源。
---

本站把文档放在仓库根目录的 `docs/`。导航、侧栏和链接都引用源页面的路径。切换构建模式时，同一段正文可以生成适用于 Web 和本地磁盘的两套地址。

## 一个真实的目录

下面是本套文档中的部分文件，省略了其他章节和构建产物。

~~~text
docs/
├── .docupress/
│   ├── .config.yaml
│   └── playground.js
├── public/
│   ├── engine-guide.js
│   └── playground.js
├── index.md
├── started.md
├── markdown.md
├── guide/
│   ├── structure.md
│   └── deploy.md
└── engine/
    ├── stream.md
    └── playground.md
~~~

- 根目录的 `index.md` 使用首页布局。`guide/index.md` 仍是文章，生成 `guide/index.html`。
- 源目录内以 `.md` 结尾的普通文件会生成页面。隐藏目录、隐藏文件、`node_modules` 和公共目录不参与文章扫描。
- `.docupress/.config.yaml` 负责全站配置。页面顶部的 Front Matter 覆盖同名字段。配置数组会整体替换，详见 [YAML 配置](/yaml)。
- 新项目和本站直接使用默认主题。要[覆盖样式](/guide/theme)，可自行创建 `.docupress/theme.css`。示例中的 `playground.js` 和 `engine-guide.js` 用于本站的引擎演示和指南，新项目无需添加。
- 新项目的 `app.autoSidebar` 默认开启，按相对目录分组，以文件名作为链接文字。手写 `app.sidebar` 后只显示指定条目。未列入侧栏的文章仍会生成页面。

## 链接写法 {#links}

从本页链接到同级文章、根目录文章和特定小节，可以分别写成下面三种形式。

~~~md
[部署指南](./deploy.md)
[快速开始](/started)
[制作便携版](/guide/deploy#portable)
~~~

实际链接为 [部署指南](./deploy.md)、[快速开始](/started) 和 [制作便携版](/guide/deploy#portable)。建议给需要长期分享的标题设置显式 ID，这样改标题后旧书签仍可用。

~~~md
## 制作便携版 {#portable}
~~~

从 `guide/structure.md` 出发，各种链接在输出中的区别如下。表中静态模式使用 `base: /manual/` 且关闭 `cleanUrls`。

| 源地址 | 静态模式 | 便携模式 |
| --- | --- | --- |
| `/` | `/manual/` | `../index.html` |
| `/started` | `/manual/started.html` | `../started.html` |
| `./deploy.md#portable` | `/manual/guide/deploy.html#portable` | `./deploy.html#portable` |
| `/favicon.ico` | `/manual/favicon.ico` | `../favicon.ico` |
| `#links` | `#links` | `#links` |

链接中的查询参数和片段会保留。只有被扫描到的页面才能按路由映射到 HTML。把文件改名后，记得同步修改正文、导航和侧栏中的链接。

## 公共资源

要在所有页面使用同一张图，把它放在 `docs/public/` 下。该目录里的文件直接复制到输出根目录，源地址里省略 `public`。例如 `docs/public/logo.svg` 的源地址是 `/logo.svg`。本站的浏览器标签、导航和首页共用 DocuPress 内置的 `/favicon.ico`。

~~~md
![DocuPress 标志 =68x68](/favicon.ico)
~~~

![DocuPress 标志 =68x68](/favicon.ico)

也可以把单篇文章专用的资源放在 Markdown 旁边，例如 `guide/flow.svg`，再从同目录文章中引用 `![构建流程](./flow.svg)`。自动随文复制的文件类型包括

- 图片 `avif`、`bmp`、`gif`、`ico`、`jpg`、`jpeg`、`png`、`svg`、`webp`、`apng`。
- 音视频 `mp3`、`mp4`、`ogg`、`wav`、`webm`，以及 PDF。

可下载的示例源码、字体或其他格式请放进 `public/`。自定义样式会输出在 `assets/`，所以从 `.docupress/theme.css` 引用上面的标志时应写 `url("../logo.svg")`。

::: warning 发布范围
公共目录中的文件会原样交给读者。请把私有资料、环境变量文件、令牌和构建脚本放在公共目录之外。也要避免公开资源和文章输出文件同名。
:::

## 内嵌 HTML

DocuPress 允许作者嵌入 HTML。例如下面的链接在便携模式下同样会指向本地文章。

~~~html
<a href="/engine/playground">体验增量渲染</a>
~~~

HTML 标签里的 `href`、`src`、`poster` 和 `action` 会根据当前页转换。代码示例、脚本内容和 CSS 字符串不参与页面路由转换。主题组件中生成站内链接时，请调用 [context.resolveUrl](/guide/theme)。
