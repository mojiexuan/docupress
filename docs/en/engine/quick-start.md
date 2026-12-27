---
title: Markdown engine quick start
description: Install the engine, render a styled reply in the browser, and reveal the same text one character at a time.
---

Try both displays with one local message. Render the heading and list all at once, then watch each character fade in. You can also [try the interactive demo](/en/engine/playground#demo). No backend or API key is required.

## Set up a project

Use an existing TypeScript project or start with Vite’s `vanilla-ts` template. For Vue 3 or React, replace `vanilla-ts` with `vue-ts` or `react-ts`, install the engine, and follow [Frontend integration](/en/engine/frontend).

```bash
npm create vite@latest docupress-demo -- --template vanilla-ts
cd docupress-demo
```

In the project root, install the engine and start the development server. Open the local URL printed in your terminal.

::: code-group

```bash [npm] icon=npm
npm install markdown-it-docu-press@^2.2.1
npm run dev
```

```bash [pnpm] icon=pnpm
pnpm add markdown-it-docu-press@^2.2.1
pnpm dev
```

```bash [yarn] icon=yarn
yarn add markdown-it-docu-press@^2.2.1
yarn dev
```

```bash [bun] icon=bun
bun add markdown-it-docu-press@^2.2.1
bun run dev
```

:::

This page uses the lightweight entry point and the template’s `<div id="app"></div>`. For math, charts, a table of contents, and syntax highlighting, go to [full rendering in the browser](/en/engine/full#browser). For HTML output in Node.js, skip the frontend setup and start with [basic rendering](/en/engine/basic).

## Render a styled document

Replace `src/main.ts` with this code. You should see the heading “Publish your docs” and two list items, with “static site” in bold.

```ts [src/main.ts] icon=ts
import { createMarkdown } from "markdown-it-docu-press";
import "markdown-it-docu-press/theme.css";

const md = createMarkdown();
const app = document.querySelector("#app")!;
app.classList.add("dp-markdown");
app.innerHTML = md.render("## Publish your docs\n\n- Build the **static site**\n- Package the portable site");
```

The default theme requires two steps. Import `theme.css` and add the `dp-markdown` class to the output container. Check both if the result looks unstyled.

## Fade in characters

Replace `src/main.ts` with the following example. The two `push()` calls simulate incoming chunks. Reload the page to replay the message.

```ts [src/main.ts] icon=ts
import { createMarkdown } from "markdown-it-docu-press";
import { createTypewriter } from "markdown-it-docu-press/typewriter";
import "markdown-it-docu-press/theme.css";

const app = document.querySelector("#app")!;
app.classList.add("dp-markdown");
const writer = createTypewriter(createMarkdown(), app);
writer.push("## Publish your docs\n\n- Build the **static site**\n");
writer.push("- Package the portable site");
await writer.end();
```

Pass only **new text** on each call. `end()` waits for the last character to appear. Let the writer manage the container during playback and avoid assigning to `innerHTML` at the same time.

## Next steps

- [Fetch a Markdown response](/en/engine/fetch) if the endpoint sends plain Markdown.
- [Read an SSE stream](/en/engine/sse) if the response uses `text/event-stream`.
- [Build a multi-turn chat](/en/engine/chat) to stop generation, ask follow-up questions, and keep a message history.
- [Stream without animation](/en/engine/stream) to show chunks as soon as they arrive.
- [Export the final Markdown](/en/engine/export) to HTML, PDF, Word, or PNG once the reply is complete.
