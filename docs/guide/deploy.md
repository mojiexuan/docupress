---
title: 静态部署与离线分发
description: 选择 DocuPress 静态或便携模式，配置站点前缀、无后缀网址、离线图片和 PlantUML 缓存。
---

两种模式都生成一组完整的 HTML 文件，不需要在生产环境运行 DocuPress。读者可以点击文章右上角的“复制 MD”，复制标题和 Markdown 正文，省去开头的 YAML 配置。

| 用途 | 静态模式 | 便携模式 |
| --- | --- | --- |
| 入口 | Web 站点的首页 | 双击 `index.html` |
| 站内链接 | 从站点部署前缀起算 | 相对当前 HTML 文件 |
| 远程图片与 PlantUML | 浏览器访问外链 | 构建时尝试下载并改写 |
| KaTeX 字体 | 本地字体文件 | WOFF2 内嵌在本地 CSS 中 |
| 规范网址和 `sitemap.xml` | 配置 `app.siteUrl` 后生成 | 不生成 |
| `llms.txt` 和各页的 `.md` | 默认生成，`app.geo: false` 可关闭 | 不生成 |
| 交付方式 | 上传输出目录的内容 | 复制整个目录或打包后解压 |

以下命令在 `npm create docu@latest` 创建的项目根目录执行。两种模式共用输出目录，要保留两份结果，请先将第一份复制到项目外。

## 发布静态网站 {#static}

~~~bash
npm run build
~~~

把 `docs/.docupress/dist/` **里面的全部内容**上传到托管目录。域名根目录部署时，首页对应 `/index.html`。保留 `assets/`、文章子目录和公开资源在输出中的相对位置。

如果发布在 `https://docs.example.org/`，先在站点配置中设置 `app.siteUrl` 为 `https://docs.example.org`，保留默认的 `base: /`。构建器会在 `robots.txt` 中写入站点地图的完整网址。使用自己的 `docs/public/robots.txt` 时，记得在该文件中加入站点地图地址。

### 部署到子目录

如果网站发布在 `https://example.org/manual/`，修改 `docs/.docupress/.config.yaml` 后重新构建。

~~~yaml
app:
  siteUrl: https://example.org
  base: /manual/
  cleanUrls: false
~~~

此时 `/started` 在导航中生成 `/manual/started.html`。把站点内容放到服务器的 `manual/` 目录里。不要把 `manual` 再写进源链接。

子目录构建不会自动生成 `robots.txt`。请在域名根目录的 `robots.txt` 中加入 `Sitemap: https://example.org/manual/sitemap.xml`。发布后检查[站点地图和 Markdown 文件](/guide/seo)，确认托管服务能直接返回 `.xml`、`.txt` 和 `.md` 文件。

### 沿用无后缀网址

旧官网的文章地址形如 `/what`。要让它继续工作，静态服务器需要把 `/what` 映射到 `/what.html`，并把 `/guide/deploy` 映射到 `/guide/deploy.html`。确认托管服务具备相应规则后，可以启用 `app.cleanUrls: true`。

这个选项同时影响 HTML 中的页面链接、规范网址和站点地图。磁盘上的文件仍带 `.html` 后缀。发布后请直接打开一个深层网址并刷新，确认返回的是该篇文章。只把未知地址重定向到首页会让读者丢失当前章节。

## 制作便携版 {#portable}

~~~bash
npm run build:portable
~~~

便携模式忽略 `base` 和 `cleanUrls`。等构建结束后复制整个 `docs/.docupress/dist/`，在另一台电脑上打开 `index.html`。用 ZIP 分发时，接收者应先完整解压。

### 图片与 PlantUML

构建器在文章和主题渲染完成后检查 HTML。以本站的 [PlantUML 示例](/writing/diagrams#uml) 为例，渲染器先把图表转成图片地址。便携构建从该地址获取图像，写入 `assets/images/`，把文章里的图片改成相对路径。

- 处理 HTTP、HTTPS 和 `//` 开头的远程图片。包括 `img` 的源和候选集、懒加载图片、`source` 的 `srcset`、视频封面、SVG 外部图片、网站图标和预加载图片。
- 同一地址的多个引用共用下载结果。构建器最多并发下载 6 张图片，单张限制为 20 MiB，请求超时为 15 秒。
- **下载失败会保留原外链，继续生成页面。** 日志会提示受影响的页面和地址数量。这些图片在断网时可能不可见。
- 首次成功下载后，文件缓存在 `docs/.docupress/cache/images/`。远端内容更新但 URL 未变时，可移除此缓存后重新构建。分发时只需复制 `dist/`。

::: warning 哪些内容会离开本机
远程 PlantUML 地址中包含经过编码的图表内容。静态模式下读者的浏览器会向服务请求图片，便携模式下构建机会发出请求。敏感图表请先在受控环境生成本地文件。只构建可信文档和主题。
:::

### 断网前检查

1. 查看构建日志中有无未下载的图片。断开网络，用浏览器打开解压后的首页和一篇子目录文章。
2. 点击页内目录、切换上下篇和深浅色主题，检查代码、公式、图表和插图。
3. 检查自己的 CSS 背景图、远程字体、脚本、音视频和嵌入页面。它们不会随图片自动下载，需要提前放进 `public/` 并改用本地路径。
4. 普通外部链接仍会跳转到互联网。不要把访问远程服务作为阅读正文的前提。

## 输出与更新

两种模式的目标都是 `docs/.docupress/dist/`。构建器先在临时目录生成站点，成功后再替换旧输出。修改源文件后重新构建即可移除已经删除的文章。

如果修改了 `theme.css`，新样式文件名会带新的内容指纹。发布时要一并更新 HTML 和资源文件，避免新页面指向尚未上传的样式。
