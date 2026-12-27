---
title: Frontend integration
description: Render Markdown and replay streamed replies in TypeScript, Vue 3, and React. Connect a real response stream and cancel an earlier request.
---

[Install the engine](/en/engine/quick-start) and select your framework above each code block. Each tab contains a complete example. Replace the file listed below. The first two examples work without a server.

| Project | Vite template | File to replace |
| --- | --- | --- |
| Plain TypeScript | `vanilla-ts` | `src/main.ts` |
| Vue 3 | `vue-ts` | `src/App.vue` |
| React | `react-ts` | `src/App.tsx` |

## Render a document {#render}

Pass Markdown to `md.render()` and give the output container the `dp-markdown` class. For plain TypeScript, keep `<div id="app"></div>` in `index.html`. For Vue and React, keep the entry point that Vite created.

::: code-group

```ts [TypeScript] icon=ts file=src/main.ts
import { createMarkdown } from "markdown-it-docu-press";
import "markdown-it-docu-press/theme.css";

const md = createMarkdown();
const app = document.querySelector<HTMLElement>("#app")!;
app.classList.add("dp-markdown");
app.innerHTML = md.render("## DocuPress\n\n**Markdown** works here.");
```

```vue [Vue 3] icon=vue file=src/App.vue
<script setup lang="ts">
import { computed, ref } from "vue";
import { createMarkdown } from "markdown-it-docu-press";
import "markdown-it-docu-press/theme.css";

const md = createMarkdown();
const source = ref("## DocuPress\n\n**Markdown** works here.");
const html = computed(() => md.render(source.value));
</script>

<template>
  <article class="dp-markdown" v-html="html"></article>
</template>
```

```tsx [React] icon=react file=src/App.tsx
import { createMarkdown } from "markdown-it-docu-press";
import "markdown-it-docu-press/theme.css";

const md = createMarkdown();

export default function App() {
  const html = md.render("## DocuPress\n\n**Markdown** works here.");
  return <article className="dp-markdown" dangerouslySetInnerHTML={{ __html: html }} />;
}
```

:::

Vue uses `computed` to render the source whenever it changes. React reuses an engine defined outside the component. When inserting HTML with `innerHTML`, `v-html`, or `dangerouslySetInnerHTML`, keep raw HTML disabled and check that you trust the output of any custom renderers.

## Replay a streamed reply {#playback}

Replace the previous example with the code below. A heading, bold text, and a list appear one character at a time. Select **Replay** to start over or **Show now** to stop receiving chunks and reveal everything received so far.

::: code-group

```ts [TypeScript] icon=ts file=src/main.ts
import { createMarkdown } from "markdown-it-docu-press";
import { createTypewriter } from "markdown-it-docu-press/typewriter";
import "markdown-it-docu-press/theme.css";

const app = document.querySelector<HTMLElement>("#app")!;
app.innerHTML = `
  <button id="play" type="button">Replay</button>
  <button id="full" type="button">Show now</button>
  <article class="dp-markdown"></article>
`;
const target = app.querySelector("article")!;
const md = createMarkdown();

async function* chunks(signal: AbortSignal) {
  const parts = ["## DocuPress\n\n", "Read this **guide**\n\n", "- Online\n", "- Offline"];
  for (const part of parts) {
    if (signal.aborted) return;
    yield part;
    await new Promise(resolve => setTimeout(resolve, 120));
  }
}

let stop: ((finish?: boolean) => void) | undefined;

async function play() {
  stop?.();

  const request = new AbortController();
  const writer = createTypewriter(md, target);
  stop = (finish = false) => {
    request.abort();
    if (finish) writer.finish();
    else writer.dispose();
    stop = undefined;
  };

  try {
    for await (const text of chunks(request.signal)) {
      if (request.signal.aborted) return;
      writer.push(text);
    }
    if (!request.signal.aborted) await writer.end();
  } catch (error) {
    if (!request.signal.aborted) target.textContent = String(error);
  } finally {
    writer.dispose();
    if (!request.signal.aborted) stop = undefined;
  }
}

app.querySelector("#play")!.addEventListener("click", play);
app.querySelector("#full")!.addEventListener("click", () => stop?.(true));
window.addEventListener("pagehide", () => stop?.());
void play();
```

