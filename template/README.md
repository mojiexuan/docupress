# 我的文档站

将 Markdown 文件放在 `docs/` 或它的子目录中，运行 `npm run build`。把 `docs/.docupress/dist/` 里的全部文件上传到静态托管服务即可。

要把手册发给同事，运行 `npm run build:portable`，复制整个输出目录，双击 `index.html`。两种构建共用输出目录。

- 首页在 `docs/index.md`。示例文章可以替换或删除。
- 默认按目录和文件名生成侧栏。站点名称和导航在 `docs/.docupress/.config.yaml` 中设置。
- 项目直接使用 DocuPress 默认主题。需要[自定义样式](https://doc.chenjiabao.com/guide/theme.html)时，再创建 `docs/.docupress/theme.css`。
- 需要边写边看时运行 `npm run dev`。在新电脑上先安装 Node.js 22.12+，再运行 `npm ci --include=dev --include=optional`。

[DocuPress 官方文档](https://doc.chenjiabao.com/)
