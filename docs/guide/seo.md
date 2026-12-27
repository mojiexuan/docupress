---
title: SEO 与 GEO
description: 为静态文档配置规范网址和站点地图，发布 llms.txt 与 Markdown 文件，控制哪些页面参与索引。
---

为搜索引擎优化文档（SEO）时，可以先检查每页的标题和摘要，再填写网站地址，生成站点地图。DocuPress 也为生成式引擎优化（GEO）提供 Markdown 文件，支持这类文件的阅读工具和 AI 助手可以通过 `llms.txt` 找到文章。

## 配置网站地址 {#site-url}

假设文档发布在 `https://example.org/manual/`。在 `docs/.docupress/.config.yaml` 的 `app` 下加入以下配置，再按[部署指南](/guide/deploy#static)构建并上传站点。

~~~yaml
app:
  name: 产品手册
  lang: zh-CN
  siteUrl: https://example.org
  base: /manual/
  cleanUrls: false
~~~

`siteUrl` 只接受以 `http://` 或 `https://` 开头的网站源地址，可以带端口。请勿附加路径、查询参数或锚点。子目录写在 `base` 中。部署在域名根目录时省略 `base` 或设为 `/`。

以 `docs/guide/install.md` 为例，默认主题会在 HTML 的 `<head>` 中用 `rel="canonical"` 标明规范网址。站点地图 `sitemap.xml` 使用相同的网址。

| 配置 | 首页 | 安装指南 |
| --- | --- | --- |
| `cleanUrls: false` | `https://example.org/manual/` | `https://example.org/manual/guide/install.html` |
| `cleanUrls: true` | `https://example.org/manual/` | `https://example.org/manual/guide/install` |

只有在托管服务支持无后缀网址时才开启 `cleanUrls`。未配置 `siteUrl` 时，构建器省略规范网址和站点地图，仍可生成下文的 [Markdown 文件](#geo)。

### 让爬虫找到站点地图

部署在域名根目录时，静态构建会生成 `robots.txt`。配置 `siteUrl` 后，文件中会包含站点地图的地址。如果已有抓取规则，把自己的文件放在 `docs/public/robots.txt`，构建器会优先使用它。

部署在 `/manual/` 时，请在域名根目录的 `https://example.org/robots.txt` 中添加下列内容。保留该域名下其他站点已有的规则。

~~~text
Sitemap: https://example.org/manual/sitemap.xml
~~~

## 编写文章信息 {#metadata}

将以下内容保存为 `docs/guide/install.md`。用 `time` 记录这篇文章的实际更新日期。

~~~md
---
title: 安装指南
description: 安装桌面客户端并导入已有配置。
time: "2026-06-18"
---

## 安装客户端

下载对应系统的安装包，打开后按提示完成安装。
~~~

浏览器标签页显示“安装指南 · 产品手册”，首页显示“产品手册”。没有写 `title` 时，DocuPress 先查找正文一级标题，再用文件名。省略 `description` 时会尝试从正文首段提取摘要，最多保留 160 个字符。

默认主题还会输出 Open Graph 和 Twitter Card 分享信息，以及 JSON-LD 结构化数据。首页类型为 `WebSite`，文章类型为 `TechArticle`。

只有在页面 Front Matter 中明确写入有效的 `time`，站点地图的 `lastmod` 和结构化数据的 `dateModified` 才会记录该日期。可填 `"2026-06-18"` 或带时区的 `"2026-06-18T14:30:00+08:00"`。全站日期和构建日期都不会用作这两个字段的默认值。

## 发布 Markdown 文件 {#geo}

DocuPress 默认在静态构建时生成以下文件。以同一个 `/manual/` 站点为例，发布后可以直接检查这些地址。

| 站内地址 | 内容 |
| --- | --- |
| `/manual/llms.txt` | 站点简介和指向各页 Markdown 的链接 |
| `/manual/index.md` | 首页的 Markdown 版本 |
| `/manual/guide/install.md` | 安装指南的标题和正文，省去 YAML Front Matter |

配置 `siteUrl` 后，生成的 Markdown 文件末尾还会附上原文链接。`docs/public/` 中的同名文件优先，例如可以放入自己维护的 `llms.txt` 或 `sitemap.xml`。自定义文件需要自行同步页面变更。

默认主题在页面的 `<head>` 中用 `rel="alternate"` 指向对应的 Markdown，用 `rel="describedby"` 指向 `llms.txt`。即使未配置 `siteUrl`，工具也能通过站内路径找到它们。`cleanUrls` 不会去掉 `.md` 后缀。

如果希望停止发布 Markdown 文件，在站点配置中设置 `app.geo: false`。这会关闭自动生成的 `llms.txt`、各页的 `.md` 和指向它们的链接，保留站点地图和页面元数据。

~~~yaml
app:
  geo: false
~~~

::: tip 收录与引用
`llms.txt` 供支持 [llms.txt 提案](https://llmstxt.org/)的工具读取。Google 搜索的生成式 AI 功能无需这类文件，详见 [Google 搜索指南](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)。发布文件无法保证搜索引擎收录、排名或 AI 助手引用。
:::

### 复制文章

在默认主题的文章右上角点击“复制 MD”，即可复制标题和 Markdown 正文，省去开头的 YAML 配置。关闭 `geo` 后仍可复制。便携模式也支持复制，无需额外的 `.md` 文件。

复制和发布的 Markdown 会省略独立的页面脚本、样式块和 HTML 注释。代码围栏内的示例会保留。

## 排除特定页面 {#noindex}

例如，旧版安装说明仍需保留原链接，可以在这篇文章的 Front Matter 中加入 `noindex: true`。

~~~md
---
title: 旧版安装说明
noindex: true
---

本页适用于旧版客户端。
~~~

默认主题会在 HTML 中标明 `noindex`，省略 `canonical`、`alternate` 和 `describedby` 链接。构建器会从自动生成的 `sitemap.xml` 和 `llms.txt` 中排除该页，并跳过对应的 `.md` 文件。要对全站生效，把 `noindex: true` 写在站点配置的 `app` 下。全站开启后，单页无法通过 `noindex: false` 恢复索引。

::: warning 页面仍可访问
读者仍能通过原网址查看 HTML 并复制 Markdown。`noindex` 无法限制访问。请勿把私密内容放入公开站点。
:::