```vue [Vue 3] icon=vue file=src/App.vue
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { createMarkdown } from "markdown-it-docu-press";
import { createTypewriter } from "markdown-it-docu-press/typewriter";
import "markdown-it-docu-press/theme.css";

const md = createMarkdown();
const output = ref<HTMLElement | null>(null);

async function* chunks(signal: AbortSignal) {
  const parts = ["## DocuPress\n\n", "Read this **guide**\n\n", "- Online\n", "- Offline"];
  for (const part of parts) {
    if (signal.aborted) return;
    yield part;
    await new Promise(resolve => setTimeout(resolve, 120));
  }
}

let stop: ((finish?: boolean) => void) | undefined;

async function play() {
  stop?.();
  const target = output.value;
  if (!target) return;

  const request = new AbortController();
  const writer = createTypewriter(md, target);
  stop = (finish = false) => {
    request.abort();
    if (finish) writer.finish();
    else writer.dispose();
    stop = undefined;
  };

  try {
    for await (const text of chunks(request.signal)) {
      if (request.signal.aborted) return;
      writer.push(text);
    }
    if (!request.signal.aborted) await writer.end();
  } catch (error) {
    if (!request.signal.aborted) target.textContent = String(error);
  } finally {
    writer.dispose();
    if (!request.signal.aborted) stop = undefined;
  }
}

onMounted(play);
onBeforeUnmount(() => stop?.());
</script>

<template>
  <button type="button" @click="play()">Replay</button>
  <button type="button" @click="stop?.(true)">Show now</button>
  <article ref="output" class="dp-markdown"></article>
</template>
```

```tsx [React] icon=react file=src/App.tsx
import { useEffect, useRef, useState } from "react";
import { createMarkdown } from "markdown-it-docu-press";
import { createTypewriter } from "markdown-it-docu-press/typewriter";
import "markdown-it-docu-press/theme.css";

const md = createMarkdown();

async function* chunks(signal: AbortSignal) {
  const parts = ["## DocuPress\n\n", "Read this **guide**\n\n", "- Online\n", "- Offline"];
  for (const part of parts) {
    if (signal.aborted) return;
    yield part;
    await new Promise(resolve => setTimeout(resolve, 120));
  }
}

export default function App() {
  const output = useRef<HTMLElement>(null);
  const finish = useRef<(() => void) | null>(null);
  const [playback, setPlayback] = useState(1);

  useEffect(() => {
    const target = output.current;
    if (!target) return;

    const request = new AbortController();
    const writer = createTypewriter(md, target);
    finish.current = () => {
      request.abort();
      writer.finish();
      finish.current = null;
    };

    async function run() {
      for await (const text of chunks(request.signal)) {
        if (request.signal.aborted) return;
        writer.push(text);
      }
      if (!request.signal.aborted) await writer.end();
    }

    void run().catch(error => {
      if (!request.signal.aborted) target.textContent = String(error);
    }).finally(() => {
      if (!request.signal.aborted) finish.current = null;
      writer.dispose();
    });

    return () => {
      finish.current = null;
      request.abort();
      writer.dispose();
    };
  }, [playback]);

  return (
    <>
      <button type="button" onClick={() => setPlayback(n => n + 1)}>Replay</button>
      <button type="button" onClick={() => finish.current?.()}>Show now</button>
      <article ref={output} className="dp-markdown" />
    </>
  );
}
```

:::

Give the writer exclusive control over the children of an empty `article`. Pass only the new text to `writer.push()` each time. The three examples differ in how they obtain the container and stop previous requests.

- **Plain TypeScript** finds the container with `querySelector`. It calls `stop` before starting a new replay and on `pagehide`.
- **Vue 3** uses a template ref in `onMounted` and stops playback in `onBeforeUnmount`. Remove `v-html` from the container so the writer can update it.
- **React** uses a `ref` for the container and lets React manage the buttons. Incrementing `playback` runs the Effect again. The writer updates the DOM without a state update for every character. Each Effect owns a request and a writer, so the extra cleanup in development under `StrictMode` only cancels the old replay.

## Read a network response {#network}

Start the [local Fetch server](/en/engine/fetch#server), then replace `chunks(signal)` in any of the examples above with this function.

```ts
async function* chunks(signal: AbortSignal) {
  const response = await fetch("http://localhost:8787/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question: "What is DocuPress?" }),
    signal,
  });
  if (!response.ok || !response.body) throw new Error("HTTP " + response.status);

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return;
      yield value;
    }
  } finally {
    reader.releaseLock();
  }
}
```

The signal cancels an earlier request. Each `yield` returns only new Markdown. If the response contains `data:` events, [decode the SSE events](/en/engine/sse) before passing their text to the writer.

**Show now** cancels the request and calls [writer.finish()](/en/engine/typewriter) to reveal all the text received so far. The rest of the response will never arrive. See [multi-turn chat](/en/engine/chat) to keep earlier replies on the page.
