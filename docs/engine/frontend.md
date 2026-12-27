---
title: 前端接入
description: 在原生 TypeScript、Vue 3 和 React 中渲染 Markdown，逐字回放 AI 回复，接收网络分片并取消旧请求。
---

选好项目类型，[安装渲染引擎](/engine/quick-start)，再点击代码区上方对应的标签。每个标签都是一份完整示例，可以直接替换表中的文件。前两个示例使用本地文字，无需后端。

| 项目 | Vite 模板 | 替换文件 |
| --- | --- | --- |
| 原生 TypeScript | `vanilla-ts` | `src/main.ts` |
| Vue 3 | `vue-ts` | `src/App.vue` |
| React | `react-ts` | `src/App.tsx` |

## 先显示一段正文 {#render}

把 Markdown 交给 `md.render()`，用 `dp-markdown` 包裹输出。原生项目保留 `index.html` 里的 `<div id="app"></div>`。Vue 和 React 项目保留模板自带的入口文件。

::: code-group

```ts [TypeScript] icon=ts file=src/main.ts
import { createMarkdown } from "markdown-it-docu-press";
import "markdown-it-docu-press/theme.css";

const md = createMarkdown();
const app = document.querySelector<HTMLElement>("#app")!;
app.classList.add("dp-markdown");
app.innerHTML = md.render("## DocuPress\n\n支持 **Markdown**。");
```

```vue [Vue 3] icon=vue file=src/App.vue
<script setup lang="ts">
import { computed, ref } from "vue";
import { createMarkdown } from "markdown-it-docu-press";
import "markdown-it-docu-press/theme.css";

const md = createMarkdown();
const source = ref("## DocuPress\n\n支持 **Markdown**。");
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
  const html = md.render("## DocuPress\n\n支持 **Markdown**。");
  return <article className="dp-markdown" dangerouslySetInnerHTML={{ __html: html }} />;
}
```

:::

Vue 用 `computed` 跟踪原文变化，React 把引擎放在组件外，重新渲染时复用实例。使用 `innerHTML`、`v-html` 或 `dangerouslySetInnerHTML` 时，请保持原始 HTML 关闭，并确认自定义渲染器输出的 HTML 可信。

## 加上逐字回放 {#playback}

用下面的完整示例替换上一段。打开页面后，标题、粗体和列表会逐字出现。点击“逐字回放”重新开始，点击“立即显示”停止接收新文字并显示已收到的全部内容。

::: code-group

```ts [TypeScript] icon=ts file=src/main.ts
import { createMarkdown } from "markdown-it-docu-press";
import { createTypewriter } from "markdown-it-docu-press/typewriter";
import "markdown-it-docu-press/theme.css";

const app = document.querySelector<HTMLElement>("#app")!;
app.innerHTML = `
  <button id="play" type="button">逐字回放</button>
  <button id="full" type="button">立即显示</button>
  <article class="dp-markdown"></article>
`;
const target = app.querySelector("article")!;
const md = createMarkdown();

async function* chunks(signal: AbortSignal) {
  const parts = ["## DocuPress\n\n", "这份 **文档** 可以\n\n", "- 在线浏览\n", "- 离线阅读"];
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
  const parts = ["## DocuPress\n\n", "这份 **文档** 可以\n\n", "- 在线浏览\n", "- 离线阅读"];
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
  <button type="button" @click="play()">逐字回放</button>
  <button type="button" @click="stop?.(true)">立即显示</button>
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
  const parts = ["## DocuPress\n\n", "这份 **文档** 可以\n\n", "- 在线浏览\n", "- 离线阅读"];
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
      <button type="button" onClick={() => setPlayback(n => n + 1)}>逐字回放</button>
      <button type="button" onClick={() => finish.current?.()}>立即显示</button>
      <article ref={output} className="dp-markdown" />
    </>
  );
}
```

:::

让更新器独占空的 `article`，每次只把新增文字传给 `writer.push()`。三个项目的差别在于如何取得容器、何时停止旧请求。

- **原生 TypeScript** 用 `querySelector` 找到容器。每次回放前和页面触发 `pagehide` 时，调用 `stop` 清理上一轮。
- **Vue 3** 在 `onMounted` 中通过模板引用取得容器，在 `onBeforeUnmount` 中停止回放。该容器的子节点由更新器管理，移除 `v-html`。
- **React** 用 `ref` 取得容器，由 React 管理按钮。每次增加 `playback` 都会重新运行 Effect，无需逐字更新状态。每轮 Effect 单独持有请求和更新器，`StrictMode` 在开发环境中额外执行的清理只会取消旧的一轮。

## 换成网络响应 {#network}

启动 [Fetch 示例的本地服务](/engine/fetch#server)，将上面任一版本的 `chunks(signal)` 函数替换为以下代码。

```ts
async function* chunks(signal: AbortSignal) {
  const response = await fetch("http://localhost:8787/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question: "介绍一下 DocuPress" }),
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

`signal` 用来取消旧请求，`yield` 每次只返回新增的 Markdown。如果接口发送的是 `data:` 事件，先按 [SSE 事件流](/engine/sse)的格式提取正文。

“立即显示”会先取消上游输入，再调用 [writer.finish()](/engine/typewriter) 显示已收到的全部文字。还没收到的部分不会补全。每条回复单独保留在页面上的做法见[多轮对话](/engine/chat)。
