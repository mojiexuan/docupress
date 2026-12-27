---
title: Fetch 流式请求
description: 从 POST 响应中逐步读取 UTF-8 Markdown，显示逐字淡入的 AI 回复，处理停止与重试。附可在本机运行的模拟接口。
---

点击“发送”，页面会逐字显示标题、加粗的正文和列表。点击“停止”，已显示的文字会留下，随后可以重新发送。示例使用本地模拟回复，无需 API 密钥。

## 先确认返回格式

浏览器向 `POST /api/chat` 发送 `{"question":"介绍一下 DocuPress"}`。服务端直接返回 UTF-8 Markdown 正文，例如下面这段内容。

```md
## DocuPress

用 **Markdown** 编写文档。

- 生成静态网站
- 打包便携版
```

这种接口只需解码一次字节流，把每次读到的新文字传给 `writer.push(text)`，读完后等待 `writer.end()`。如果响应的 `Content-Type` 是 `text/event-stream`，请用 [SSE 流式请求](/engine/sse)。

## 在浏览器里运行 {#client}

1. 按[快速开始](/engine/quick-start)准备 Vite 原生 TypeScript 项目并安装渲染引擎。
2. 启动下方的[本地模拟服务](#server)，让它在单独的终端中运行。
3. 用下面的代码替换 `src/main.ts`。保留 Vite 默认的 `<div id="app"></div>`，启动前端后点击“发送”。

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { createTypewriter } from "markdown-it-docu-press/typewriter";
import "markdown-it-docu-press/theme.css";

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

`TextDecoderStream` 会拼好分散在不同网络包里的中文和表情。`pipeTo` 把解码后的分片依次交给写入函数，直到响应结束。整个应用可以复用 `md`，每次发送都要新建一个 `writer`。

## 本地模拟服务 {#server}

在项目根目录新建 `server.mjs`，复制下面的代码，使用 Node.js 运行 `node server.mjs`。同一个服务提供本页和 [SSE 示例](/engine/sse)的接口。它只监听本机，允许本地 HTTP 开发页面跨域访问。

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
  const parts = question.includes("离线")
    ? ["## 离线阅读\n\n", "构建 **便携版** 后，", "双击入口 HTML 即可阅读。"]
    : ["## DocuPress\n\n", "用 **Mark", "down** 编写文档。\n\n", "- 生成静态网站\n", "- 打包便携版"];

  if (sse) res.write(": connected\n\n");
  for (const delta of parts) {
    if (res.destroyed) return;
    res.write(sse ? "data: " + JSON.stringify({ delta }) + "\n\n" : delta);
    await wait(250);
  }
  res.end(sse ? "data: [DONE]\n\n" : "");
}).listen(8787, "localhost");
```

把问题改成“如何离线阅读？”再发送，正文会切换到便携版说明。模拟服务用两组固定答复演示分片，真实项目可以把 `parts` 换成模型产生的文本增量，在服务端管理密钥。

## 切换接口与排错

| 需求或现象 | 处理方法 |
| --- | --- |
| 已有同站点后端 | 将请求地址改成 `/api/chat`，按后端约定修改请求体 |
| 请求失败 | 确认模拟服务仍在运行，前端地址为 `http://localhost:端口` 或 `http://127.0.0.1:端口`，检查 HTTP 状态码 |
| 等到最后才看到回复 | 检查服务是否持续写入、代理是否缓存响应，前端避免使用 `response.text()` 等待全部正文 |
| 点击停止 | `abort()` 中止网络读取，`dispose()` 清除尚未播放的文字。接收完毕后想立即显示剩余正文，可用 [`finish()`](/engine/typewriter) |

需要直接按分片更新页面，参阅[流式增量渲染](/engine/stream)。需要保留每一轮的问答，继续阅读 [AI 多轮对话](/engine/chat)。

<script defer src="/engine-guide.js"></script>
