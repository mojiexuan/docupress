---
title: SSE 流式请求
description: 用 Fetch 发送 POST 请求，逐条读取 SSE 事件里的 Markdown 增量，支持跨包 UTF-8、结束标记和主动停止。
---

SSE（Server-Sent Events）把回复放在一条条事件里。浏览器提取事件中的 `delta` 字段后，逐字显示 Markdown。读者只看到排版后的正文，协议里的 `data:`、JSON 和结束标记都不会出现在页面上。

## 先看接口约定

向 `POST /api/events` 发送 `{"question":"介绍一下 DocuPress"}`。响应类型为 `text/event-stream`，编码为 UTF-8。下面两条正文事件拼成 **DocuPress**。

```text
: connected

data: {"delta":"**Docu"}

data: {"delta":"Press**"}

data: [DONE]

```

空行分隔事件，以冒号开头的行是注释。一个网络包可能刚好截断一行，也可能包含多条事件。先拼成完整事件，再解析 JSON。对于直接返回 Markdown 的接口，使用[普通 Fetch 示例](/engine/fetch)。

## 发送问题并显示回复 {#client}

先按[快速开始](/engine/quick-start)准备 Vite 原生 TypeScript 项目，启动 [Fetch 页的本地模拟服务](/engine/fetch#server)。保留 `index.html` 里的 `<div id="app"></div>`，将下方两个 TypeScript 代码块分别保存到 `src/main.ts` 和 `src/events.ts`。

下面是 `src/main.ts`。接入的关键是 `for await (const delta of readEvents(response)) writer.push(delta)`。本例用 Fetch 发送 POST 请求，以便传入问题和取消信号。

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { createTypewriter } from "markdown-it-docu-press/typewriter";
import "markdown-it-docu-press/theme.css";
import { readEvents } from "./events";

document.querySelector("#app")!.innerHTML = `
  <input id="question" aria-label="问题" value="介绍一下 DocuPress">
  <button id="send">发送</button>
  <button id="stop" disabled>停止</button>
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
  status.textContent = "接收中";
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
    status.textContent = "已完成";
  } catch (error) {
    status.textContent = "请求失败，" + String(error);
  } finally {
    if (controller.signal.aborted) status.textContent = "已停止";
    writer.dispose();
    stop.onclick = null;
    stop.disabled = true;
    send.disabled = false;
  }
};
```

## 逐条解析事件 {#events}

新建 `src/events.ts` 并复制以下代码。`TextDecoderStream` 负责解码 UTF-8，`lines` 把分片还原为一行行文本。`readEvents` 把同一条事件的多个 `data` 字段用换行符连接，再取出新增的正文。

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
  if (type?.toLowerCase() !== "text/event-stream") throw new Error("响应类型应为 SSE");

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
    if (event === "error") throw new Error(text || "服务端出错");
    if (event === "done" || text.trim() === "[DONE]") return;
    if (text && (!event || event === "message")) {
      const record = JSON.parse(text);
      if (typeof record?.delta !== "string") throw new Error("缺少文本字段 delta");
      yield record.delta;
    }
    event = "";
    data = [];
  }
  throw new Error("连接已断开，未收到结束标记");
}
```

启动前端，点击“发送”。标题出现后点击“停止”，页面会保留已经显示的文字。再发送一次，等待状态变为“已完成”，检查加粗和列表是否正确显示。

## 对接自己的服务

| 服务约定或现象 | 修改或检查位置 |
| --- | --- |
| 正文字段叫 `content` | 将校验和 `yield` 中的 `delta` 一起改成 `content`。只传新增部分，避免重复显示 |
| 正文事件带有 `event: token` | 在处理 `message` 的条件中加入 `event === "token"` |
| 服务使用 `event: done` | 示例已支持。结束事件也需要用空行收尾 |
| 连接断开时没有结束标记 | 示例会报错。只有在服务明确约定以连接关闭表示成功时，才移除最后的异常 |
| JSON 解析失败 | 检查服务是否把每个完整事件用空行分开。多行 `data` 合并后需要组成合法 JSON |

`[DONE]`、`event: done` 和 `delta` 是这里选用的接口约定。实际接入时按服务端协议调整 `readEvents`，其余[逐字淡入](/engine/typewriter)逻辑可以复用。要在一个页面上连续提问，参阅 [AI 多轮对话](/engine/chat)。

<script defer src="/engine-guide.js"></script>
