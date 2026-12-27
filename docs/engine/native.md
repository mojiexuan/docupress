---
title: 原生 TypeScript
description: 在 Vite 的原生 TypeScript 项目（`vanilla-ts` 模板）中显示 Markdown，用两个按钮切换全文显示和 AI 逐字回放。
---

页面打开后，一条包含标题、粗体和列表的回复逐字出现。点击“立即显示”可以停止接收并显示已收到的文字，点击“逐字回放”可以从头再看一次。示例使用本地文字，无需后端。

## 先显示一段正文

在 Vite 的原生 TypeScript 项目中[安装渲染引擎](/engine/quick-start)，保留 `index.html` 里的 `<div id="app"></div>`。将以下代码放入 `src/main.ts`。

```ts
import { createMarkdown } from "markdown-it-docu-press";
import "markdown-it-docu-press/theme.css";

const md = createMarkdown();
const app = document.querySelector<HTMLElement>("#app")!;
app.classList.add("dp-markdown");
app.innerHTML = md.render("## DocuPress\n\n支持 **Markdown**。");
```

## 加上逐字回放

用下方完整示例替换 `src/main.ts`。两个按钮共用一个容器，每次回放都先停止上一次输出。

```ts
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

## 换成网络响应 {#network}

启动 [Fetch 示例的本地服务](/engine/fetch#server)，只替换上例的 `chunks` 函数。这个函数也可以直接放进 Vue 或 React 的回放示例。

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

<script defer src="/engine-guide.js"></script>
