---
title: YAML 配置
description: 配置 DocuPress 站点信息、导航、侧栏、首页按钮和文章元数据，了解页面覆盖规则及静态站点与便携模式的路径差异。
---

把多篇文档共用的内容放在 `docs/.docupress/.config.yaml` 的 `app` 下，把单页标题和描述写在 Markdown 文件开头。两处配置都可以省略。已有文章以 `# 标题` 开头时，可以直接保留该标题。

## 先配置一个站点 {#全局配置}

假设 `docs/` 下有 `index.md`、`what.md`、`started.md` 和 `yaml.md`。把下面的内容保存为 `docs/.docupress/.config.yaml`，三篇文章就能共用一份侧栏。

```yaml
app:
  name: DocuPress
  lang: zh-CN
  siteUrl: https://docs.example.org
  description: 用 Markdown 编写和发布静态文档
  slogan: 写一次，在线阅读或随身携带
  favicon: /favicon.ico
  keywords: DocuPress, Markdown, 静态文档
  author: DocuPress 文档组
  host: "127.0.0.1"
  port: 5210
  public: /public
  base: /
  cleanUrls: false
  operates:
    - name: 首页
      link: /
    - name: 快速开始
      link: /started
    - name: theme
    - name: github
      link: https://github.com/mojiexuan/docupress
      blank: true
  menu:
    label: 菜单
  outline:
    label: 页面导航
  sidebar:
    - name: 简介
      items:
        - name: 什么是 DocuPress？
          link: /what
        - name: 快速开始
          link: /started
    - name: 参考
      items:
        - name: YAML 配置
          link: /yaml
```

发布时把 `siteUrl` 换成实际网站地址，尚未确定域名时可省略。将下面的内容写入 `docs/started.md`。页面上的主标题是“快速开始”，侧栏自动选中当前文章。文章底部的上一篇指向 `/what`，下一篇跨组指向 `/yaml`。

```markdown
---
title: 快速开始
description: 从第一份 Markdown 文件开始，生成可以发布的文档。
time: "2026-06-18"
---

## 准备文件

先在文档目录中创建首页。
```

## 配置优先级

站点文件以 `app:` 开头。页面配置直接写字段名，放在文件起始的两行 `---` 之间，这段内容也叫 Front Matter。开始分隔符前不要插入空行。缺少结束分隔符时，解析器会把整段当作正文。

| 内容 | 取值顺序，从高到低 |
| --- | --- |
| 文章标题 | 页面 `title` → 正文一级标题 → 文件名 |
| 文章摘要 | 页面 `description` → 正文首段 → 站点描述 |
| 作者、导航等共享数据 | 当前页面的 Front Matter → 站点 `app` → 内置默认值 |
| 构建模式、部署前缀、链接后缀 | 调用时传入的选项 → 站点 `app` → 内置默认值 |
| 文档根目录 | 命令中的目录参数或程序调用的第一个参数 |

合并只处理第一层字段。给某篇文章单独设置 `sidebar` 会替换整份侧栏。要让其他文章的导航保持不变，在它们的 Front Matter 中省略 `sidebar` 即可。`operates`、`menu` 和 `outline` 也遵循同一规则。

::: tip YAML 书写
用空格缩进，列表每一项前写 `-`。日期、含有 `: ` 或 `#` 的文本建议加引号，例如 `time: "2026-06-18"`。端口用数字，布尔值使用不带引号的 `true` 和 `false`。
:::

## 站点信息与页面元数据 {#页面配置}

以下字段在站点文件中写在 `app` 下，在页面顶部直接写。默认主题会把站点名称和图标用在每一页的页头。

