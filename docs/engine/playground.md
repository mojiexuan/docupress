---
title: 流式渲染体验
description: 在浏览器中编辑 Markdown，体验 AI 回复的逐字淡入效果，对比分批接收、合并更新和同步渲染。
---

点击“开始回放”，看看一段 AI 回复如何逐字浮现。试着在回放中展开折叠块，观察后面的文字到达时它是否保持展开。也可以直接编辑 Markdown，换成自己的内容。

<div class="lab" id="demo">
  <div class="lab-tools">
    <button type="button" id="play" disabled>开始回放</button>
    <button type="button" id="reset" disabled>恢复示例</button>
    <label><input type="checkbox" id="fade" checked disabled> 逐字淡入</label>
    <label><input type="checkbox" id="batch" checked disabled> 合并更新</label>
  </div>
  <div class="lab-panes">
    <label for="source"><span>Markdown</span>
      <textarea id="source" maxlength="4000" spellcheck="false" rows="12">## DocuPress&#10;&#10;用 **Markdown** 写好一份项目文档，读者就能在线浏览，也能带着它离线阅读。&#10;&#10;::: details 打开我&#10;我会在后续更新中保持展开。&#10;:::&#10;&#10;- 生成静态网站&#10;- 打包便携版&#10;&#10;::: tip 下一步&#10;试着修改标题，或者加一段代码。&#10;:::</textarea>
    </label>
    <section><span>实时预览</span><div id="preview"></div></section>
  </div>
  <div class="lab-stats">
    <span id="status" role="status">正在准备本地渲染器…</span>
    <span>收到分片 <b id="chunks">0</b></span>
    <span>渲染通知 <b id="updates">0</b></span>
    <span>稳定前缀 <b id="stable">0</b></span>
  </div>
</div>
<script defer src="/playground.js"></script>

## 观察逐字淡入

默认开启“逐字淡入”。浏览器模拟一段忽快忽慢的网络响应，把大小不同的文字片段送入缓冲区。每隔 24 毫秒出现一个新字符，它的透明度在 180 毫秒内按 `ease-out` 曲线从 0 变为 1。几个字符同时淡入，已经显示的文字保持清晰。

“收到分片”统计模拟网络送来的片段，“渲染通知”统计 Markdown 引擎的更新次数。最后一个片段到达后，缓冲区里可能还有未显示的文字。等最后一个字符完成淡入，状态才变为“回放完成”。

## 观察合并与增量

关闭“逐字淡入”后，可以切换“合并更新”，对比同一段输入在两种刷新策略下的表现。

1. 开启“合并更新”回放一次。示例每隔约 24 毫秒追加一片，使用默认的 32 毫秒防抖和 100 毫秒最长等待时间。正常情况下，通知数会少于分片数。
2. 关闭“合并更新”再回放。此时每个非空分片都会同步处理，结束时仍有一次 `done: true` 通知。通知次数包含这次结束事件。
3. 留意“稳定前缀”。这个值是 `stableLength`，以 HTML 字符串的 UTF-16 码元计数。稳定下来的区域可以复用已有的 DOM。结束时它等于完整 HTML 的长度。
4. 回放中编辑源码或点击“停止回放”会立即取消旧流并显示全文。点击“恢复示例”可还原内容和选项。

::: details 试试会使前文变化的引用链接
把下方文字复制到编辑框并回放。最后一行出现时，前面的方括号会变成链接。引擎会为这条流回退到全文解析。

~~~md
打开 [DocuPress][site] 查看文档。

中间还有一段文字。

[site]: https://doc.chenjiabao.com/
~~~
:::

## 这个示例怎样工作

本页使用 `markdown-it-docu-press` 的轻量入口，演示基础语法和内置容器。数据来自编辑框，无需调用 AI 接口。需要在回复结束后渲染 Shiki 高亮、图表或公式时，请看[完整引擎示例](/engine/full#stream)。

### 逐字淡入

把每次收到的正文增量传给 `push()`。等 `end()` 完成后再释放资源，提前调用 `dispose()` 会中止回放。

~~~ts
import { createMarkdown } from "markdown-it-docu-press";
import { createTypewriter } from "markdown-it-docu-press/typewriter";

const md = createMarkdown();
const preview = document.getElementById("preview")!;
const writer = createTypewriter(md, preview);
try {
  writer.push("## DocuPress\n\n");
  writer.push("用 **Markdown** 写项目文档。");
  await writer.end();
} finally {
  writer.dispose();
}
~~~

### 普通流式更新

如果想按渲染通知直接更新内容，可以使用原生 DOM 更新器。

~~~ts
import { createMarkdown } from "markdown-it-docu-press";
import { createDomSink } from "markdown-it-docu-press/dom";

const md = createMarkdown();
const preview = document.getElementById("preview")!;
const stream = md.createStream({
  onUpdate: createDomSink(preview),
});

stream.push("## DocuPress\n\n");
stream.push("用 **Markdown** 写项目文档。");
stream.end();
stream.dispose();
~~~

接入真实的 AI 响应时，请参阅[流式增量渲染](/engine/stream)，了解如何解码网络数据、取消请求和处理错误。

要把示例接到自己的页面上，可以从[逐字淡入](/engine/typewriter)开始。需要本地模拟服务和聊天界面时，选择 [Fetch 正文流](/engine/fetch)、[SSE 事件流](/engine/sse)或[多轮对话](/engine/chat)。

<script defer src="/engine-guide.js"></script>
