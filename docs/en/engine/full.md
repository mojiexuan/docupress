---
title: Full rendering
description: Use createFullMarkdown for highlighted code, math, charts, API documentation, and an outline. Render once at the end of a streaming preview.
---

DocuPress 2.2.1 builds articles with the `/full` entry point of `markdown-it-docu-press` 2.2.1. Use it in your application to render the same articles without installing and registering each writing plugin separately. For synchronous basic HTML or token processing, use [the lightweight engine](/en/engine/basic).

## Render in a browser {#browser}

Use Node.js 22.12.0 or later. Install the engine in your project directory and keep npm’s optional dependencies enabled. The default installation includes the dependencies for full rendering. On an existing DocuPress site you can skip the setup and use [Markdown extensions](/en/markdown) directly.

```bash
npm install markdown-it-docu-press@^2.2.1
```

In a [Vite project with plain TypeScript](/en/engine/quick-start), keep `<div id="app"></div>` and replace `src/main.ts` with this example.

```ts
import { createFullMarkdown } from "markdown-it-docu-press/full";
import "markdown-it-docu-press/full.css";

const md = await createFullMarkdown();
const source = [
  "## The Pythagorean theorem",
  "The sides of a right triangle satisfy $a^2 + b^2 = c^2$.",
  "- [x] Check lengths 3, 4, and 5",
  "~~~ts\nconst c = Math.hypot(3, 4);\n~~~",
].join("\n\n");

const app = document.querySelector("#app")!;
app.classList.add("dp-markdown");
app.innerHTML = await md.render(source);
```

You should see a typeset equation, a checked task, and highlighted code. `full.css` includes the base theme and KaTeX styles. You can reuse the same instance across articles. Render a whole document with `await md.render(source)` or render short inline text synchronously with `md.renderInline("Read the **example**")`.

