---
title: Performance and optimization
description: Learn which Markdown blocks support incremental parsing, defer syntax highlighting and document-wide plugins, and measure processing time, parsed length and bundle size.
---

Start with the default settings and a real reply. Measure each update, the amount of text parsed and the number of nodes left on the page. Tune the slowest part first.

The options and benchmarks below cover the lightweight entry. [Full mode](/en/engine/full#stream) uses the lightweight engine for streaming previews and runs a full render once at `await stream.end()`. Include this asynchronous final render when timing full mode.

| Symptom | Try this first |
| --- | --- |
| Small chunks trigger too many DOM updates | Keep the [default debounce](/en/engine/stream#timers) and use `createDomSink`. |
| A long code fence keeps getting highlighted | Set `deferHighlight: true`. |
| Plugins for footnotes or a table of contents rescan the document | Set `deferPlugins: true` if intermediate plugin output is optional. |
| A long conversation is slow to open | [Load a window of past messages](/en/engine/history) and stream only the latest reply. |
| The reader wants to skip ahead in a long reply | Call `writer.finish()` or use a [plain stream](/en/engine/stream). |

## Which blocks need reparsing?

- Headings, paragraphs and closed code fences can form stable boundaries. For a continuous Markdown table, the engine tries to parse only the header, the unfinished row and new rows. In a tight list with one item per line, it can reuse completed items.
- In a long single-line paragraph, the engine can append plain text directly. It holds trailing spaces until more text arrives. A link or emphasis marker that could affect earlier text triggers reparsing, as do automatic links and typographic substitutions. The DOM updater splits very long text into segments to reduce layout work per update.
- Nested built-in containers can reuse completed child blocks. Nested lists, changes spanning multiple levels and custom components may still require reparsing the entire block.
- A plain, unindented code fence can accept appended escaped text. If you use `markdown.highlight`, call `md.createStream({ deferHighlight: true })` to preview plain text and run the highlighter only when a standalone fence closes or you call `end()`. Custom fences and components can check `closed` to postpone expensive work.
- A late reference definition can change earlier links. For example, a stream may first receive `[docs][ref]` and finish with `[ref]: /guide`. The engine updates the earlier link, so the patch can start at offset 0. Native rendering can resume incremental parsing when definitions stabilize. New definitions or approaching the reference expansion limit trigger another full-document check.
- With `setup` or raw HTML enabled, the engine renders the entire document by default. Debouncing still applies. Set `incremental: true` only if every extension depends solely on the current block.
- The stream accepts appended text. To edit an earlier paragraph, retry a message or handle a full replacement, call `md.render(source)` again or create a new stream.

## Run global plugins at completion {#defer-plugins}

A table of contents, footnotes and document-wide numbering can change earlier content. Keep the default settings to see those changes as they happen. If you only need the final result, defer plugins until `end()`. The example below attaches the total number of second-level headings to every `h2`.

```ts
import { createMarkdown } from "markdown-it-docu-press";

const engine = createMarkdown({
  setup(parser) {
    parser.core.ruler.push("heading-count", ({ tokens, env }) => {
      env.total = tokens.filter(t => t.type === "heading_open" && t.tag === "h2").length;
    });
    parser.renderer.rules.heading_open = (tokens, i, options, env = {}, renderer) => {
      if (tokens[i]!.tag === "h2") tokens[i]!.attrSet("data-total", String(env.total));
      return renderer.renderToken(tokens, i, options);
    };
  },
});

const stream = engine.createStream({ deferPlugins: true });
stream.push("## Install\n\n");
console.log(stream.flush()); // <h2>Install</h2>
const html = stream.end("## Usage");
console.log(html); // Both headings have data-total="2".
```

The preview uses a separate native parser. It keeps configured CSS classes and enabled built-in containers, and disables raw HTML, highlighting, custom fences and custom components. At completion, the original engine renders the whole document synchronously, which can change earlier layout. Cancelling with `dispose()` skips that render. Keep the default settings if plugins filter content or restrict URLs.

## Benchmark your own replies {#benchmark}

Save the code as `bench.mjs` and run `node bench.mjs` in a project with the engine installed. Replace `source` with a typical reply. If you have recorded real chunks, use them as `chunks`.

```js
import { createMarkdown } from "markdown-it-docu-press";

const md = createMarkdown();
const source = "## DocuPress\n\n- Static site\n- Portable copy\n\n".repeat(100);
const chunks = source.match(/[\s\S]{1,32}/gu) ?? [];
const expected = md.render(source);

function measure(incremental) {
  let parsed = 0;
  const stream = md.createStream({
    incremental,
    debounceMs: 0,
    onUpdate(update) { parsed += update.parsedLength; },
  });
  const start = performance.now();
  for (const text of chunks) stream.push(text);
  const html = stream.end();
  const ms = performance.now() - start;
  stream.dispose();
  if (html !== expected) throw new Error("Output differs from a full render");
  return { incremental, parsed, ms };
}

measure(false);
measure(true);
console.table([measure(false), measure(true)]);
```

`parsed` shows how much repeated parsing each approach does. Compare several runs to reduce timing noise. Measure layout and paint separately in the browser.

## Compare parsing work

Feed identical chunks to full-document and incremental rendering in the same order. Set the debounce delay to 0 and sum `parsedLength` across updates. Check that the final HTML from both streams matches `md.render(source)`.

The following results were measured with `markdown-it-docu-press` 2.1.0 on Windows x64 and Node.js 24.22.1. Chunks contained up to 32 UTF-16 code units for the first two inputs and up to 128 for the rest. Times are medians of five runs after warmup.

| Input | Chunks | Total parsed, full | Total parsed, incremental | Full / incremental time |
| --- | ---: | ---: | ---: | ---: |
| Headings, lists, code and containers | 293 | 1,378,256 | 14,971 | 125.05 / 2.47 ms |
| Long single-line paragraph | 200 | 643,200 | 7,296 | 4.98 / 0.30 ms |
| Markdown table | 88 | 501,202 | 13,400 | 151.14 / 4.88 ms |
| Tight list | 108 | 753,384 | 15,199 | 117.45 / 3.56 ms |
| Open code fence | 102 | 672,334 | 13,134 | 8.74 / 0.38 ms |
| Three nested open containers | 98 | 620,896 | 17,256 | 54.45 / 2.78 ms |
| Mixed content with reference definitions | 102 | 672,383 | 14,977 | 72.59 / 2.42 ms |
| Document-wide heading counter | 98 | 620,864 | 26,830 | 55.66 / 3.15 ms |

The last row compares running the plugin on every update with `deferPlugins`, including the final full render. These numbers exclude network, DOM layout and framework updates. Very long paragraphs still need browser layout. Test on your target devices before tuning the refresh rate.

## Streaming overhead in full mode

[Full mode](/en/engine/full#stream) uses the lightweight core for incoming text and renders the entire document once at `await stream.end()`. The sample contained a table of contents, 40 headings, 40 tasks, 40 formulas and footnotes, totaling 1,497 UTF-16 code units. With chunks of 16 units and debouncing off, the median total for 94 previews was 1.59 ms. The median final render took 5.89 ms. Each measurement used five runs after warmup and excluded initial dependency loading and DOM layout. For replies with substantial code or charts, measure first load and final paint separately.

## Check the browser bundle size {#size}

The `markdown-it-docu-press` core includes markdown-it and weighs about 116 KiB minified or 47 KiB gzipped. The table shows standalone browser entries bundled with esbuild targeting ES2020, with minification and gzip level 9.

| Standalone entry | Minified bytes | Gzipped bytes |
| --- | ---: | ---: |
| Core with markdown-it | 118,871 | 48,009 |
| DOM updater | 3,275 | 1,455 |
| Character fade-in with DOM updater | 9,313 | 4,140 |
| Message window | 1,016 | 514 |
| API documentation | 3,695 | 1,842 |
| Charts with JSON5 | 33,843 | 10,838 |
| Front matter with YAML | 98,212 | 30,738 |
| Editor with core and YAML | 232,860 | 84,671 |
| Default CSS (`theme.css`) | 6,632 | 1,795 |
| Full mode initialization JS with code splitting | 673,369 | 225,837 |

The full mode row counts the JavaScript required from importing `/full` through `await createFullMarkdown()`, including the lightweight core. CSS, fonts and on-demand modules for Shiki, grammars, ECharts and API example highlighting add to the total. When you use full mode only at build time in Node.js, readers do not download these renderers.

Each entry was bundled independently. Dependency versions, shared modules, compression settings and chart libraries all affect the result in your project. If you only read YAML at build time, parse it in Node.js and send the browser just the data it needs.
