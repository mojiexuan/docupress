---
title: Message history
description: Page through long conversations with createHistoryRenderer, reuse overlapping messages and limit the number of DOM nodes.
---

When opening a conversation with thousands of messages, show the most recent screen first. On each page change, render only the messages entering view. Use a separate [stream](/en/engine/stream) or [character fade-in](/en/engine/typewriter) for the active reply.

## Load a window of messages {#history}

Render the visible range and a small buffer around it. This example opens the last 20 messages. Moving up by one message reuses the overlapping results.

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { createHistoryRenderer, type HistoryMessage } from "markdown-it-docu-press/history";

const history = createHistoryRenderer(createMarkdown());
const messages: HistoryMessage[] = Array.from({ length: 5000 }, (_, i) => ({
  id: i,
  source: "## Reply " + (i + 1) + "\n\nHere is the **body**.",
}));

const latest = history.render(messages, 4980, 5000);
const previous = history.render(messages, 4979, 4999);
console.log(previous[1] === latest[0]); // true
console.log(previous[0].html);
history.clear(); // Release the window when leaving the conversation.
```

`render(messages, start, end)` accepts integer indices, including `start` and excluding `end`. Use a unique string or finite number as each `id`. A message in both windows reuses its result object if `id` and `source` are unchanged. Only the most recent successful window stays cached. Call `clear()` before rendering if external dependencies change.

Your view calculates the visible range, reuses elements by `id`, removes nodes outside the window and maintains scroll position. Replacing the entire history through `innerHTML` loses that state. Attach a separate stream to the active reply.

## Browse 5,000 messages

Set up a vanilla TypeScript project with the [quick start](/en/engine/quick-start) and replace `src/main.ts` with this code. Each click moves 10 messages while keeping at most 20 on the page. Expand a message in the middle, then click **Older**. Messages still in view stay expanded.

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { createHistoryRenderer } from "markdown-it-docu-press/history";
import "markdown-it-docu-press/theme.css";

const messages = Array.from({ length: 5000 }, (_, i) => ({
  id: i,
  source: "::: details Message " + (i + 1) + "\nRead the **DocuPress** guide.\n:::",
}));
const history = createHistoryRenderer(createMarkdown());
const app = document.querySelector("#app")!;
app.innerHTML = `<button id="older">Older</button> <button id="newer">Newer</button>
  <span id="range"></span><section class="dp-markdown"></section>`;
const list = app.querySelector("section")!;
const older = app.querySelector<HTMLButtonElement>("#older")!;
const newer = app.querySelector<HTMLButtonElement>("#newer")!;
const rows = new Map<string | number, HTMLElement>();
const size = 20;
const last = Math.max(0, messages.length - size);
let start = last;

function show(offset: number) {
  start = Math.min(last, Math.max(0, offset));
  const end = Math.min(start + size, messages.length);
  const visible = history.render(messages, start, end);
  const ids = new Set(visible.map(row => row.id));
  for (const [id, node] of rows) {
    if (!ids.has(id)) {
      node.remove();
      rows.delete(id);
    }
  }
  visible.forEach(({ id, html }, index) => {
    let node = rows.get(id);
    if (!node) {
      node = document.createElement("article");
      node.innerHTML = html;
      rows.set(id, node);
    }
    const current = list.children.item(index);
    if (current !== node) list.insertBefore(node, current);
  });
  older.disabled = start === 0;
  newer.disabled = end === messages.length;
  app.querySelector("#range")!.textContent = visible.length
    ? "Messages " + (start + 1) + "–" + end : "No messages";
}

older.onclick = () => show(start - 10);
newer.onclick = () => show(start + 10);
show(last);
```

The example keeps each message body fixed. To edit a message, remove its element and delete the entry from `rows`, then call `show(start)`. The engine renders the new `source`.

## Control memory use

- This demo generates 5,000 source strings so you can reproduce the example locally. In a real conversation, fetch the source a page at a time.
- When leaving the conversation, dispose of the active reply stream, call `history.clear()` and release any references to elements and messages held by the view.
- The rendering window only controls what appears on screen. See [multi-turn chat](/en/engine/chat) to choose which turns to send with the next request.
