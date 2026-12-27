---
title: 渲染引擎快速开始
description: 从安装到显示第一条带样式的 Markdown 回复，在浏览器中切换普通渲染和逐字淡入。
---

下面用一条本地消息演示两种效果。先显示排版好的标题和列表，再让同一段文字逐字出现。无需后端或密钥，也可以先[在线体验](/engine/playground#demo)。

## 准备前端项目

已有原生 TypeScript 项目时，直接进入项目目录。新建示例时选择 Vite 的 `vanilla-ts` 模板。如果使用 Vue 3 或 React，在创建命令中把 `vanilla-ts` 换成 `vue-ts` 或 `react-ts`，安装后前往[前端接入](/engine/frontend)选择对应示例。

```bash
npm create vite@latest docupress-demo -- --template vanilla-ts
cd docupress-demo
```

在项目根目录安装引擎，启动开发服务器，打开终端显示的本地地址。

::: code-group

```bash [npm] icon=npm
npm install markdown-it-docu-press@^2.2.1
npm run dev
```

```bash [pnpm] icon=pnpm
pnpm add markdown-it-docu-press@^2.2.1
pnpm dev
```

```bash [yarn] icon=yarn
yarn add markdown-it-docu-press@^2.2.1
yarn dev
```

```bash [bun] icon=bun
bun add markdown-it-docu-press@^2.2.1
bun run dev
```

:::

本页使用轻量入口和模板默认的 `<div id="app"></div>`。需要公式、图表、目录和语法高亮时，安装后直接使用[完整渲染示例](/engine/full#browser)。如果只想在 Node.js 中得到基础 HTML 字符串，跳到[基础渲染](/engine/basic)，无需创建前端项目。

## 显示带样式的正文

用下面的完整代码替换 `src/main.ts`。浏览器会显示标题“发布文档”和两条列表项，其中“静态版”是粗体。

```ts [src/main.ts] icon=ts
import { createMarkdown } from "markdown-it-docu-press";
import "markdown-it-docu-press/theme.css";

const md = createMarkdown();
const app = document.querySelector("#app")!;
app.classList.add("dp-markdown");
app.innerHTML = md.render("## 发布文档\n\n- 构建**静态版**\n- 打包便携版");
```

两步让默认主题生效。先导入 `theme.css`，再给外层元素加上 `dp-markdown`。如果页面只有普通文字，先检查这两处。

## 换成逐字淡入

将 `src/main.ts` 整体替换为下面这段代码。两个 `push()` 模拟网络返回的两段文字。刷新页面可以再次观看。

```ts [src/main.ts] icon=ts
import { createMarkdown } from "markdown-it-docu-press";
import { createTypewriter } from "markdown-it-docu-press/typewriter";
import "markdown-it-docu-press/theme.css";

const app = document.querySelector("#app")!;
app.classList.add("dp-markdown");
const writer = createTypewriter(createMarkdown(), app);
writer.push("## 发布文档\n\n- 构建**静态版**\n");
writer.push("- 打包便携版");
await writer.end();
```

每次只传**新收到的文字**。`end()` 会等到最后一个字显示完毕。动画期间让更新器独占容器，避免其他代码同时设置 `innerHTML`。

## 下一步

- 接口直接返回 Markdown 正文，使用 [Fetch 流式请求](/engine/fetch)。
- 响应类型为 `text/event-stream`，使用 [SSE 流式请求](/engine/sse)。
- 想加入停止、追问和历史记录，查看 [AI 多轮对话](/engine/chat)。
- 想要分片到达后直接显示，使用[无动画流式渲染](/engine/stream)。
- 回复结束后，用完整的 Markdown [导出 HTML、PDF、Word 或 PNG](/engine/export)。
