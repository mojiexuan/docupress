---
title: 逐字淡入
description: 用 createTypewriter 平滑播放 AI 返回的 Markdown，处理新分片、立即显示、完成和取消。
---

在[流式渲染体验](/engine/playground#demo)中点击“开始回放”，可以观察连续文字的末尾从浅到深逐渐清晰。`createTypewriter` 负责网络缓冲、增量解析和浏览器绘制。每条回复创建一个实例，直接传入同一个 Markdown 引擎和空容器。

## 在浏览器中播放一条回复

按照[快速开始](/engine/quick-start)安装后，保留 `index.html` 中的 `<div id="app"></div>`，用下面的代码替换 `src/main.ts`。两个分片同时到达，文字仍会按顺序出现。

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { createTypewriter } from "markdown-it-docu-press/typewriter";
import "markdown-it-docu-press/theme.css";

const md = createMarkdown();
const target = document.querySelector("#app")!;
target.classList.add("dp-markdown");
const writer = createTypewriter(md, target);

writer.push("## DocuPress\n\n支持 **静态");
writer.push("部署** 和离线阅读。");
const html = await writer.end();
console.log(html);
```

`writer` 会自动解析 Markdown 并写入容器。`html` 可以用于保存结果，页面上无需再写入一次。

每个字符的开始时间相隔 24 毫秒，透明度在 180 毫秒内按 `ease-out` 曲线从 0 变为 1。实际显示时刻受刷新率影响。页面恢复显示时仍按节奏继续。完成的字符合并回普通文本，浏览器启用减少动态效果时会直接显示内容。

## 接收异步分片

已经有返回 `AsyncIterable<string>` 的模型客户端时，可以用下面的函数接收它。每次迭代只提供新增正文。独立测试时，清空 `src/main.ts`，依次粘贴本节的两段代码。

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { createTypewriter } from "markdown-it-docu-press/typewriter";

const engine = createMarkdown();
async function showSmoothReply(target: Element, deltas: AsyncIterable<string>) {
  const writer = createTypewriter(engine, target);
  try {
    for await (const delta of deltas) writer.push(delta);
    return await writer.end();
  } finally {
    writer.dispose();
  }
}
```

在同一个文件末尾加上这段代码，就可以用本地数据测试。接入网络后，把 `parts()` 换成[解码后的响应](/engine/stream#解码网络响应与取消请求)。

```ts
import "markdown-it-docu-press/theme.css";

async function* parts() {
  yield "先打开 **Docu";
  await new Promise(resolve => setTimeout(resolve, 400));
  yield "Press**。\n\n再选择一种部署方式。";
}

const app = document.querySelector("#app")!;
app.classList.add("dp-markdown");
await showSmoothReply(app, parts());
```

## 播完、跳过和停止

| 调用 | 用途 |
| --- | --- |
| `writer.push(text)` | 接收已解码的新增正文。网络分片可以忽快忽慢 |
| `await writer.end(lastDelta?)` | 等待所有文字完成淡入，得到最终 HTML |
| `writer.finish()` | 立即展示已收到的全部内容，关闭输入并同步返回 HTML |
| `writer.dispose()` | 取消回放并释放资源。还在等待的 `end()` 会返回空字符串 |

第三个参数可以传入 `deferHighlight`、`deferPlugins` 等解析选项和 `onUpdate`、`onError` 回调。`onUpdate` 表示 Markdown 解析进度，显示完成请等待 `end()`。应用可以在收到长回复后提供“立即显示”按钮，点击时停止上游输入并调用 `finish()`。

更新器会短暂保留可能尚未闭合的 Markdown 标记。收到后置引用或改变前文结构的语法时，仍需要修正对应节点。请让更新器独占容器内的节点，避免同时通过框架重写 HTML。第三方渲染器的输出需要由应用确认安全。

要同时处理“立即显示”、再次播放和组件卸载，选用对应的完整示例即可。

[原生 TypeScript](/engine/native) · [Vue 3](/engine/vue) · [React](/engine/react) · [AI 多轮对话](/engine/chat)

<script defer src="/engine-guide.js"></script>
