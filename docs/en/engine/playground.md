---
title: Streaming playground
description: Edit Markdown in the browser, watch characters fade in and compare batched updates with synchronous rendering.
---

Click **Start playback** and watch a reply appear one character at a time. Expand the details block during playback and check whether it stays open as more text arrives. You can edit the Markdown or paste your own example.

<div class="dp-example" id="demo">
  <div class="dp-toolbar">
    <button type="button" class="dp-primary" id="play" disabled>Start playback</button>
    <button type="button" id="reset" disabled>Reset example</button>
    <label><input type="checkbox" id="fade" checked disabled> Fade in</label>
    <label><input type="checkbox" id="batch" checked disabled> Batch updates</label>
  </div>
  <div class="dp-panes">
    <label for="source"><span>Markdown</span>
      <textarea id="source" maxlength="4000" spellcheck="false" rows="12">## DocuPress&#10;&#10;Write your docs in **Markdown** for online and offline reading.&#10;&#10;::: details Open me&#10;I will stay open as more text arrives.&#10;:::&#10;&#10;- Build a static site&#10;- Package a portable copy&#10;&#10;::: tip Next step&#10;Try changing the heading or adding code.&#10;:::</textarea>
    </label>
    <section><span>Live preview</span><div class="dp-preview" id="preview"></div></section>
  </div>
  <div class="dp-stats">
    <span id="status" role="status">Loading renderer…</span>
    <span>Chunks <b id="chunks">0</b></span>
    <span>Updates <b id="updates">0</b></span>
    <span>Stable prefix <b id="stable">0</b></span>
  </div>
</div>
<script defer src="/playground.js"></script>

## Watch characters fade in

**Fade in** is enabled by default. The browser simulates an uneven network response and buffers chunks of different sizes. A new character appears every 24 ms. Its opacity goes from 0 to 1 over 180 ms with `ease-out` easing. Several characters fade in together while earlier text stays sharp.

**Chunks** counts simulated network packets. **Updates** counts notifications from the Markdown engine. Some text may still be waiting in the buffer when the last packet arrives. Playback finishes after the last character fades in.

## Compare batched and incremental updates

Turn off **Fade in** to enable the **Batch updates** switch. Use the same text to compare two update strategies.

1. Enable **Batch updates** and play once. A chunk arrives about every 24 ms. The renderer uses the default 32 ms debounce and 100 ms maximum wait. Usually there are fewer updates than chunks.
2. Disable **Batch updates** and play again. Every nonempty chunk now triggers a synchronous update. The count also includes the final `done: true` notification.
3. Watch **Stable prefix**. This is `stableLength`, measured in UTF-16 code units of the HTML string. Stable content can reuse its DOM nodes. At completion, this value equals the full HTML length.
4. Edit the source during playback or click **Stop playback** to cancel the old stream and show the full text immediately. **Reset example** restores the sample text and options.

::: details Try a link that changes earlier text
Paste the text below into the editor and play it. The last line turns the earlier bracketed text into a link. The engine falls back to parsing the full document for this update.

~~~md
Read the [DocuPress][site] documentation.

Another paragraph goes here.

[site]: https://doc.chenjiabao.com/
~~~
:::

## How the demo works

This page uses the lightweight `markdown-it-docu-press` entry for basic Markdown and built-in containers. The editor supplies all data locally. To add Shiki highlighting, charts or math when the reply ends, see the [full mode example](/en/engine/full#stream).

### Character fade-in

Send each text delta to `push()`. Wait for `end()` before releasing resources. Calling `dispose()` early stops playback.

~~~ts
import { createMarkdown } from "markdown-it-docu-press";
import { createTypewriter } from "markdown-it-docu-press/typewriter";

const md = createMarkdown();
const preview = document.getElementById("preview")!;
const writer = createTypewriter(md, preview);
try {
  writer.push("## DocuPress\n\n");
  writer.push("Write project docs in **Markdown**.");
  await writer.end();
} finally {
  writer.dispose();
}
~~~

### Standard streaming

Use the native DOM sink to update the page directly on each render notification.

~~~ts
import { createMarkdown } from "markdown-it-docu-press";
import { createDomSink } from "markdown-it-docu-press/dom";

const md = createMarkdown();
const preview = document.getElementById("preview")!;
const stream = md.createStream({
  onUpdate: createDomSink(preview),
});

stream.push("## DocuPress\n\n");
stream.push("Write project docs in **Markdown**.");
stream.end();
stream.dispose();
~~~

For a live AI response, see [streaming Markdown](/en/engine/stream) to decode network data, cancel requests and handle errors.

Start with [character fade-in](/en/engine/typewriter) to embed the effect on your own page. For a local mock server or a chat UI, choose [Fetch streaming](/en/engine/fetch), [SSE streaming](/en/engine/sse) or [multi-turn chat](/en/engine/chat).
