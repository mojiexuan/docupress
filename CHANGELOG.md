# DocuPress 更新日志

## 2.2.1

- 更新渲染引擎至 `markdown-it-docu-press@^2.2.1`。代码块复制成功后原位显示对勾，2 秒后恢复。再次复制成功会重新计时，失败时仍显示文字提示。
- 更新中英文指南和四种格式的下载样例。已有项目运行 `npm install -D create-docu@^2.2.1 --include=optional` 后重新构建即可。

## 2.2.0

- `create-docu` 与 `markdown-it-docu-press` 统一到 2.2.0。新项目自动安装 `create-docu@^2.2.0`。已有项目可运行 `npm install -D create-docu@^2.2.0 --include=optional`，保留原有文章和配置。
- 文章标题旁新增“复制 MD”，可以复制含标题的 Markdown 正文，自动省略 YAML 配置。
- 站点支持[多语言导航与子菜单](https://doc.chenjiabao.com/yaml.html)，页面间可以切换到对应译文。首页和文章页统一了响应式布局。
- 正文采用引擎默认主题，支持带图标的代码组、文件名、悬停复制和已完成任务的删除线。可继续通过 `.docupress/theme.css` 覆盖默认样式。
- 静态构建生成搜索及分享元数据、`llms.txt` 和各页 Markdown。配置 `app.siteUrl` 后还会生成规范网址与站点地图。详见 [SEO 与 GEO 指南](https://doc.chenjiabao.com/guide/seo.html)。
- 新增[中英文文档导出示例](https://doc.chenjiabao.com/engine/export.html)，演示如何通过引擎将单篇 Markdown 导出为 HTML、PDF、Word 和 PNG。普通站点构建不启动浏览器，也不会为每篇文章额外生成四种文件。

## 2.0.0

DocuPress 通过 `create-docu` 提供项目初始化、构建命令和主题 API。运行 `npm create docu@latest my-docs`，进入 `my-docs`，添加 `docs/*.md`，再运行 `npm run build`。新模板按目录与文件名自动生成导航，已有侧栏配置优先。需要双击阅读时运行 `npm run build:portable`。

同一套 Markdown 可以构建为静态网站，也可以生成双击 HTML 即可阅读的便携手册。两种模式都将结果写入 `docs/.docupress/dist/`，成功构建后会替换上一次的输出。

| 用途 | 命令 | 查看方式 |
| --- | --- | --- |
| 静态部署 | `docupress build docs` | 将输出目录中的内容部署到静态托管服务 |
| 便携分发 | `docupress build docs --mode portable` | 复制整个输出目录，双击 `index.html` |

### 从 1.x 升级

- 构建环境需要 Node.js 22.12 或更高版本。DocuPress 自带 `markdown-it-docu-press`，已有 Markdown 和 YAML 配置可以继续使用。
- 移除 Nunjucks。自定义 `.njk` 布局请迁移到 TypeScript 主题组件。只需修改配色和排版时，可直接使用 `docs/.docupress/theme.css`。
- 静态模式默认生成带 `.html` 后缀的文章链接。若要保留无扩展名的地址，请确认托管服务能映射到对应 HTML 文件，再启用 `app.cleanUrls`。子目录部署使用 `app.base`。
- 脚本调用 `build` 时请使用 `await build("docs")`。命令行构建失败时返回非零退出码，便于自动部署流程中止后续步骤。

详见[迁移到 DocuPress 2.0](https://doc.chenjiabao.com/guide/migration.html)。

### 构建与资源

- 修复本地响应式图片、含特殊字符的资源路径和中文部署前缀。预览 C++ 等特殊文件名时提供对应文章，缺失页面返回 404。
- 修复默认主题行内公式显示、文章页脚定位、平板长侧栏和手机目录按钮，保留与主题控件重名的标题锚点。
- 修正 ESM 和 CommonJS 输出的源码映射路径。

- 便携模式将站内页面和资源链接改为相对路径，自动下载并缓存外部图片及 PlantUML 图表。下载失败时保留原外链并继续构建，这些图片仍需联网才能显示。
- 构建时复制公共目录、文章旁的常见媒体和 PDF 文件。包含数学公式的页面按需加载 KaTeX 样式，便携版将字体嵌入样式表。
- 整站构建先在临时目录中生成页面。页面渲染失败时保留上一次的构建结果。
- 开发服务合并连续保存的变更，普通文章修改只重建对应页面。增删文章或修改配置、主题样式和公共资源会触发整站重建。

### 渲染与主题

- 站点直接使用 [`markdown-it-docu-press/full`](https://doc.chenjiabao.com/engine/full.html) 的 `renderPage()` 生成正文和目录。独立应用也可用 `createFullMarkdown()` 复用代码高亮、提示容器、脚注、公式、图表和接口文档等扩展，无需逐个安装插件。
- 独立引擎默认关闭原始 HTML。站点构建时为可信文档启用原始 HTML，并按部署方式转换站内链接。
- 新增 `defineTheme`、`defaultTheme`、`renderTheme` 和 `escapeHtml`。主题可单独覆盖页头、首页、文章、侧栏、目录、分页等组件，复用其他默认实现。
- 右侧目录的指示条随正文滚动更新，支持中文标题、显式锚点和页尾定位。