To enable copy buttons and tabs in your own application, see [Code groups and copying](#code-blocks).

## Generate the article and outline together {#page}

Save this as `article.mjs` and run `node article.mjs`. Load the CSS on the page that displays the output.

```js
import { createFullMarkdown } from "markdown-it-docu-press/full";

const md = await createFullMarkdown();
const source = "## Installation {#install}\n\nDownload the dependencies.\n\n## Usage\n\nRun the example.";
const { content, outline } = await md.renderPage(source);
console.log(content);
console.log(outline);
```

`content` contains the article HTML with heading anchors. `outline` contains a separate HTML table of contents. To insert a table of contents in the article itself, put `[TOC]` alone on a line in the source. A single call to `renderPage()` supplies both the article and the sidebar outline.

DocuPress [separates the YAML front matter from the body](/en/engine/plugins#yaml), rewrites internal links for the deployment mode, and passes `content` and `outline` to the theme as `page.content` and `page.outlineHtml`. The [site builder](/en/guide/api) handles layout, navigation, and asset copying.

To export the article as a file, pass the same instance to `createExporter({ engine: md })`. The [document export guide](/en/engine/export) covers HTML, PDF, Word, and PNG.

## Edit tokens before highlighting {#tokens}

Suppose the download page has moved from `/download` to `/releases`. Pass `transformTokens` to `renderPage()` to rewrite links after parsing and before highlighting. The following example changes only the destination of a link. It leaves the same path in text and code intact.

```ts
import { createFullMarkdown } from "markdown-it-docu-press/full";

const md = await createFullMarkdown();
const { content } = await md.renderPage("[Download](/download) Path: /download", {
  transformTokens(tokens) {
    for (const block of tokens) {
      for (const token of block.children ?? []) {
        if (token.type === "link_open" && token.attrGet("href") === "/download") {
          token.attrSet("href", "/releases");
        }
      }
    }
  },
});
console.log(content);
```

Pass shared options when creating the instance. For example, `await createFullMarkdown({ markdown: { breaks: false } })` preserves ordinary newlines within a paragraph. Use `classes` to add CSS classes and `components`, `fences`, or `setup` to [extend the renderer](/en/engine/components). The full engine configures a parser for each document, so `setup` runs on each full render.

## Stream a preview and finish with a full render {#stream}

Replace `src/main.ts` in your Vite project with this example. Two chunks simulate a reply. On the first refresh you see the equation source. When the stream ends, the engine typesets the equation and connects the footnote at the end to its earlier reference.

```ts
import { createFullMarkdown } from "markdown-it-docu-press/full";
import { createDomSink } from "markdown-it-docu-press/dom";
import "markdown-it-docu-press/full.css";

const md = await createFullMarkdown();
const app = document.querySelector("#app")!;
app.classList.add("dp-markdown");
const stream = md.createStream({
  onUpdate: createDomSink(app),
});

try {
  stream.push("## Area\n\nThe area of a circle is $S = \\pi r^2$.[^r]\n\n");
  stream.flush();
  await new Promise(resolve => setTimeout(resolve, 800));
  stream.push("[^r]: $r$ denotes the radius.");
  const html = await stream.end();
  console.log(html);
} finally {
  stream.dispose();
}
```

- Create a separate stream for each reply. `push(delta)` accepts new text synchronously. The preview uses [incremental rendering in the lightweight engine](/en/engine/stream). Call `flush()` to show pending input immediately.
- The preview handles basic syntax and built-in containers and keeps your `classes`, `breaks`, and `xhtmlOut` settings. It skips raw HTML, custom components, fence callbacks, and `setup`.
- `await stream.end()` renders the whole Markdown document once. The outline, footnotes, math, and highlighting can all change earlier content. Replace the view with the latest `html` instead of concatenating successive results.
- `dispose()` releases the stream synchronously. During normal completion, wait for `end()` first. To cancel early, call `dispose()` and cancel the network request separately.

## Built-in syntax {#syntax}

| Content | Examples |
| --- | --- |
| Anchors, contents, footnotes, tasks, alerts, disclosures, image sizes, and inline markup | [Markdown extensions](/en/markdown) |
| Shiki highlighting, selected lines, diffs, and focus | [Code highlighting](/en/writing/code) |
| KaTeX math, ECharts, and PlantUML sequence diagrams | [Charts, math, and UML](/en/writing/diagrams) |
| Request parameters, response tables, and highlighted samples | [API documentation](/en/writing/apidoc) |

The full engine loads Shiki, ECharts, and Highlight.js for API samples only when the corresponding content appears. To handle code fences yourself, disable the default highlighter with `shiki: false`. See the [full rendering API](/en/engine/api#full).

## Raw HTML and external content {#html}

Standalone rendering disables raw HTML by default. DocuPress explicitly enables `markdown: { html: true }` when building trusted documents. For untrusted user input or model replies, prefer the [lightweight engine](/en/engine/basic) with raw HTML disabled. If you need full rendering, check link and image URLs and sanitize both the preview HTML and final output before inserting them into the page.

PlantUML image URLs contain the encoded diagram source. Loading an image sends that source to the diagram service. Use local images for sensitive diagrams. See [PlantUML images](/en/writing/diagrams#uml).

## Code groups and copying {#code-blocks}

The full engine supports [file names and code groups](/en/writing/code#groups) by default. DocuPress enables their controls automatically. In a standalone frontend, call `mountCodeBlocks` after inserting the HTML. Call the cleanup function it returns before replacing the content or unmounting the component. With JavaScript disabled, the static HTML shows every example.

```ts [src/example.ts] icon=ts
import { createFullMarkdown } from "markdown-it-docu-press/full";
import { mountCodeBlocks } from "markdown-it-docu-press/dom";
import "markdown-it-docu-press/full.css";

const md = await createFullMarkdown();
const article = document.querySelector<HTMLElement>("article")!;
article.classList.add("dp-markdown");
article.innerHTML = await md.render("~~~ts [main.ts] icon=ts\nconst n = 1;\n~~~");
const dispose = mountCodeBlocks(article);
// Call dispose() when the component unmounts.
```

Set `shiki: false` to disable highlighting while keeping captions and code groups. Use `codeBlocks: false` for plain fences. Custom fence renderers take precedence. While streaming, keep the lightweight preview and wait for `end()` to complete the final render before mounting controls.
