---
title: SSE streaming
description: Send a POST request with Fetch and read Markdown deltas from server-sent events. Handle split UTF-8 characters, completion markers and cancellation.
---

Server-sent events (SSE) deliver a reply as a sequence of events. The browser extracts the `delta` field from each event and reveals the Markdown one character at a time. The reader sees the formatted reply. The `data:` prefix, JSON and end marker stay out of the page.

## Check the event format

Send `{"question":"What is DocuPress?"}` to `POST /api/events`. The response uses `text/event-stream` and UTF-8. The two message events below combine into **DocuPress**.

```text
: connected

data: {"delta":"**Docu"}

data: {"delta":"Press**"}

data: [DONE]

```

A blank line separates events. Lines beginning with a colon are comments. One network chunk can end in the middle of a line or contain several events. Reassemble complete events before parsing JSON. For endpoints that return Markdown directly, use the [Fetch example](/en/engine/fetch).

## Ask a question and show the reply {#client}

Follow the [quick start](/en/engine/quick-start) to set up a vanilla TypeScript Vite project. Start the [local mock server from the Fetch guide](/en/engine/fetch#server). Keep `<div id="app"></div>` in `index.html` and save the two TypeScript examples below as `src/main.ts` and `src/events.ts` respectively.

In `src/main.ts`, the loop `for await (const delta of readEvents(response)) writer.push(delta)` feeds each new piece of text to the writer. A Fetch POST request carries the question and accepts a cancellation signal.

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { createTypewriter } from "markdown-it-docu-press/typewriter";
import "markdown-it-docu-press/theme.css";
import { readEvents } from "./events";

document.querySelector("#app")!.innerHTML = `
  <input id="question" aria-label="Question" value="What is DocuPress?">
  <button id="send">Send</button>
  <button id="stop" disabled>Stop</button>
  <p id="status" role="status"></p>
  <article id="reply" class="dp-markdown"></article>`;

const md = createMarkdown();
const input = document.querySelector<HTMLInputElement>("#question")!;
const send = document.querySelector<HTMLButtonElement>("#send")!;
const stop = document.querySelector<HTMLButtonElement>("#stop")!;
const status = document.querySelector("#status")!;
const reply = document.querySelector("#reply")!;

send.onclick = async () => {
  const question = input.value.trim();
  if (!question) return;
  const controller = new AbortController();
  const writer = createTypewriter(md, reply);
  send.disabled = true;
  stop.disabled = false;
  status.textContent = "Receiving";
  stop.onclick = () => {
    controller.abort();
    writer.dispose();
  };

  try {
    const response = await fetch("http://localhost:8787/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
      body: JSON.stringify({ question }),
      signal: controller.signal,
    });
    for await (const delta of readEvents(response)) writer.push(delta);
    await writer.end();
    status.textContent = "Complete";
  } catch (error) {
    status.textContent = "Request failed: " + String(error);
  } finally {
    if (controller.signal.aborted) status.textContent = "Stopped";
    writer.dispose();
    stop.onclick = null;
    stop.disabled = true;
    send.disabled = false;
  }
};
```

## Parse events one at a time {#events}

Create `src/events.ts` with the following code. `TextDecoderStream` decodes UTF-8 and `lines` reassembles complete lines from the chunks. `readEvents` joins multiple `data` fields in the same event with line breaks, then extracts the new text.

```ts
async function* lines(body: ReadableStream<string>) {
  const reader = body.getReader();
  let line = "";
  let afterCR = false;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) return;
      for (const char of value) {
        const skip = afterCR && char === "\n";
        afterCR = char === "\r";
        if (skip) continue;
        if (afterCR || char === "\n") {
          yield line;
          line = "";
        } else {
          line += char;
        }
      }
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export async function* readEvents(response: Response) {
  if (!response.ok || !response.body) throw new Error("HTTP " + response.status);
  const type = response.headers.get("Content-Type")?.split(";")[0]?.trim();
  if (type?.toLowerCase() !== "text/event-stream") throw new Error("Expected an SSE response");

  let event = "";
  let data: string[] = [];
  const decoded = response.body.pipeThrough(new TextDecoderStream());
  for await (const line of lines(decoded)) {
    if (line) {
      if (line.startsWith(":")) continue;
      const colon = line.indexOf(":");
      const key = colon < 0 ? line : line.slice(0, colon);
      const value = colon < 0 ? "" : line.slice(colon + 1).replace(/^ /, "");
      if (key === "event") event = value;
      if (key === "data") data.push(value);
      continue;
    }

    const text = data.join("\n");
    if (event === "error") throw new Error(text || "Server error");
    if (event === "done" || text.trim() === "[DONE]") return;
    if (text && (!event || event === "message")) {
      const record = JSON.parse(text);
      if (typeof record?.delta !== "string") throw new Error("Missing text field delta");
      yield record.delta;
    }
    event = "";
    data = [];
  }
  throw new Error("Connection closed without an end marker");
}
```

Start the frontend and click **Send**. When the heading appears, click **Stop**. Text already on screen stays visible. Click **Send** again, wait for **Complete** and check the bold text and list.

## Connect your own service

| Service behavior | What to change or check |
| --- | --- |
| The text field is called `content` | Replace `delta` with `content` in the validation and `yield` statements. Pass only new text to avoid duplication. |
| Text events use `event: token` | Add `event === "token"` to the condition handling `message`. |
| The service uses `event: done` | The example already handles this event. Remember to end it with a blank line. |
| The connection closes without an end marker | The example throws an error. Remove the final exception only if the protocol explicitly treats connection closure as successful completion. |
| JSON parsing fails | Check that the server separates complete events with a blank line. The combined `data` lines must form valid JSON. |

This mock API uses `[DONE]`, `event: done` and `delta`. Adapt `readEvents` to your protocol and reuse the rest of the [character fade-in](/en/engine/typewriter) logic. For follow-up questions on the same page, see [multi-turn chat](/en/engine/chat).
