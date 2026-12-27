---
title: Multi-turn AI chat
description: Build a Markdown chat in TypeScript with follow-up questions and a Stop button. Keep visible messages separate from the context sent to the model.
---

Click **I want a portable build**. Wait for the reply, then click **Which command?**. Repeat the experiment with **I want a static site**. This demo simulates model output locally, so it needs no backend or API key.

<div class="dp-chat" id="demo">
  <div id="app"></div>
  <div class="dp-prompts" aria-label="Try these questions">
    <button type="button">I want a portable build</button>
    <button type="button">Which command?</button>
    <button type="button">I want a static site</button>
  </div>
</div>
<script defer src="/playground.js"></script>

The previous turn determines which command the assistant suggests. A portable build uses `docupress build docs --mode portable`. A static site uses `docupress build docs`.

## Copy the example into your project

Install the engine using the [quick start](/en/engine/quick-start). In a vanilla TypeScript Vite project, keep `<div id="app"></div>` in `index.html` and replace `src/main.ts` with the following code.

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { createTypewriter } from "markdown-it-docu-press/typewriter";
import "markdown-it-docu-press/theme.css";

type Message = { role: "user" | "assistant"; content: string };
const md = createMarkdown();
const context: Message[] = [];

document.querySelector("#app")!.innerHTML = `
  <h2>DocuPress deployment assistant</h2>
  <section id="messages"></section>
  <form>
    <input id="question" aria-label="Question" placeholder="I want a portable build" required>
    <button id="send" type="submit">Send</button>
    <button id="stop" type="button" disabled>Stop</button>
  </form>`;

const messages = document.querySelector("#messages")!;
const input = document.querySelector<HTMLInputElement>("#question")!;
const send = document.querySelector<HTMLButtonElement>("#send")!;
const stop = document.querySelector<HTMLButtonElement>("#stop")!;

async function* reply(turns: Message[], signal: AbortSignal) {
  const question = turns.at(-1)!.content.toLowerCase();
  const previous = turns.at(-2)?.content ?? "";
  const portable = question.includes("portable") ||
    (!question.includes("static") && previous.includes("Portable build"));
  const mode = portable ? "Portable build" : "Static site";
  const command = portable ? "docupress build docs --mode portable" : "docupress build docs";
  const hint = portable ? "Double-click the HTML file to read offline." : "Upload the build to a static host.";
  const answer = question.includes("command") ? "Run `" + command + "`." : hint;

  for (const part of ["**" + mode + "**\n\n", answer]) {
    await new Promise(resolve => setTimeout(resolve, 160));
    if (signal.aborted) return;
    yield part;
  }
}

document.querySelector("form")!.onsubmit = async event => {
  event.preventDefault();
  const question = input.value.trim();
  if (!question || send.disabled) return;

  const user: Message = { role: "user", content: question };
  const prompt = document.createElement("p");
  prompt.textContent = "You: " + question;
  const output = document.createElement("article");
  if (!messages.closest(".dp-markdown")) output.className = "dp-markdown";
  messages.append(prompt, output);
  input.value = "";
  send.disabled = true;
  stop.disabled = false;

  const request = new AbortController();
  const writer = createTypewriter(md, output);
  stop.onclick = () => {
    request.abort();
    writer.dispose();
  };

  try {
    let content = "";
    for await (const delta of reply([...context, user], request.signal)) {
      if (request.signal.aborted) break;
      content += delta;
      writer.push(delta);
    }
    await writer.end();
    if (!request.signal.aborted) {
      context.push(user, { role: "assistant", content });
      if (context.length > 12) context.splice(0, 2);
    }
  } catch (error) {
    if (!request.signal.aborted) {
      output.textContent = "Reply failed. Please try again.";
      console.error(error);
    }
  } finally {
    writer.dispose();
    if (request.signal.aborted) output.textContent = "Stopped";
    stop.onclick = null;
    stop.disabled = true;
    send.disabled = false;
    input.focus();
  }
};
```

## Test cancellation and follow-up questions

1. Send “I want a portable build” and wait for **Send** to become available again.
2. Send “I want a static site” and click **Stop** before the reply finishes.
3. Ask “Which command?” again. The assistant still suggests a portable build because the canceled turn never entered the model context.

The page reuses a single `md` instance. Each reply gets its own element and [character fade-in writer](/en/engine/typewriter). Stopping cancels both incoming data and playback. The next turn can begin after cleanup.

## Connect a model

Keep the UI and submission logic and replace only `reply(turns, signal)`. Send `JSON.stringify({ messages: turns })` to your backend and pass `signal` to `fetch`. The backend keeps the model credentials private, reads `role` and `content` in chronological order and returns text deltas.

Choose the decoder for [Fetch streaming](/en/engine/fetch) or [SSE](/en/engine/sse) and `yield` each delta to the caller. The sample servers in those guides accept a single `question`. For multi-turn chat, update your backend to accept `messages`.

## Visible history and model context

- **Visible history** determines what the reader sees. This example keeps every question and reply. For a long conversation, use a [message window](/en/engine/history) to mount only the visible range.
- **Model context** determines what goes into the next request. This example sends the last six complete turns plus the current question. Keep the original Markdown of each reply to preserve formatting and avoid sending UI markup to the model.