| 字段 | 类型 | 默认值或作用 |
| --- | --- | --- |
| `name` | 字符串 | 默认 `DocuPress`。用于页头、`application-name` 元数据和浏览器标签页标题 |
| `lang` | 字符串 | 默认 `zh-CN`。指定 HTML 文档和结构化数据的语言，例如 `en-US` |
| `favicon` | 字符串 | 默认 `/favicon.ico`。用于浏览器图标、页头标志和首页主图 |
| `description` | 字符串 | 写入 `description` 元数据，也显示在首页标题下方 |
| `slogan` | 字符串 | 首页标语，位于介绍文字和按钮之间 |
| `keywords` | 字符串 | 写入 `keywords` 元数据。多个关键词用一个字符串表示 |
| `author` | 字符串 | 写入 `author` 元数据，可在自定义主题中读取 |
| `time` | 字符串 | 写入 `revised` 元数据和文章底部的更新时间，默认使用读取配置时的本地日期。只有页面显式填写的有效日期才用于 `lastmod` 和 `dateModified` |
| `noindex` | 布尔值 | 默认 `false`。设为 `true` 时标记页面不参与索引，从站点地图和 `llms.txt` 中排除，并跳过对应的 `.md` 文件。HTML 仍可访问，正文仍可复制 |

`title` 是页面字段。首页把它放在主视觉区域，文章页用它生成一级标题。填了 `title` 后，正文通常从二级标题开始。默认主题的 `<title>` 在首页显示站点名，在文章页显示“文章标题 · 站点名”。例如上面的文章在浏览器标签页中显示“快速开始 · DocuPress”。如果文章标题与站点名相同，只显示一次。

## 构建、路径与本地服务

下面这些设置在构建或启动服务时读取，请写在站点文件的 `app` 下。单篇文章的 Front Matter 无法改变站点的输出模式或监听地址。

| 字段 | 类型 | 默认值 | 用途 |
| --- | --- | --- | --- |
| `mode` | 字符串 | `static` | 可取 `static` 或 `portable`，供未显式指定模式的程序调用使用 |
| `siteUrl` | 字符串 | 未设置 | 网站源地址，如 `https://docs.example.org`，只接受 HTTP 或 HTTPS。静态模式下用于生成规范网址和 `sitemap.xml` |
| `base` | 字符串 | `/` | 静态站点的部署前缀，例如 `/manual/`。不要填写域名、查询参数或锚点 |
| `cleanUrls` | 布尔值 | `false` | 开启后静态站点的页面链接省略 `.html`。文件仍以 `.html` 输出 |
| `geo` | 布尔值 | `true` | 静态模式自动生成 `llms.txt`、各页的 `.md` 和 HTML 中指向它们的链接。关闭后仍可在文章页复制 Markdown |
| `public` | 字符串 | `/public` | 相对于文档根目录的公共资源目录，内容复制到输出根目录 |
| `autoSidebar` | 布尔值 | 未开启 | 脚手架模板设为 `true`，按相对目录和文件名生成侧栏。手写 `sidebar` 优先，`sidebar: []` 隐藏侧栏 |
| `host` | 字符串 | `0.0.0.0` | 开发和预览服务器的监听地址。只供本机使用时可设为 `127.0.0.1` |
| `port` | 数字 | `3000` | 开发和预览服务器的端口。上面的示例显式使用 `5210` |
| `docs` | 字符串 | `/docs` | 为旧配置保留的数据字段。改变输入目录时请修改命令或 API 的目录参数 |

启用 `autoSidebar` 后，根目录的文章归入“文档”分组，子目录按相对路径分组。首页未设置 `actions` 时，会自动显示指向第一篇文章的“开始阅读”按钮。设置 `actions: []` 可隐藏按钮。

脚手架的 `npm run build` 和 `npm run build:portable` 分别执行下面两条命令。

```sh
docupress build docs
docupress build docs --mode portable
```

第一条命令明确选择静态模式，第二条选择便携模式。两者都写入 `docs/.docupress/dist/`。使用 [JavaScript API](/guide/api) 的 `build("docs")` 时，未传入的 `mode` 会读取 `app.mode`。

