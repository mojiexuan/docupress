---
title: Streaming Markdown
description: Append Markdown deltas with createStream, batch frequent updates, keep stable DOM nodes, and release the stream when the user stops.
---

Use `createStream()` to show each part of a reply as soon as possible. For a steady reading pace, try [character fade-in](/en/engine/typewriter). Compare both in the [playground](/en/engine/playground#demo).

Suppose a model sends `**A` and then `**`. The first chunk looks like plain text. The closing markers in the second chunk turn the **A** into bold text. Rendering the chunks separately and concatenating their HTML would miss this change.

`md.createStream()` accepts consecutive pieces of Markdown. It batches nearby updates and reuses finished blocks where possible. **Create one stream per reply and pass only new text to `push()`.**

This guide uses the lightweight `createMarkdown()` entry, whose `stream.end()` returns HTML synchronously. To render formulas, charts, the table of contents and highlighted code at the end, see [streaming in full mode](/en/engine/full#stream). In full mode, call `await stream.end()` before disposing of the stream.

## Render in the browser

Follow the [quick start](/en/engine/quick-start). Replace `<div id="app"></div>` in `index.html` with `<article id="reply" class="dp-markdown"></article>`. Replace `src/main.ts` with the example below. It accepts an async iterator of strings, so you can start with the local data and swap in your model client later.

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { createDomSink } from "markdown-it-docu-press/dom";
import "markdown-it-docu-press/theme.css";

const md = createMarkdown();

async function showReply(target: Element, deltas: AsyncIterable<string>) {
  const stream = md.createStream({
    debounceMs: 32,
    maxWaitMs: 100,
    onUpdate: createDomSink(target),
    onError: error => console.error("Scheduled render failed", error),
  });

  try {
    for await (const delta of deltas) stream.push(delta);
    return stream.end();
  } finally {
    stream.dispose();
  }
}

async function* demo() {
  for (const text of ["::: details Show more\n", "First paragraph\n:::\n\n", "**Second", " paragraph**"]) {
    yield text;
    await new Promise(resolve => setTimeout(resolve, 300));
  }
}

const target = document.querySelector("#reply")!;
showReply(target, demo()).catch(console.error);
```

`createDomSink(target)` returns a function you can pass directly to `onUpdate`. Its first update replaces the existing contents of the target. Subsequent updates keep nodes in stable regions where possible, preserving event listeners and open `details` elements.

- **Framework-managed views.** Update state from `update.html` in `onUpdate` or pass `patch` to your own view logic.
- **Engine-managed views.** Let the framework mount the outer element only. Create a fresh DOM sink per stream. Deliver every event in order and let the sink own the children.
- **Server rendering.** Read the HTML returned by `stream.end()` from the main entry. The DOM sink requires a real `Element`.

The DOM sink does not sanitize unsafe HTML. If your app sanitizes the whole document, render the sanitized result in your own view. Editing `update.html` invalidates the offsets in the original patch.

## Decode and cancel a response {#decode}

If the server returns UTF-8 Markdown directly, pass the generator below to `showReply`. Reuse one decoder for the whole response because a character or emoji may span network packets.

```ts
async function* readMarkdown(response: Response) {
  if (!response.ok || !response.body) {
    throw new Error("Could not read reply. HTTP " + response.status);
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      yield decoder.decode(value, { stream: true });
    }
    yield decoder.decode();
  } finally {
    reader.releaseLock();
  }
}
```

In the same module, call `showReply(target, readMarkdown(response))`. For SSE or newline-delimited JSON, assemble complete events according to the protocol, parse the fields and pass only the body deltas to `push`. Network packets and events can have different boundaries.

To stop a request, abort the signal passed to `fetch` with `AbortController`. A read error exits the example loop and `finally` releases the stream. If your app has a Stop button, cancel the upstream source and call `dispose()`. Disposing of the renderer leaves the network connection and existing DOM untouched.

For a complete request with a Stop button, choose [Fetch streaming](/en/engine/fetch) or [SSE streaming](/en/engine/sse) according to the response format.

## Tune update frequency {#timers}

| `StreamOptions` property | Default | Behavior |
| --- | --- | --- |
| `debounceMs` | `32` | Restarts the wait on every nonempty chunk |
| `maxWaitMs` | `100` | Limits the wait from the first chunk of the batch, even under continuous input |
| `incremental` | Depends on configuration | Caches completed blocks. Set to `false` to render the whole document at every flush |
| `deferHighlight` | `false` | With native fences and `markdown.highlight`, waits for a standalone block to close or the stream to end before highlighting |
| `deferPlugins` | `false` | With `setup`, uses a basic preview and runs the configured parser on the entire document at the end |
| `onUpdate` | Optional | Receives `StreamUpdate`, including the final event |
| `onError` | Optional | Receives errors from timer-triggered renders |

The first timer to expire triggers a flush. If chunks arrive every 20 ms without a pause, the defaults commit a batch after about 100 ms. The event loop and time spent rendering affect the exact timing.

Setting either delay to zero makes `push` process nonempty chunks synchronously. A negative delay, `NaN` or infinity raises a `RangeError` when the stream is created. Catch errors from `flush()`, `end()` and synchronous `push()` with `try/catch`.

## Commit and finish {#end}

| Method or property | Behavior |
| --- | --- |
| `push(delta)` | Appends text. An empty string triggers no update |
| `stream.html` | Last committed HTML. Pending chunks may still be waiting |
| `flush()` | Commits pending text immediately and returns the current HTML. With no new input it sends no event |
| `end(lastDelta?)` | Appends optional final text, commits and returns the complete HTML. Sends one `done: true` event even if nothing was pending |
| `dispose()` | Cancels timers and releases source and HTML caches without a completion event |

`end()` releases the source and callbacks but retains the final HTML. Call `end()` again without arguments to retrieve it without another notification. After completion or disposal, calling `push` or passing nonempty text to `end` throws. Save the final HTML before `dispose()`.

## Inspect three updates

After [installing the engine](/en/engine/quick-start), run this example in a browser or Node.js. Zero debounce makes each update visible. Try the [playground](/en/engine/playground) for continuous input.

```ts
import { createMarkdown } from "markdown-it-docu-press";

const md = createMarkdown();
const stream = md.createStream({
  debounceMs: 0,
  onUpdate({ patch, parsedLength, done }) {
    console.log(patch, parsedLength, done);
  },
});

stream.push("Hi\n\n");
stream.push("**A");
const html = stream.end("**");
console.log(html === md.render("Hi\n\n**A**")); // true
```

| Input | Length parsed | Patch offset | Length removed | HTML inserted |
| --- | ---: | ---: | ---: | --- |
| `"Hi\n\n"` | 4 | 0 | 0 | `<p>Hi</p>\n` |
| `"**A"` | 3 | 10 | 0 | `<p>**A</p>\n` |
| `"**"` | 5 | 10 | 11 | `<p><strong>A</strong></p>\n` |

A blank line ends the first paragraph. Both later updates preserve it. The last chunk contains two asterisks, yet the parser reads five characters because it needs to reinterpret the entire last paragraph.

## Apply patches in your own view

For a complete HTML string, read `update.html`. For partial view updates, see [string and block patches](/en/engine/api#patch).

## What needs reparsing?

Appending a table row usually changes only the tail. A new link definition at the end can affect the first paragraph. See [performance and optimization](/en/engine/performance) for the reuse boundaries and benchmarks.

## Run global plugins at completion {#defer-plugins}

When `setup` adds rules for a table of contents or footnotes, each flush processes the full document by default. If you only need their final output, try the [global heading count example](/en/engine/performance#defer-plugins).

## Fade in a reply {#typewriter}

`createTypewriter(md, target)` manages the stream internally. Feed it decoded text and [wait for the fade-in with `await writer.end()`](/en/engine/typewriter).

## Load previous messages {#history}

[Load completed messages in batches](/en/engine/history) according to the visible range. Only the active reply needs a stream.

## Measure your own workload

Send the same chunks through full-document and incremental rendering. Compare total parsed length, elapsed time and final HTML with the [benchmark script](/en/engine/performance#benchmark).
