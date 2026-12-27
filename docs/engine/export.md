---
title: 导出文档
description: 将一篇 Markdown 导出为独立 HTML、PDF、可编辑的 Word 和 PNG 长图。包含 Node.js 脚本、浏览器下载、图片授权、分页和 AI 回复导出示例。
---

从 `markdown-it-docu-press` 2.2 开始，可以用 `/export` 入口导出单篇文档。先看同一份 Markdown 在四种格式中的效果。

[独立 HTML](/examples/export/guide.html) · [PDF](/examples/export/guide.pdf) · [Word 文档](/examples/export/guide.docx) · [PNG 长图](/examples/export/guide.png)

要复现这些文件，下载 [Markdown 原文](/examples/export/guide.md) 和 [生成脚本](/examples/export/export.mjs)，把它们以 `guide.md` 和 `export.mjs` 保存到同一目录。也可以直接运行下面的简短示例。

## 一次导出四种格式 {#node}

使用 Node.js 22.12.0 或更高版本，保留 npm 的可选依赖。

```bash
npm install markdown-it-docu-press@^2.2.0
```

生成 HTML 和 Word 无需安装浏览器。生成 PDF 和 PNG 时，引擎会尝试使用本机的 Edge 或 Chrome。没有可用的浏览器时，运行 `npx playwright-core install chromium`，也可以在 `createExporter` 中用 `executablePath` 指定浏览器可执行文件。

将下面的代码保存为 `export.mjs`，在同一目录执行 `node export.mjs`，打开 `output` 查看结果。

```js [export.mjs] icon=js
import { mkdir, writeFile } from "node:fs/promises";
import { createExporter } from "markdown-it-docu-press/export";

const source = [
  "# DocuPress 发布清单",
  "## 构建文档",
  "运行 `npm run build` 后，打开首页检查导航。",
  "<!-- pagebreak -->",
  "## 验收",
  "- [x] 核对目录\n- [ ] 测试离线阅读",
].join("\n\n");

const exporter = createExporter();
const note = exporter.parse(source);
await mkdir("output", { recursive: true });
await writeFile("output/guide.html", await note.toHTML());
await writeFile("output/guide.docx", await note.toDOCX());
await writeFile("output/guide.pdf", await note.toPDF());
await writeFile("output/guide.png", await note.toPNG());
```

`parse(source)` 创建文档对象，首次导出才开始渲染。同一对象的四种输出共享一次 Markdown 渲染和图片解析。只保留需要的 `writeFile` 调用即可。正文有变化时，重新调用 `parse`。

| 方法 | 返回值（`await` 后） | 适用场景 |
| --- | --- | --- |
| `toHTML()` | `string` | 离线阅读。单文件内嵌样式和图片，含公式时还会嵌入 KaTeX 字体 |
| `toPDF()` | `Uint8Array` | 打印或交付定稿。保留可选择的文字和标题大纲 |
| `toDOCX()` | `Uint8Array` | 继续编辑标题、段落、表格和公式。无法转换的公式保留 TeX 文本 |
| `toPNG()` | `Uint8Array` | 分享整篇长图。Node.js 会分段截图并拼接长文 |

Word 按需加载 `docx`。如果文档含 SVG、ECharts、WebP 或 AVIF，Node.js 导出 Word 还需执行 `npm install sharp`。浏览器端使用 Canvas 转换图片。

## 在浏览器下载文件 {#browser}

在 Vite 项目中，用下面的代码替换 `src/main.js`。点击按钮时才加载导出模块。把 `source` 换成编辑器的当前 Markdown，就能下载自己的文章。

```js [src/main.js] icon=js
const source = "# DocuPress\n\n一份可以离线阅读的文档。";

for (const format of ["html", "docx"]) {
  const button = document.createElement("button");
  button.textContent = "下载 " + format.toUpperCase();
  document.body.append(button);

  button.onclick = async () => {
    button.disabled = true;
    try {
      const { createExporter } = await import("markdown-it-docu-press/export");
      const note = createExporter().parse(source);
      const file = format === "html"
        ? new Blob([await note.toHTML()], { type: "text/html;charset=utf-8" })
        : new Blob([await note.toDOCX()], {
            type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(file);
      link.download = "guide." + format;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
    } finally {
      button.disabled = false;
    }
  };
}
```

浏览器可直接生成 HTML 和 Word。要下载 PDF 或 PNG，可以把 Markdown 提交给自己的 Node.js 服务，或在桌面应用中接入原生打印和截图。

## 接入 WebView 或 Tauri {#adapter}

假设应用已经通过原生桥提供 `printPDF` 和 `capturePNG`。将这两个方法接到 `adapter`，就能继续调用 `note.toPDF()` 和 `note.toPNG()`。只需打印时，可以只实现 `renderPDF`。

