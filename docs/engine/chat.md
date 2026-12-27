---
title: AI 多轮对话
description: 用 TypeScript 搭建一个可连续追问、随时停止的 Markdown 聊天窗口，分开管理页面消息和模型上下文。
---

先点“我要便携版”，等回复完成后再点“用什么命令？”。试试换成“我要静态部署”，再追问一次。这个示例用本地规则模拟模型分片，无需后端或密钥。

<div class="chat-demo" id="demo">
  <div id="app"></div>
  <div class="chat-prompts" aria-label="试试这些问题">
    <button type="button">我要便携版</button>
    <button type="button">用什么命令？</button>
    <button type="button">我要静态部署</button>
  </div>
</div>
<script defer src="/playground.js"></script>

回复根据上一轮对话选择命令。便携版使用 `docupress build docs --mode portable`，静态部署使用 `docupress build docs`。

## 复制到项目

按[快速开始](/engine/quick-start)安装引擎。在 Vite 的原生 TypeScript 模板中保留 `index.html` 的 `<div id="app"></div>`，用下面的代码替换 `src/main.ts`。

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { createTypewriter } from "markdown-it-docu-press/typewriter";
import "markdown-it-docu-press/theme.css";

type Message = { role: "user" | "assistant"; content: string };
const md = createMarkdown();
const context: Message[] = [];

document.querySelector("#app")!.innerHTML = `
  <h1>DocuPress 部署助手</h1>
  <section id="messages"></section>
  <form>
    <input id="question" aria-label="问题" placeholder="我要便携版" required>
    <button id="send" type="submit">发送</button>
    <button id="stop" type="button" disabled>停止</button>
  </form>`;

const messages = document.querySelector("#messages")!;
const input = document.querySelector<HTMLInputElement>("#question")!;
const send = document.querySelector<HTMLButtonElement>("#send")!;
const stop = document.querySelector<HTMLButtonElement>("#stop")!;

async function* reply(turns: Message[], signal: AbortSignal) {
  const question = turns.at(-1)!.content;
  const previous = turns.at(-2)?.content ?? "";
  const portable = question.includes("便携") ||
    (!question.includes("静态") && previous.includes("便携模式"));
  const mode = portable ? "便携模式" : "静态部署";
  const command = portable ? "docupress build docs --mode portable" : "docupress build docs";
  const hint = portable ? "可以双击 HTML 阅读。" : "可以把构建产物放到静态服务器。";
  const answer = question.includes("命令") ? "执行 `" + command + "`。" : hint;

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
  prompt.textContent = "你：" + question;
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
      output.textContent = "回复失败，请重试。";
      console.error(error);
    }
  } finally {
    writer.dispose();
    if (request.signal.aborted) output.textContent = "已停止";
    stop.onclick = null;
    stop.disabled = true;
    send.disabled = false;
    input.focus();
  }
};
```

## 试试停止和追问

1. 发出“我要便携版”，等待“发送”按钮重新可用。
2. 发送“我要静态部署”，在回复完成前点击“停止”。
3. 再问“用什么命令？”。刚才取消的那一轮没有写入模型上下文，所以仍会得到便携版命令。

整个页面复用一个 `md`。每轮回复单独创建容器和[逐字淡入实例](/engine/typewriter)。停止时同时取消数据接收和文字播放，清理完这一轮后才允许再次发送。

## 换成真实模型

保留界面和提交逻辑，只替换 `reply(turns, signal)`。向自己的后端发送 `JSON.stringify({ messages: turns })`，把 `signal` 传给 `fetch`。后端保管模型密钥，读取按时间排序的 `role` 和 `content`，返回正文增量。

按接口格式选择 [Fetch 文本流](/engine/fetch)或 [SSE 事件流](/engine/sse)的解码方式，用 `yield` 逐段交给调用方。那两篇的演示服务只接收单个 `question`，接入多轮对话时要让后端支持 `messages`。

## 页面历史和模型上下文

- **页面历史**决定读者能看到什么。本例保留每次提问和回复。长会话可以用[历史消息窗口](/engine/history)只挂载可见部分。
- **模型上下文**决定下一次请求带上什么。本例只保留最近 6 轮完整问答，再加上本次提问。保存助手输出的 Markdown 原文，保留格式，也避免把页面标签发给模型。

<script defer src="/engine-guide.js"></script>
