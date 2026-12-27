---
title: Export documents
description: Export Markdown as standalone HTML, PDF, editable Word documents, and PNG images. Try the Node.js script, browser downloads, image permissions, page breaks, and AI response export.
---

The `/export` entry point in `markdown-it-docu-press` 2.2 lets you export a single article. Compare these four files generated from the same Markdown.

[Standalone HTML](/examples/export/en/guide.html) · [PDF](/examples/export/en/guide.pdf) · [Word document](/examples/export/en/guide.docx) · [PNG image](/examples/export/en/guide.png)

To reproduce the files, save the [Markdown source](/examples/export/en/guide.md) and [generation script](/examples/export/en/export.mjs) as `guide.md` and `export.mjs` in the same directory. Alternatively, try the shorter example below.

## Export all four formats {#node}

Use Node.js 22.12.0 or later and keep npm’s optional dependencies enabled.

```bash
npm install markdown-it-docu-press@^2.2.1
```

HTML and Word work without a browser installation. PDF and PNG use a local copy of Edge or Chrome when available. You can install Chromium with `npx playwright-core install chromium` or pass a browser executable path as `executablePath` to `createExporter`.

Save the following code as `export.mjs`. Run `node export.mjs` in the same directory and open `output` to see the files.

```js [export.mjs] icon=js
import { mkdir, writeFile } from "node:fs/promises";
import { createExporter } from "markdown-it-docu-press/export";

const source = [
  "# DocuPress release checklist",
  "## Build the site",
  "Run `npm run build` and check the navigation on the home page.",
  "<!-- pagebreak -->",
  "## Review",
  "- [x] Verify the outline\n- [ ] Test offline reading",
].join("\n\n");

const exporter = createExporter({ lang: "en" });
const note = exporter.parse(source);
await mkdir("output", { recursive: true });
await writeFile("output/guide.html", await note.toHTML());
await writeFile("output/guide.docx", await note.toDOCX());
await writeFile("output/guide.pdf", await note.toPDF());
await writeFile("output/guide.png", await note.toPNG());
```

`parse(source)` creates a document. Rendering starts on the first export. All four outputs from the same document share one Markdown render and one image resolution pass. Keep just the `writeFile` calls you need. Call `parse` again when the source changes.

| Method | Result after `await` | When to use it |
| --- | --- | --- |
| `toHTML()` | `string` | Offline reading. The file embeds styles and images, plus KaTeX fonts when the document contains math |
| `toPDF()` | `Uint8Array` | Print or share a final layout with selectable text and a heading outline |
| `toDOCX()` | `Uint8Array` | Edit headings, paragraphs, tables, and equations. Unsupported equations keep their TeX source |
| `toPNG()` | `Uint8Array` | Share one tall image. Node.js captures long articles in sections and stitches them together |

Word export loads `docx` on demand. For SVG, ECharts, WebP, or AVIF in a Word document, run `npm install sharp` in Node.js. Browsers use Canvas to convert these images.

## Download files in a browser {#browser}

In a Vite project, replace `src/main.js` with this code. It loads the export module when you click a button. Replace `source` with the Markdown from your editor to download your own article.

```js [src/main.js] icon=js
const source = "# DocuPress\n\nA document you can read offline.";

for (const format of ["html", "docx"]) {
  const button = document.createElement("button");
  button.textContent = "Download " + format.toUpperCase();
  document.body.append(button);

  button.onclick = async () => {
    button.disabled = true;
    try {
      const { createExporter } = await import("markdown-it-docu-press/export");
      const note = createExporter({ lang: "en" }).parse(source);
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

Browsers can generate HTML and Word files directly. For PDF or PNG, send the Markdown to your own Node.js service or use native printing and screen capture in a desktop app.

## Connect a WebView or Tauri app {#adapter}

This example assumes your native bridge already provides `printPDF` and `capturePNG`. Connect them through `adapter` to use `note.toPDF()` and `note.toPNG()`. For printing alone, implement just `renderPDF`.

```ts
import { createExporter, type BrowserRenderOptions } from "markdown-it-docu-press/export";