假设在 `docs/guide/theme.md` 中用 `/started#build` 链接到快速开始的[构建并查看](/started#build)一节。不同配置会生成以下地址。

| 输出条件 | 页面中的实际链接 |
| --- | --- |
| 静态站点，默认配置 | `/started.html#build` |
| 静态站点，`base: /manual/` | `/manual/started.html#build` |
| 另设 `cleanUrls: true` | `/manual/started#build` |
| 便携模式 | `../started.html#build` |

便携模式忽略 `base` 和 `cleanUrls`。静态模式下，仅当托管服务可以把无后缀请求映射到 HTML 文件时才开启 `cleanUrls`。内部链接推荐统一写源路由，让 DocuPress 处理前缀和后缀。部署细节见[构建与部署](/guide/deploy)。

`host` 与 `port` 只控制本地服务。公开网址由 `siteUrl`、`base` 和 `cleanUrls` 一起确定。站点地图、`robots.txt` 和 Markdown 文件的配置示例见 [SEO 与 GEO](/guide/seo)。

例如，把图标放在 `docs/public/brand/logo.svg`，配置中写 `favicon: /brand/logo.svg`。也可以用 `docs/public/favicon.ico` 覆盖内置图标。公共目录必须位于文档根目录内，不能指向文档根目录本身或 `.docupress`。更多示例见[目录结构](/guide/structure)。

## 页头操作

`operates` 是按显示顺序排列的数组。每项可以设置 `name`、`link`、`blank` 和 `list`。默认包含首页、语言图标、主题切换和 GitHub 图标。设为 `[]` 会清空这些操作。

| 字段 | 写法与效果 |
| --- | --- |
| `name` | 普通文字直接显示。`theme` 生成明暗切换控件，`github` 和 `lang` 分别生成对应图标 |
| `link` | 站内路径或外部地址。给 `github` 指定项目地址，给 `theme` 留空 |
| `blank` | 布尔值，默认在当前标签页打开。设为 `true` 时链接使用新标签页 |
| `list` | 子菜单数组。每项用 `name` 指定文字、`link` 指定地址，`blank: true` 在新标签页打开。也兼容 `path` 和语言代码 `value` |

下面的“写作”菜单有两个入口。电脑上点击或用键盘展开，手机上先打开右上角菜单。按 Esc 关闭。

```yaml
app:
  operates:
    - name: 写作
      list:
        - name: Markdown 扩展
          link: /markdown
        - name: 代码高亮与分组
          link: /writing/code
    - name: lang
    - name: theme
```

## 多语言站点 {#locales}

先写好每种语言的 Markdown。比如 `docs/index.md` 和 `docs/en/index.md` 是两种语言的首页，`docs/started.md` 和 `docs/en/started.md` 是同一篇文章。把以下配置放进 `docs/.docupress/.config.yaml`，运行原有的构建命令即可。

```yaml
app:
  name: DocuPress
  lang: zh-CN
  autoSidebar: true
  locales:
    - lang: zh-CN
      label: 简体中文
      path: /
    - lang: en
      label: English
      path: /en/
      description: Documentation in English
  operates:
    - name: lang
    - name: theme
```

`path` 是语言目录，独立于部署前缀 `base`。语言菜单优先切换到同一篇文章，缺少译文时回到对应语言首页。请在正文中明确写出目标语言路径，例如 `[Quick start](/en/started)`。静态站点会为同一文章的各语种生成 `hreflang`，便携版用相对路径切换页面。

每个语言项还能覆盖 `name`、`sidebar`、`operates`、`outline` 和 `menu`。内置界面文案支持简体中文和英语，其他语言默认采用英语。需要单独链接到其他站点时，也可以只配置 `name: lang` 和 `list`，每项写 `name`、`value`（例如 `en`）和 `path`。

## 文章侧栏与页面导航

`sidebar` 管理跨文章导航，`outline` 管理当前文章的标题目录。两者可以分别配置。默认主题会随正文滚动高亮当前章节，并将目录左侧的指示条移到对应标题。手机上点开“本页内容”也能看到当前阅读位置。

| 字段 | 用途 |
| --- | --- |
| `menu.label` | 窄屏下打开文章侧栏的按钮文字，默认“菜单” |
| `outline.label` | 标题目录和窄屏导航按钮的文字，默认“页面导航”。设为空字符串时默认主题不输出目录面板 |
| `sidebar[].name` | 分组标题，例如“写作” |
| `sidebar[].items` | 当前分组中的文章数组，按书写顺序显示 |
| `sidebar[].items[].name` | 文章链接文字，也用于上一页和下一页 |
| `sidebar[].items[].link` | 文章路由。建议使用以 `/` 开头、不带查询参数和片段的路径 |

DocuPress 把各组的 `items` 依次排成一个列表，再用解析后的链接匹配当前页。第一篇只有下一页，最后一篇只有上一页。当前页不在列表中时不会生成上下篇链接。单页设置 `sidebar: []` 可清空继承的条目。

下面是一份独立的文章配置。复制到 `docs/yaml.md` 时，当前页会被选中，下一篇是“Markdown 扩展”。

```markdown
---
title: YAML 配置
sidebar:
  - name: 简介
    items:
      - name: 什么是 DocuPress？
        link: /what
      - name: 快速开始
        link: /started
      - name: YAML 配置
        link: /yaml
  - name: 写作
    items:
      - name: Markdown 扩展
        link: /markdown
  - name: API 参考
    items:
      - name: Markdown 引擎
        link: /markdown-it-docu-press
---

## 全局配置

在站点文件中定义多篇文档共用的内容。
```

## 首页与页脚 {#示例}

根目录的 `index.md` 使用首页布局。可以同时配置按钮、特性和页脚，还可以在 Front Matter 下面继续写 Markdown。嵌套目录中的 `index.md` 使用文章布局。

```markdown
---
title: DocuPress
description: 为你的项目写一份可在线发布、可离线携带的文档。
slogan: 从第一个 Markdown 文件开始
actions:
  - name: 快速开始
    link: /started
  - name: 查看源码
    link: https://github.com/mojiexuan/docupress
    blank: true
features:
  - icon: "📖"
    name: 编写文档
    details: 用侧栏组织章节，用标题生成页内目录。
    link: /yaml
  - icon: "📦"
    name: 携带文档
    details: 把便携构建的整个输出目录复制到本地。
    link: /guide/deploy#portable
    blank: true
footer:
  - name: DocuPress
    link: /
  - name: 使用说明
    link: /what
    icon: /favicon.ico
---

## 继续阅读

了解 [Markdown 扩展](/markdown) 和 [主题定制](/guide/theme)。
```

| 字段 | 每项的字段与用途 |
| --- | --- |
| `actions` | `name` 是按钮文字，`link` 是目标地址，`blank` 控制是否新开标签页。第一个按钮使用主色 |
| `features` | `name` 是卡片标题，`details` 是说明，`icon` 是文字或表情符号。可选的 `link` 让卡片成为链接，`blank: true` 让链接在新标签页打开 |
| `footer` | `name` 是页脚文字，`link` 可省略。`icon` 是图片路径，也兼容 `image`。同时提供时优先使用 `icon` |

本站首页的入口卡片使用默认主题的 `features`。省略 `link` 时，卡片只展示内容。首页按钮和卡片下方的 Markdown 与文章正文使用同一套默认样式。

文章页也可以配置 `footer`，它会显示在文章导航之后。页脚链接默认在新标签页打开。

## 从旧配置迁移

- 把原先传给实例的站点信息放入 `docs/.docupress/.config.yaml` 的 `app` 下，单页配置仍放在 Markdown 顶部。
- 把首页标语 `tagline` 改成 `slogan`。侧栏分组和文章的 `text` 都改成 `name`，`items` 与 `link` 保持原有结构。
- 保留已有的 `/what`、`/started` 等源路由。无需在每个链接前添加部署目录，也无需手动把链接改成 `.html`。
