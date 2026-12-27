# TideKit 示例站

这里用 DocuPress 模拟一个潮汐数据工具包的开发文档。两个站点、版本号和读数都是教学用的虚构示例。`docs/public/tidekit.mjs` 可直接在 Node.js 中使用。

如果已经通过 `npm install -g create-docu@2 --include=optional` 安装了 DocuPress，在本目录运行 `docupress build docs --mode portable`。在 DocuPress 源码仓库中，也可以先在仓库根目录完成依赖安装和构建，再在本目录使用仓库里的 CLI。

```bash
node ../../dist/esm/cli.js build docs --mode portable
```

用浏览器打开 `docs/.docupress/dist/index.html`。去掉 `--mode portable` 即可构建静态托管版本。

- `docs/.docupress/.config.yaml` 配置通用导航和侧栏。
- `docs/.docupress/theme.css` 覆盖默认主题，保留原生布局、目录和分页。
- `docs/index.md` 使用 Front Matter 定义标题与按钮，正文嵌入可拖动的曲线。
- `docs/public/` 中的插画、脚本与模块都会复制到输出目录。
- `docs/guide/curve.md` 使用内置的图表指令生成桌面和移动版 SVG。

所有资源均保存在本地，不需要外部图片、CDN 或在线接口。
