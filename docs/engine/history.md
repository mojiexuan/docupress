---
title: 历史消息
description: 用 createHistoryRenderer 分页显示长会话，复用重叠消息，控制当前页面的节点数量。
---

打开一个有几千条消息的会话，先展示最近一屏。翻页时只渲染新进入视野的消息。正在生成的那条回复单独使用[流式渲染](/engine/stream)或[逐字淡入](/engine/typewriter)。

## 加载历史消息 {#history}

历史记录很多时，只渲染可见范围和少量相邻消息。以下示例在首次打开会话时显示最后 20 条，向上滚动一条时复用重叠的结果。

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { createHistoryRenderer, type HistoryMessage } from "markdown-it-docu-press/history";

const history = createHistoryRenderer(createMarkdown());
const messages: HistoryMessage[] = Array.from({ length: 5000 }, (_, i) => ({
  id: i,
  source: "## 第 " + (i + 1) + " 条回复\n\n这里是 **正文**。",
}));

const latest = history.render(messages, 4980, 5000);
const previous = history.render(messages, 4979, 4999);
console.log(previous[1] === latest[0]); // true
console.log(previous[0].html);
history.clear(); // 离开会话时清空窗口
```

`render(messages, start, end)` 接受左闭右开的整数区间。以唯一的字符串或有限数字作为 `id`。窗口内的消息只要 `id` 和 `source` 都没变，就会复用上次的结果对象。缓存只保留最近一次成功渲染的窗口。依赖的外部数据改变后，调用 `clear()` 再渲染。

页面负责计算可见范围、按 `id` 复用元素、移除离开窗口的节点和维护滚动位置。不要把整段历史反复写到同一个容器的 `innerHTML`。对正在生成的回复，单独绑定一个流。

## 在页面上翻阅 5,000 条消息

按[快速开始](/engine/quick-start)准备原生 TypeScript 项目，用这段代码替换 `src/main.ts`。每次移动 10 条，页面始终只保留最多 20 条。试着展开一条位于窗口中间的消息，再点“更早”，留在窗口中的消息仍保持展开。

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { createHistoryRenderer } from "markdown-it-docu-press/history";
import "markdown-it-docu-press/theme.css";

const messages = Array.from({ length: 5000 }, (_, i) => ({
  id: i,
  source: "::: details 第 " + (i + 1) + " 条\n阅读 **DocuPress** 文档。\n:::",
}));
const history = createHistoryRenderer(createMarkdown());
const app = document.querySelector("#app")!;
app.innerHTML = `<button id="older">更早</button> <button id="newer">更新</button>
  <span id="range"></span><section class="dp-markdown"></section>`;
const list = app.querySelector("section")!;
const older = app.querySelector<HTMLButtonElement>("#older")!;
const newer = app.querySelector<HTMLButtonElement>("#newer")!;
const rows = new Map<string | number, HTMLElement>();
const size = 20;
const last = Math.max(0, messages.length - size);
let start = last;

function show(offset: number) {
  start = Math.min(last, Math.max(0, offset));
  const end = Math.min(start + size, messages.length);
  const visible = history.render(messages, start, end);
  const ids = new Set(visible.map(row => row.id));
  for (const [id, node] of rows) {
    if (!ids.has(id)) {
      node.remove();
      rows.delete(id);
    }
  }
  visible.forEach(({ id, html }, index) => {
    let node = rows.get(id);
    if (!node) {
      node = document.createElement("article");
      node.innerHTML = html;
      rows.set(id, node);
    }
    const current = list.children.item(index);
    if (current !== node) list.insertBefore(node, current);
  });
  older.disabled = start === 0;
  newer.disabled = end === messages.length;
  app.querySelector("#range")!.textContent = visible.length
    ? "第 " + (start + 1) + " 至 " + end + " 条" : "暂无消息";
}

older.onclick = () => show(start - 10);
newer.onclick = () => show(start + 10);
show(last);
```

示例里的历史正文固定不变。如果编辑了某条消息，先移除它对应的元素并从 `rows` 删除这条记录，再调用 `show(start)`。引擎会用新的 `source` 重新渲染它。

## 控制内存占用

- 示例为了便于复现，一次生成 5,000 条原文。真实会话可以按页取回原文，避免一次加载全部数据。
- 离开会话时，释放最新一条回复的流，调用 `history.clear()`，并清理页面持有的元素和消息引用。
- 渲染窗口只决定页面上显示哪些内容。下一次请求携带哪些对话，见[多轮对话的上下文管理](/engine/chat)。

<script defer src="/engine-guide.js"></script>
