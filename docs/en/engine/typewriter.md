---
title: Character fade-in
description: Use createTypewriter to smooth out streamed Markdown. Push chunks, reveal received text immediately, finish a reply, or cancel playback.
---

Select **Start replay** in the [streaming playground](/en/engine/playground#demo). Each new character fades in while the characters before it stay clear. `createTypewriter` buffers network chunks, parses Markdown incrementally, and updates the browser. Reuse the engine and create a new writer with an empty container for each reply.

## Play a reply in the browser

Follow the [quick start](/en/engine/quick-start), keep `<div id="app"></div>` in `index.html`, and replace `src/main.ts` with the following code. The two chunks arrive together, but the characters still appear in sequence.

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { createTypewriter } from "markdown-it-docu-press/typewriter";
import "markdown-it-docu-press/theme.css";

const md = createMarkdown();
const target = document.querySelector("#app")!;
target.classList.add("dp-markdown");
const writer = createTypewriter(md, target);

writer.push("## DocuPress\n\nSupports **static ");
writer.push("hosting** and offline reading.");
const html = await writer.end();
console.log(html);
```

The writer parses the Markdown and updates the container. You can store the returned `html` without writing it to the page again.

Each character starts 24 ms after the previous one. Its opacity moves from 0 to 1 over 180 ms with an `ease-out` curve. The display’s refresh rate affects the exact timing. Playback resumes at the same pace when the page becomes visible again. Finished characters merge into plain text. The writer skips the animation when the browser requests reduced motion.

## Read asynchronous chunks

Use this function with a model client that returns an `AsyncIterable<string>`. Each iteration must yield only the new text. To try it locally, clear `src/main.ts` and paste the two examples in this section in order.

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { createTypewriter } from "markdown-it-docu-press/typewriter";

const engine = createMarkdown();
async function showSmoothReply(target: Element, deltas: AsyncIterable<string>) {
  const writer = createTypewriter(engine, target);
  try {
    for await (const delta of deltas) writer.push(delta);
    return await writer.end();
  } finally {
    writer.dispose();
  }
}
```

Append the following code to the same file. For real network input, replace `parts()` with a [decoded response stream](/en/engine/stream).

```ts
import "markdown-it-docu-press/theme.css";

async function* parts() {
  yield "Open **Docu";
  await new Promise(resolve => setTimeout(resolve, 400));
  yield "Press**.\n\nChoose a deployment mode.";
}

const app = document.querySelector("#app")!;
app.classList.add("dp-markdown");
await showSmoothReply(app, parts());
```

## Complete, skip, or cancel playback

| Call | Effect |
| --- | --- |
| `writer.push(text)` | Accepts new decoded text, even when chunks arrive at uneven intervals |
| `await writer.end(lastDelta?)` | Waits for all characters to fade in and returns the final HTML |
| `writer.finish()` | Reveals all received text immediately, closes input, and returns HTML synchronously |
| `writer.dispose()` | Cancels playback and releases resources. A pending `end()` resolves to an empty string |

The third argument accepts parsing options such as `deferHighlight` and `deferPlugins`, as well as `onUpdate` and `onError` callbacks. `onUpdate` reports parsing progress. Wait for `end()` for the end of playback. For long replies, you can offer a **Show now** button that stops the upstream request and calls `finish()`.

The writer briefly buffers Markdown delimiters that may still be open. Later reference definitions and other syntax that affect earlier text can still require updates to existing nodes. Let the writer manage the container’s children and keep framework updates outside it. Check the HTML produced by third-party renderers before displaying it.

The following examples show how to handle immediate display, replay, and component cleanup together.

[Frontend integration with TypeScript, Vue 3, and React](/en/engine/frontend#playback) · [Multi-turn chat](/en/engine/chat)
