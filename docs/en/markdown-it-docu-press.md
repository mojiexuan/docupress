---
title: markdown-it-docu-press
description: Render articles, stream AI replies, browse message history, and export Markdown to HTML, PDF, Word, or PNG with TypeScript.
---

Use one engine to publish articles, preview edits, or stream AI replies. The core runs in browsers and Node.js. Your application controls the layout and components.

[Quick start](/en/engine/quick-start) · [Try character fade-in](/en/engine/playground#demo)

- [Render a complete document](/en/engine/basic) with `md.render()`.
- [Render as chunks arrive](/en/engine/stream) with `md.createStream()`, which batches chunks and reuses existing nodes.
- [Fade in each character](/en/engine/typewriter) with `createTypewriter()` to smooth out bursts of text from an AI service.
- [Save an article or a finished reply](/en/engine/export) with `createExporter()`.

## Installation and usage {#install}

Install the engine in your application directory. DocuPress 2.2.1 already uses the full engine. If you are writing for a DocuPress site, skip installation and go to [Getting started](/en/started) or [Markdown extensions](/en/markdown).

```bash
npm install markdown-it-docu-press@^2.2.1
```

| Entry point | When to use it | Example |
| --- | --- | --- |
| [Full rendering](/en/engine/full) · `/full` | Articles with Shiki, KaTeX, ECharts, PlantUML, API documentation, a table of contents, or footnotes | `await md.render(source)` |
| [Lightweight rendering](/en/engine/basic) · main entry point | Synchronous HTML, tokens, and character fade-in. Includes tables, strikethrough, and five built-in callout and disclosure containers | `md.render(source)` |
| [Document export](/en/engine/export) · `/export` | Standalone HTML, PDF, editable Word documents, or full-length PNG images from the same Markdown | `await createExporter().parse(source).toHTML()` |

The full engine generates the article and outline together without installing extra authoring plugins.

```js
import { createFullMarkdown } from "markdown-it-docu-press/full";

const md = await createFullMarkdown();
const { content, outline } = await md.renderPage("## Area\n\n$S = \\pi r^2$");
console.log(content, outline);
```

In a frontend application, import `markdown-it-docu-press/full.css` and add `dp-markdown` to your container. To stream an article, [show a lightweight preview and switch to the full render when the stream ends](/en/engine/full#stream).

## Render your first message

This example uses the lightweight entry point. In a plain TypeScript project created with Vite, keep `<div id="app"></div>` and replace `src/main.ts` with the following code. The heading and body fade in one character at a time. The pairs of asterisks in the two chunks form a single bold phrase.

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { createTypewriter } from "markdown-it-docu-press/typewriter";
import "markdown-it-docu-press/theme.css";

const md = createMarkdown();
const target = document.querySelector("#app")!;
target.classList.add("dp-markdown");

const writer = createTypewriter(md, target);
writer.push("## DocuPress\n\nUse **Markdown");
writer.push("** to document your first project.");
await writer.end();
```

For an existing article, use `target.innerHTML = md.render(source)`. For another framework, choose the corresponding example below and replace its entry file.

## Find an example

| Goal | Guide |
| --- | --- |
| Display a reply inside an existing page or component | [TypeScript, Vue 3, and React](/en/engine/frontend) |
| Receive a streamed response | [Fetch response bodies](/en/engine/fetch) · [SSE events](/en/engine/sse) |
| Ask follow-up questions, stop generation, or browse older messages | [Multi-turn chat](/en/engine/chat) · [Message history](/en/engine/history) |
| Configure a theme, disclosure panel, or code preview | [Styles and themes](/en/engine/styles) · [Custom components](/en/engine/components) |
| Render articles with an outline, math, and charts | [Full rendering](/en/engine/full) |
| Save an article or AI reply as a file | [HTML, PDF, Word, and PNG examples](/en/engine/export) |
| Read YAML, preview edits, or customize charts | [Plugins](/en/engine/plugins) |
| Look up types, performance, or migration steps | [API reference](/en/engine/api) · [Performance](/en/engine/performance) · [Migrating from 1.x](/en/engine/migration) |

## Configure an instance {#config}

Each call to `createMarkdown()` creates an independent instance. Reuse an instance across messages with the same rules. See [configuration](/en/engine/basic#config) for line breaks, automatic links, and custom CSS classes. Give each in-progress reply a separate stream.

## Parse before rendering

To edit the document before display, extract links, or build a native UI, use `parse()` and `renderTokens()` as shown in [working with tokens](/en/engine/basic#tokens).

## Page templates {#templates}

The standalone core generates article content. The host application supplies the layout. If your project used `render` to load Nunjucks files or `renderTemplate` to render template strings, follow the [1.x migration guide](/en/engine/migration) to separate the two steps. You can also use a [DocuPress theme](/en/guide/theme) to generate a complete page.

## Core API at a glance

The following methods belong to the lightweight `createMarkdown()` entry point. For asynchronous rendering, see the [`/full` API](/en/engine/api#full).

| Method | Returns | Use |
| --- | --- | --- |
| `md.render(source, env?)` | `string` | Render all content at once |
| `md.renderInline(source, env?)` | `string` | Parse inline syntax only |
| `md.parse(source, env?)` | `Token[]` | Inspect or change the document structure |
| `md.renderTokens(tokens, env?)` | `string` | Render existing tokens to HTML |
| `md.createStream(options?)` | `MarkdownStream` | Receive chunks and return full HTML or incremental patches |

See the [API reference](/en/engine/api) for entry points, callback arguments, and return types.
