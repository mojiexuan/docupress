---
title: Vue 3
description: 使用 Vue 3 的模板引用挂载 Markdown 回复，逐字显示 AI 增量，在重新播放和组件卸载时释放渲染器。
---

打开页面即可看到一条回复逐字淡入。点击“立即显示”跳过动画并停止接收，或者点击“逐字回放”重新开始。示例在本地模拟输入，直接用 Vite 的 Vue 3 + TypeScript 项目（`vue-ts` 模板）即可运行。

## 先显示一段正文

[安装渲染引擎](/engine/quick-start)后，将以下内容放入 `src/App.vue`。对已有的 Markdown 字符串，用 `computed` 生成 HTML，原文变化时预览会自动更新。

```vue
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

使用 `v-html` 时请保持原始 HTML 关闭，并确保自定义渲染器输出的 HTML 可信。

## 加上逐字回放

用下方完整示例替换 `src/App.vue`。通过模板引用取得空的 `article`，让更新器管理它的子节点。这个容器上不要同时使用 `v-html`。

```vue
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

## 换成网络响应

启动[本地模拟服务](/engine/fetch#server)，复制[读取网络正文的函数](/engine/native#network)替换 `chunks(signal)` 即可。若后端使用 [SSE 事件流](/engine/sse)，先从事件中提取正文。组件卸载或再次回放时，`stop` 会取消旧请求并停止动画。

“立即显示”会先取消上游输入，再调用 [writer.finish()](/engine/typewriter) 显示已收到的全部文字。还没收到的部分不会补全。每条回复单独保留在页面上的做法见[多轮对话](/engine/chat)。

<script defer src="/engine-guide.js"></script>
