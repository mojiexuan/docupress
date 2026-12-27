---
title: Fetch streaming
description: Read a UTF-8 Markdown response to a POST request, fade in an AI reply, and handle stop and retry with a local mock server.
---

Click **Send** to reveal a heading, bold text and a list one character at a time. Click **Stop** to keep the text already on screen. Send another question to try again. The example uses a local mock server and needs no API key.

## Check the response format

The browser sends `{"question":"What is DocuPress?"}` to `POST /api/chat`. The server returns UTF-8 Markdown directly in the response body.

```md
## DocuPress

Write docs in **Markdown**.

- Build a static site
- Create a portable copy
```

Decode the byte stream once. Pass newly decoded text to `writer.push(text)` and wait for `writer.end()` after the last chunk. If the response has a `Content-Type` of `text/event-stream`, use [SSE streaming](/en/engine/sse).

## Run the client in a browser {#client}

1. Follow the [quick start](/en/engine/quick-start) to set up a vanilla TypeScript Vite project and install the engine.
2. Launch the [local mock server](#server) in a separate terminal and leave it running.
3. Replace `src/main.ts` with this code. Keep the default `<div id="app"></div>` in `index.html`. Start the frontend and click **Send**.

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { createTypewriter } from "markdown-it-docu-press/typewriter";
import "markdown-it-docu-press/theme.css";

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
    const response = await fetch("http://localhost:8787/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
      signal: controller.signal,
    });
    if (!response.ok || !response.body) throw new Error("HTTP " + response.status);

    await response.body.pipeThrough(new TextDecoderStream()).pipeTo(
      new WritableStream<string>({ write(text) { writer.push(text); } }),
    );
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

`TextDecoderStream` handles multibyte characters, including emoji, split across network chunks. `pipeTo` passes each decoded chunk to the write function in order until the response ends. Reuse `md` throughout the app and create a new `writer` for each request.

## Local mock server {#server}

Save the following code as `server.mjs` in your project root and run `node server.mjs`. The server provides endpoints for both this page and the [SSE example](/en/engine/sse). It listens on localhost and accepts cross-origin requests from local HTTP development pages.

```js
import { createServer } from "node:http";
import { setTimeout as wait } from "node:timers/promises";

createServer(async (req, res) => {
  const origin = req.headers.origin;
  if (origin && !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) {
    return res.writeHead(403).end();
  }
  if (origin) res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.writeHead(204).end();

  const sse = req.url === "/api/events";
  if (req.method !== "POST" || (!sse && req.url !== "/api/chat")) {
    return res.writeHead(404).end();
  }

  let question;
  try {
    req.setEncoding("utf8");
    let body = "";
    for await (const part of req) body += part;
    question = JSON.parse(body).question;
    if (typeof question !== "string" || !question.trim()) throw new Error();
  } catch {
    return res.writeHead(400).end();
  }

  const type = sse ? "text/event-stream" : "text/markdown";
  res.writeHead(200, { "Content-Type": type + "; charset=utf-8", "Cache-Control": "no-cache" });
  const parts = question.toLowerCase().includes("offline")
    ? ["## Read offline\n\n", "Build a **portable copy**, ", "then double-click the HTML entry file."]
    : ["## DocuPress\n\n", "Write docs in **Mark", "down**.\n\n", "- Build a static site\n", "- Create a portable copy"];

  if (sse) res.write(": connected\n\n");
  for (const delta of parts) {
    if (res.destroyed) return;
    res.write(sse ? "data: " + JSON.stringify({ delta }) + "\n\n" : delta);
    await wait(250);
  }
  res.end(sse ? "data: [DONE]\n\n" : "");
}).listen(8787, "localhost");
```

Send “How can I read offline?” to get the portable build instructions. The mock server streams two predefined replies. In production, replace `parts` with text deltas from your model and keep API keys on the server.

## Connect a backend and troubleshoot

| Situation | What to do |
| --- | --- |
| Your backend runs on the same site | Use `/api/chat` and adjust the request body to match your API. |
| The request fails | Check that the mock server is running and your app is served from `http://localhost:PORT` or `http://127.0.0.1:PORT`. Inspect the HTTP status code. |
| The entire reply arrives at once | Check that the server writes continuously and the proxy streams the response without buffering it. Avoid `response.text()`, which waits for the entire body. |
| The reader clicks Stop | `abort()` cancels the network read. `dispose()` clears text waiting to play. To reveal the remaining text immediately after reception, call [`finish()`](/en/engine/typewriter). |

See [streaming Markdown](/en/engine/stream) to update the page directly from chunks. To keep each question and reply, continue to [multi-turn chat](/en/engine/chat).