export function createDesktopExporter(host: {
  printPDF(html: string, options: BrowserRenderOptions): Promise<Uint8Array>;
  capturePNG(html: string, options: BrowserRenderOptions): Promise<Uint8Array>;
}) {
  return createExporter({
    lang: "en",
    adapter: {
      renderPDF: (html, options) => host.printPDF(html, options),
      renderPNG: (html, options) => host.capturePNG(html, options),
    },
  });
}
```

The host receives a complete HTML document. Wait for fonts and images to load, then print using `options.page` or capture using `options.width` and `options.scale`. The host should enforce `options.timeout` (in milliseconds, 60 seconds by default) and return the file bytes. Browser builds exclude Playwright and the Node.js image stitching module.

## Allow specific images {#images}

The exporter does not read local files or download remote images on its own. Save a PNG as `assets/logo.png`. The following script allows only that image.

```js [images.mjs] icon=js
import { readFile, writeFile } from "node:fs/promises";
import { createExporter } from "markdown-it-docu-press/export";

const logo = await readFile("assets/logo.png");
const exporter = createExporter({
  lang: "en",
  resolveImage: src => src === "assets/logo.png"
    ? { data: logo, mime: "image/png" }
    : undefined,
});
const note = exporter.parse("![DocuPress logo](assets/logo.png)");
await writeFile("logo.html", await note.toHTML());
```

`resolveImage` receives the rendered image URL. Return an image data URI or bytes with a MIME type. Async reads work too. Missing images cause an error by default. Set `missingImage: "alt"` to keep the alternative text instead. For Markdown from users or AI, check each URL against an allowlist before calling `readFile` or `fetch`.

## Page breaks and image dimensions {#layout}

PDF and Word default to portrait A4 paper with 18 mm margins on all sides. To start an appendix on a new page, put `<!-- pagebreak -->` on its own line with a blank line above and below.

```md
This is the last paragraph of the article.

<!-- pagebreak -->

## Appendix
```

Leading, trailing, and repeated breaks add no blank pages. On-screen HTML and PNG remain continuous. For landscape A4, narrower margins, and a smaller image, replace the exporter settings in the first example.

```js
const exporter = createExporter({
  lang: "en",
  page: { width: 297, height: 210, margin: 15 },
  width: 800,
  scale: 1.5,
});
```

- `page` uses millimetres. Leave at least 30 mm of content space on each axis after margins. Word repaginates with the reader’s fonts, so page breaks may differ from PDF.
- PNG `width` is an integer from 320 to 4096 and defaults to 896 CSS pixels. `scale` defaults to 2 and accepts values from 1 to 4 in steps of 0.25. The example produces a 1200-pixel-wide image. If the Node.js output exceeds 128 million pixels or 512,000 pixels in height, lower the scale or split the document.
- All four formats share `fontFamily`, `fontSize`, and `lineHeight`. `theme: "dark"` and custom `css` affect HTML, PDF, and PNG. Word uses a light document style. Only use trusted CSS, plugins, and raw HTML settings.

## Reuse an engine and export a complete AI response {#stream}

`createExporter()` uses [full rendering](/en/engine/full) by default. Configure it with `full` or pass an existing `createMarkdown()` or `await createFullMarkdown()` instance as `engine` to reuse your preview syntax and plugins. Choose one of these options.

Keep the Markdown source while the response streams. Enable export after `stream.end()` resolves so the final text and footnote definitions are available. Pass the original Markdown to `parse` and use the HTML returned by `end()` for display.

```js [answer.mjs] icon=js
import { writeFile } from "node:fs/promises";
import { createFullMarkdown } from "markdown-it-docu-press/full";
import { createExporter } from "markdown-it-docu-press/export";

const md = await createFullMarkdown({ language: "en" });
const stream = md.createStream();
const chunks = ["# Answer\n\nSee the note.[^1]", "\n\n[^1]: This footnote arrived in the last chunk."];
try {
  for (const chunk of chunks) stream.push(chunk);
  await stream.end();
  const note = createExporter({ lang: "en", engine: md }).parse(chunks.join(""));
  await writeFile("answer.html", await note.toHTML());
} finally {
  stream.dispose();
}
```

Reuse one exporter across messages and call `parse` once per response. The document title comes from the `title` option, then the YAML `title`, then the first level-one heading. Set `frontmatter: false` to treat a leading YAML block as body text.