```ts
import { createExporter, type BrowserRenderOptions } from "markdown-it-docu-press/export";

export function createDesktopExporter(host: {
  printPDF(html: string, options: BrowserRenderOptions): Promise<Uint8Array>;
  capturePNG(html: string, options: BrowserRenderOptions): Promise<Uint8Array>;
}) {
  return createExporter({
    adapter: {
      renderPDF: (html, options) => host.printPDF(html, options),
      renderPNG: (html, options) => host.capturePNG(html, options),
    },
  });
}
```

宿主收到完整 HTML 后，等待字体和图片就绪，再按 `options.page` 打印或按 `options.width`、`options.scale` 截图。宿主负责处理 `options.timeout`（默认 60 秒，单位毫秒），并返回文件字节。浏览器构建不包含 Node.js 的 Playwright 和长图拼接模块。

## 允许导出指定图片 {#images}

导出器默认不会读取本地文件或下载远程图片。把一张 PNG 保存为 `assets/logo.png`，下面的脚本只允许嵌入这一张图片。

```js [images.mjs] icon=js
import { readFile, writeFile } from "node:fs/promises";
import { createExporter } from "markdown-it-docu-press/export";

const logo = await readFile("assets/logo.png");
const exporter = createExporter({
  resolveImage: src => src === "assets/logo.png"
    ? { data: logo, mime: "image/png" }
    : undefined,
});
const note = exporter.parse("![DocuPress 标志](assets/logo.png)");
await writeFile("logo.html", await note.toHTML());
```

`resolveImage` 收到渲染后的图片地址，可返回图片数据 URI 或带 MIME 类型的字节，也支持异步读取。缺图默认报错。允许缺图时设置 `missingImage: "alt"`，保留替代文字。对于用户或 AI 提供的 Markdown，先核对允许访问的资源，避免直接将任意地址传给 `readFile` 或 `fetch`。

## 分页和长图尺寸 {#layout}

PDF 和 Word 默认使用 A4 纵向纸，四边各留 18 毫米。要让附录另起一页，把 `<!-- pagebreak -->` 单独写一行，上下各留一个空行。

```md
这是正文的最后一段。

<!-- pagebreak -->

## 附录
```

首尾或连续的分页标记不会产生额外空页。屏幕上的 HTML 和 PNG 保持连续。需要横向 A4、较窄边距和更小的长图时，可以替换第一个示例中的导出器设置。

```js
const exporter = createExporter({
  page: { width: 297, height: 210, margin: 15 },
  width: 800,
  scale: 1.5,
});
```

- `page` 使用毫米。扣除页边距后，正文宽高都至少要有 30 毫米。Word 会按阅读器的字体重新排版，换页位置可能与 PDF 不同。
- PNG 的 `width` 是 320 到 4096 之间的整数，默认 896 个 CSS 像素。`scale` 默认 2，可从 1 到 4 按 0.25 递增。上例生成 1200 像素宽的图片。Node.js 输出超过 1.28 亿像素或高度超过 512000 像素时，降低倍率或拆分正文。
- 四种格式共用 `fontFamily`、`fontSize` 和 `lineHeight`。`theme: "dark"` 和自定义 `css` 影响 HTML、PDF 和 PNG，Word 使用浅色文档样式。仅使用可信的 CSS、插件和原始 HTML 配置。

## 复用引擎，导出完整的 AI 回复 {#stream}

`createExporter()` 默认使用[完整模式](/engine/full)。可以用 `full` 配置完整模式，也可以将已有的 `createMarkdown()` 或 `await createFullMarkdown()` 实例传给 `engine`，沿用预览的语法和插件。两个选项只能选一个。

流式输出时保留 Markdown 原文。等 `stream.end()` 完成后再启用导出按钮，这样最后一批文本和脚注定义都已到齐。传给 `parse` 的是原文，`end()` 返回的 HTML 用于展示。

```js [answer.mjs] icon=js
import { writeFile } from "node:fs/promises";
import { createFullMarkdown } from "markdown-it-docu-press/full";
import { createExporter } from "markdown-it-docu-press/export";

const md = await createFullMarkdown();
const stream = md.createStream();
const chunks = ["# 回答\n\n见说明[^1]。", "\n\n[^1]: 这是最后到达的脚注。"];
try {
  for (const chunk of chunks) stream.push(chunk);
  await stream.end();
  const note = createExporter({ engine: md }).parse(chunks.join(""));
  await writeFile("answer.html", await note.toHTML());
} finally {
  stream.dispose();
}
```

多个回复可共用同一个导出器，每条回复单独调用 `parse`。文档标题依次取 `title` 选项、YAML 中的 `title` 或第一个一级标题。要把开头的 YAML 当作正文，设置 `frontmatter: false`。
