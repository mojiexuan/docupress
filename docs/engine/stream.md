---
title: AI 流式渲染
description: 用 createStream 接收新增 Markdown，合并高频输入，保留稳定节点，并在用户中断时释放流。
---

想让回复尽快出现在页面上，用本页的 `createStream()`。想让文字按固定节奏出现，直接看[逐字淡入](/engine/typewriter)。两种方式都可以先在[交互体验](/engine/playground#demo)中试用。

模型先返回 `**A`，随后补上 `**`。第一段暂时显示为普通文字，第二段到达后，前面的文字也要改成粗体。简单地把每个片段转成 HTML 再拼接，无法得到正确结果。

`md.createStream()` 接收连续的 Markdown 文本，把相邻输入合并到一次渲染中，并在可能时复用前面已完成的块。**一条回复创建一个流，`push()` 只传这次新增的字符串。**

本页使用轻量入口 `createMarkdown()`，`stream.end()` 同步返回 HTML。要在回复结束后一次性渲染公式、图表、目录和高亮代码，请看[完整引擎的流式示例](/engine/full#stream)。该入口需要先 `await stream.end()`，再释放流。

## 把结果写入浏览器

按照[快速开始](/engine/quick-start)安装后，把 `index.html` 里的 `<div id="app"></div>` 换成 `<article id="reply" class="dp-markdown"></article>`。用下面的代码替换 `src/main.ts`，它接收一个逐步产生字符串的异步迭代器。可以先用本地模拟数据运行，再换成应用中的模型客户端。

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { createDomSink } from "markdown-it-docu-press/dom";
import "markdown-it-docu-press/theme.css";

const md = createMarkdown();

async function showReply(target: Element, deltas: AsyncIterable<string>) {
  const stream = md.createStream({
    debounceMs: 32,
    maxWaitMs: 100,
    onUpdate: createDomSink(target),
    onError: error => console.error("定时渲染失败", error),
  });

  try {
    for await (const delta of deltas) stream.push(delta);
    return stream.end();
  } finally {
    stream.dispose();
  }
}

async function* demo() {
  for (const text of ["::: details 展开查看\n", "第一段\n:::\n\n", "**第", "二段**"]) {
    yield text;
    await new Promise(resolve => setTimeout(resolve, 300));
  }
}

const target = document.querySelector("#reply")!;
showReply(target, demo()).catch(console.error);
```

`createDomSink(target)` 返回一个可以直接传给 `onUpdate` 的函数。首次更新会替换容器内原有的内容。后续更新尽可能保留稳定区域的节点，已展开的 `details`、事件监听器等可以继续工作。

- **框架管理内容**时，在 `onUpdate` 中使用 `update.html` 更新状态，或把 `patch` 交给自己的更新逻辑。
- **引擎管理内容**时，让框架只挂载外层元素。每条流使用一个新的 DOM 更新器，按顺序交付所有事件，避免同时使用框架重绘这些子节点。
- **服务端**可以只用主入口，读取 `stream.end()` 返回的 HTML。DOM 更新器需要一个真实的 `Element`。

更新器不会清理不安全的 HTML。如果应用要净化整份 HTML，请把净化后的完整结果交给自己的视图。直接修改 `update.html` 后再套用原补丁，会使字符串偏移失效。

## 解码网络响应与取消请求

如果服务端直接返回 UTF-8 编码的 Markdown 正文，可以把下面的生成器传给上面的 `showReply`。中文和表情的字节可能分散在两个网络包中，因此在整个响应期间复用一个解码器。

```ts
async function* readMarkdown(response: Response) {
  if (!response.ok || !response.body) {
    throw new Error("读取回复失败，状态码 " + response.status);
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      yield decoder.decode(value, { stream: true });
    }
    yield decoder.decode();
  } finally {
    reader.releaseLock();
  }
}
```

例如，在同一模块中调用 `showReply(target, readMarkdown(response))`。如果响应使用 SSE 或逐行 JSON，先按协议拼好完整事件，解析字段，只把正文增量传给 `push`。每个网络包不一定对应一个事件。

请求中断时，使用 `AbortController` 取消传给 `fetch` 的信号。上例中读取异常会退出循环，`finally` 随即释放渲染流。若应用允许主动停止播放，也要停止上游输入并调用 `dispose()`。它只负责渲染器，不会自行取消网络请求或清空已显示的 DOM。

需要可直接运行的请求和停止按钮时，根据响应格式选择 [Fetch 正文流](/engine/fetch)或 [SSE 事件流](/engine/sse)。

## 调节刷新频率

| `StreamOptions` 选项 | 默认值 | 行为 |
| --- | --- | --- |
| `debounceMs` | `32` | 收到新的非空分片后重新开始等待 |
| `maxWaitMs` | `100` | 从本批第一段输入起计时，持续输入时也会触发刷新 |
| `incremental` | 视配置而定 | 是否缓存已完成的块，设为 `false` 时每次刷新都渲染全文 |
| `deferHighlight` | `false` | 使用原生围栏和 `markdown.highlight` 时，将独立代码块的高亮推迟到闭合或流结束 |
| `deferPlugins` | `false` | 配置了 `setup` 时，使用基础预览，在流结束时再由完整引擎处理全文 |
| `onUpdate` | 可选 | 接收 `StreamUpdate`，包括最后的完成事件 |
| `onError` | 可选 | 接收由定时器触发的更新异常 |

两个计时器中先到期的一个触发刷新。假设每 20 毫秒收到一次文字，输入一直没有停顿，默认会在约 100 毫秒时提交一批。实际时间还受事件循环和当前渲染耗时影响。

任一延迟为 0 时，`push` 同步处理非空输入。负数、`NaN` 或无穷大会在创建流时抛出 `RangeError`。同步调用 `flush()`、`end()` 或同步模式下的 `push()` 出错时，调用方需要用 `try/catch` 处理。

## 提交与结束

| 方法或属性 | 行为 |
| --- | --- |
| `push(delta)` | 追加字符串。空字符串不会触发更新 |
| `stream.html` | 最近一次已提交的 HTML，可能尚未包含正在等待的分片 |
| `flush()` | 立即提交待处理内容，返回当前 HTML。没有新输入时不会重复通知 |
| `end(lastDelta?)` | 合并可选的最后一段文字，立即提交并返回完整 HTML。即使没有待处理内容，也会发送一次 `done: true` |
| `dispose()` | 取消定时器，释放正文和 HTML 缓存，不发送完成事件 |

`end()` 释放源码和回调，保留最终 HTML。可以再次无参调用 `end()` 读取结果，不会重复通知。流结束或释放后，继续 `push` 或向 `end` 传入非空内容会抛出异常。需要保存最终 HTML 时，在 `dispose()` 之前取出。

## 用三次输入观察更新

[安装渲染引擎](/engine/quick-start)后，以下示例在浏览器和 Node.js 中都能运行。为了看清每次更新，先把防抖时间设为 0。也可以打开[交互体验](/engine/playground)观察连续输入。

```ts
import { createMarkdown } from "markdown-it-docu-press";

const md = createMarkdown();
const stream = md.createStream({
  debounceMs: 0,
  onUpdate({ patch, parsedLength, done }) {
    console.log(patch, parsedLength, done);
  },
});

stream.push("Hi\n\n");
stream.push("**A");
const html = stream.end("**");
console.log(html === md.render("Hi\n\n**A**")); // true
```

| 输入 | 此次解析长度 | 补丁起点 | 删除长度 | 插入的 HTML |
| --- | ---: | ---: | ---: | --- |
| `"Hi\n\n"` | 4 | 0 | 0 | `<p>Hi</p>\n` |
| `"**A"` | 3 | 10 | 0 | `<p>**A</p>\n` |
| `"**"` | 5 | 10 | 11 | `<p><strong>A</strong></p>\n` |

首段以空行结束，后两次更新都保留它。最后一次只收到两个星号，却解析了五个字符，因为引擎需要重新判断整个末段的含义。

## 在自己的界面应用补丁

只需要生成 HTML 时，读取 `update.html` 即可。要在自己的视图里局部更新，请看[字符串补丁与块补丁](/engine/api#patch)。

## 哪些内容需要重新解析

追加一行表格通常只需重算尾部。文末新增的链接定义却可能改变第一段文字。具体边界和测试数据见[性能与优化](/engine/performance)。

## 让全局插件在结束时执行 {#defer-plugins}

通过 `setup` 添加目录、脚注等规则时，默认每次刷新都处理全文。如果只需在结束时看到最终效果，参考[全局标题计数示例](/engine/performance#defer-plugins)。

## 让回复逐字淡入 {#typewriter}

`createTypewriter(md, target)` 会在内部管理流。把解码后的正文交给它，使用 [`await writer.end()` 等待淡入结束](/engine/typewriter)。

## 加载历史消息 {#history}

已完成的旧消息可以按可见范围[分批加载](/engine/history)。只给正在生成的回复创建流。

## 在自己的环境测量性能

把同一份分片分别传给全文和增量模式，比较两次的解析总量、耗时和最终 HTML。可以直接运行[性能对比脚本](/engine/performance#用自己的回复对比)。

<script defer src="/engine-guide.js"></script>
