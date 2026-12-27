---
title: React
description: 使用 React 的 ref 和 Effect 接入 Markdown 渲染与 AI 逐字淡入，在切换回复和卸载组件时取消旧请求。
---

打开页面即可看到标题、粗体和列表逐字出现。点击“逐字回放”可重新开始，点击“立即显示”可停止接收并显示已收到的文字。示例使用本地文字，在 Vite 的 React + TypeScript 项目（`react-ts` 模板）中即可运行。

## 先显示一段正文

[安装渲染引擎](/engine/quick-start)后，将以下内容放入 `src/App.tsx`。引擎放在组件外，组件重新渲染时复用同一个实例。

```tsx
import { createMarkdown } from "markdown-it-docu-press";
import "markdown-it-docu-press/theme.css";

const md = createMarkdown();

export default function App() {
  const html = md.render("## DocuPress\n\n支持 **Markdown**。");
  return <article className="dp-markdown" dangerouslySetInnerHTML={{ __html: html }} />;
}
```

使用 `dangerouslySetInnerHTML` 时请保持原始 HTML 关闭，并确保自定义渲染器输出的 HTML 可信。

## 加上逐字回放

用下方完整示例替换 `src/App.tsx`。React 管理按钮和外层容器，更新器通过 `ref` 写入正文。每次收到文字时直接调用 `writer.push()`，无需逐字更新 React 状态。

```tsx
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

`playback` 每增加一次就重新回放。每轮 Effect 都创建自己的请求和更新器，清理函数只取消这一轮。开启 `StrictMode` 时，开发环境中的额外清理也不会中断新一轮回放。

## 换成网络响应

启动[本地模拟服务](/engine/fetch#server)，复制[读取网络正文的函数](/engine/native#network)替换 `chunks(signal)` 即可。如果接口返回 [SSE 事件流](/engine/sse)，先从事件中提取正文，每次只 `yield` 新增文字。

“立即显示”会先取消上游输入，再调用 [writer.finish()](/engine/typewriter) 显示已收到的全部文字。还没收到的部分不会补全。每条回复单独保留在页面上的做法见[多轮对话](/engine/chat)。

<script defer src="/engine-guide.js"></script>
