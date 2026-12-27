---
title: Markdown engine API
description: Find methods, parameters, TypeScript types, streaming events, and patch formats by entry point.
---

The main entry point exports `createMarkdown()`, the lightweight engine. The `/full` entry point exports `createFullMarkdown()`, the engine used by DocuPress sites. A `?` after a parameter name marks it as optional. If you are new to the engine, start with the [quick start](/en/engine/quick-start).

## Full rendering {#full}

Import `createFullMarkdown` from `markdown-it-docu-press/full`. For complete examples, see [content and outline](/en/engine/full#page) and [streaming previews](/en/engine/full#stream).

| Method | Returns | Purpose |
| --- | --- | --- |
| `createFullMarkdown(options?)` | `Promise<FullMarkdownEngine>` | Create an engine that can render multiple documents |
| `md.render(source)` | `Promise<string>` | Render article HTML |
| `md.renderPage(source, options?)` | `Promise<RenderedPage>` | Produce `content` and `outline` together as separate HTML strings |
| `md.renderInline(source)` | `string` | Render inline syntax synchronously |
| `md.createStream(options?)` | `FullMarkdownStream` | Show a lightweight preview, then render the full document asynchronously when input ends |

- `FullMarkdownOptions` supports `markdown`, `classes`, `components`, `defaultComponents`, `fences`, and `setup`. Raw HTML is off by default. Disable built-in code highlighting with `shiki: false`. Custom fence renderers take precedence. Disable built-in fence captions, language badges, and code groups with `codeBlocks: false`. This option is independent of syntax highlighting. Set `language: "en"` for English alert and API documentation labels. Labels default to Chinese.
- `RenderPageOptions.transformTokens(tokens)` runs synchronously after parsing and before highlighting. Use it to [rewrite article links](/en/engine/full#tokens).
- `FullStreamOptions` accepts `debounceMs`, `maxWaitMs`, `onUpdate`, and `onError`. The methods `push(delta)`, `flush()`, and `dispose()` are synchronous. `end(delta?)` returns a `Promise<string>`. Use `await` to get the final HTML and catch rendering errors.
- `onUpdate` receives a `StreamUpdate`, described below. The final render can replace the entire preview. If you call `dispose()` before it completes, `end()` resolves to an empty string and the view skips the final update.

## Document export {#export}

Import `createExporter` from `markdown-it-docu-press/export`. The synchronous `parse(source)` method returns a document. Rendering begins when you request the first output. Call multiple methods on the same document to reuse its rendered content and resolved images.

| Method | Returns | Purpose |
| --- | --- | --- |
| `createExporter(options?)` | `Exporter` | Configure an exporter. It uses the full engine by default |
| `exporter.parse(source)` | `ExportDocument` | Accept the complete Markdown string |
| `doc.toHTML()` | `Promise<string>` | Generate a standalone HTML page with styles |
| `doc.toPDF()` | `Promise<Uint8Array>` | Paginate the document using the paper size and margins |
| `doc.toDOCX()` | `Promise<Uint8Array>` | Generate an editable Word document |
| `doc.toPNG()` | `Promise<Uint8Array>` | Capture a full-length image at the chosen width and scale |

Pass either `engine` to reuse an existing instance or `full` to configure a new full engine. Node.js uses Chromium by default for PDF and PNG. In a browser, supply the corresponding print or capture method through `adapter`. See the [document export examples](/en/engine/export).

## Core methods

The main entry point exposes `createMarkdown(options?: MarkdownOptions): MarkdownEngine`, which creates a lightweight engine synchronously.

| Method | Returns | Use |
| --- | --- | --- |
| `md.render(source, env?)` | `string` | Render a complete article |
| `md.renderInline(source, env?)` | `string` | Parse inline syntax only |
| `md.parse(source, env?)` | `Token[]` | Inspect or edit document structure |
| `md.renderTokens(tokens, env?)` | `string` | Render existing tokens to HTML |
| `md.createStream(options?)` | `MarkdownStream` | Receive chunks and return complete HTML or incremental patches |

`source` is a Markdown string. `env` is the parsing environment for one document. See [basic rendering](/en/engine/basic#config) for configuration and token handling.

## TypeScript types

| Import path | Common types |
| --- | --- |
| `markdown-it-docu-press` | `MarkdownEngine`, `MarkdownOptions`, `ElementName`, `Env`, `Token` |
| Main entry point for streaming | `MarkdownStream`, `StreamOptions`, `StreamUpdate`, `HtmlPatch`, `BlockPatch` |
| Main entry point for components and fences | `Component`, `ComponentContext`, `FenceRenderer`, `FenceContext` |
| `markdown-it-docu-press/full` | `FullMarkdownEngine`, `FullMarkdownOptions`, `RenderPageOptions`, `RenderedPage`, `FullMarkdownStream`, `FullStreamOptions` |
| `markdown-it-docu-press/export` | `Exporter`, `ExportOptions`, `ExportDocument`, `PageLayout`, `ImageResource`, `BrowserAdapter`, `BrowserRenderOptions` |
| `markdown-it-docu-press/dom` | `CodeControlOptions` |
| `markdown-it-docu-press/typewriter` | `Typewriter`, `TypewriterOptions` |
| `markdown-it-docu-press/history` | `HistoryRenderer`, `HistoryMessage`, `RenderedMessage` |

```ts
import { createMarkdown, type MarkdownOptions, type StreamOptions } from "markdown-it-docu-press";

const options = { markdown: { breaks: true } } satisfies MarkdownOptions;
const settings: StreamOptions = {
  onUpdate({ html, done }) {
    if (done) console.log(html);
  },
};
const md = createMarkdown(options);
const stream = md.createStream(settings);
stream.end("**DocuPress**");
```

## Streaming and browser APIs

| Create | Return value and common operations |
| --- | --- |
| `md.createStream(options?)` on the lightweight engine | `push(delta)` accepts new text, `flush()` renders pending updates immediately, and `end(delta?)` returns the final HTML synchronously |
| `createDomSink(target)` | Import from `/dom`. Pass an `Element` to get a function you can use directly as `onUpdate` |
| `mountCodeBlocks(root, options?)` | Import from `/dom`. Add copy buttons and accessible tabs to a rendered `Document` or `HTMLElement`. Call the returned cleanup function before replacing the content |
| `createTypewriter(md, target, options?)` | Import from `/typewriter`. Call `push(delta)`, then `await end(delta?)` to wait for playback or `finish()` to reveal received text immediately |
| `createHistoryRenderer(md)` | Import from `/history`. Use `render(messages, start, end)` to get a read-only array and `clear()` to empty the cache |

Use `CodeControlOptions` to customize the `copy`, `copied`, `failed`, and `group` labels. See [code groups](/en/writing/code#groups) for the Markdown syntax.

Call `dispose()` to cancel a stream or a writer. `TypewriterOptions` accepts `incremental`, `deferHighlight`, `deferPlugins`, `onUpdate`, and `onError`. Only [regular streams](/en/engine/stream#timers) use `debounceMs` and `maxWaitMs` to schedule updates.

## StreamUpdate fields

| Field | Meaning |
| --- | --- |
| `html: string` | Complete HTML after this update |
| `patch: HtmlPatch` | Replacement operation against the previous HTML |
| `blockPatch?: BlockPatch` | Optional operation for updating part of the DOM |
| `stableLength: number` | Length of the reusable HTML prefix |
| `parsedLength: number` | Length of Markdown parsed in this update, including any reparsed text |
| `done: boolean` | Whether this is the last notification for the stream |

## Apply a patch in your UI {#patch}

`update.html` already contains the entire output. Read `patch` when you need to control which range to replace. This example reconstructs each result with strings so you can debug your own integration.

```ts
import { createMarkdown, type StreamUpdate } from "markdown-it-docu-press";

let previous = "";
function onUpdate({ html, patch, done }: StreamUpdate) {
  const { start, deleteCount, html: insert } = patch;
  previous = previous.slice(0, start) + insert
    + previous.slice(start + deleteCount);
  console.assert(previous === html);
  if (done) console.log(previous);
}

const stream = createMarkdown().createStream({ onUpdate });
stream.push("First paragraph\n\n");
stream.flush();
stream.end("Second paragraph");
```

`patch.start` and `patch.deleteCount` apply to the **previous HTML string**. Both use JavaScript UTF-16 code units and work directly with `slice`. They do not identify Markdown positions, UTF-8 bytes, or DOM nodes.

`stableLength` measures the reusable HTML prefix after this update. `parsedLength` counts the actual source length parsed, including repeated work. A completion event with no new content can have a `parsedLength` of zero.

Long blocks can also produce a `blockPatch`. `createDomSink` applies it automatically. Use one patch format per update. The string patch alone can always produce the complete result.

| `kind` | Operation |
| --- | --- |
| `table`, `list` | Keep the first `retain` data rows or list items. Replace the rest with `rows` |
| `code`, `paragraph` | Append `text` as plain text using a text node |
| `container` | Follow the last child down to the container at `depth`, where the outermost level is 1. Keep the title and the first `retain` child blocks, then replace the rest with `html` |

## Errors and cancellation

- Debounce delays must be finite and nonnegative. History ranges must contain valid integer bounds. Invalid values throw a `RangeError`.
- Wrap synchronous calls in `try/catch`. Use `onError` to log errors from scheduled renders. Cancel the network request separately with an `AbortController`.
- Create a fresh stream for each new reply once the previous stream ends. See [stream completion](/en/engine/stream#end) and [character fade-in](/en/engine/typewriter).

For YAML, the editor, API documentation, and charts, see [plugin entry points](/en/engine/plugins).
