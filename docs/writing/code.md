---
title: 代码高亮
description: 通过可复制的代码围栏，学习 Shiki 行号范围、注释标记、错误与警告、增删对比、聚焦和单词高亮。
---

用三个反引号围住代码，首行写语言标识，例如 `js`、`ts`、`python`、`sh` 或 `json`。DocuPress 用 Shiki 在构建时完成着色。切换页面的明暗主题，代码配色也会切换。

下文每组的第一个框是可以粘贴到 Markdown 文件中的源码，第二个框展示实际效果。没有指定语言或语言无法识别时，代码按纯文本显示。

## 文件名与复制 {#name}

在语言后用方括号写文件名。右上角显示语言，鼠标悬停或按 Tab 键聚焦时可复制代码。触屏会直接显示复制按钮。

复制成功后，按钮上的复制图标会原地变成对勾，2 秒后恢复。对勾显示期间也可以再次点击，每次复制成功都会重新计时。复制失败时，按钮旁会显示“复制失败”。

~~~~markdown
```ts [src/main.ts] icon=ts
const title = "DocuPress";
```
~~~~

```ts [src/main.ts] icon=ts
const title = "DocuPress";
```

## 带图标的代码组 {#groups}

用 `::: code-group` 包住多个围栏。方括号内写标签，`icon=` 可选。需要同时显示文件名时，另写 `file=src/main.ts`，有空格可加双引号。下方示例可以在两个标签间切换。

~~~~markdown
::: code-group
```bash [npm] icon=npm
npm install markdown-it-docu-press@^2.2.1
```

```bash [pnpm] icon=pnpm
pnpm add markdown-it-docu-press@^2.2.1
```
:::
~~~~

::: code-group
```bash [npm] icon=npm
npm install markdown-it-docu-press@^2.2.1
```

```bash [pnpm] icon=pnpm
pnpm add markdown-it-docu-press@^2.2.1
```
:::

可以用左右方向键、Home 和 End 切换标签。图标可用 `ts`、`js`、`vue`、`react`、`npm`、`pnpm`、`yarn`、`bun`，也可以写 Emoji。参见[前端接入](/engine/frontend)中的完整示例。

## 在代码块中实现行高亮 {#lines}

### 用行号选择重点

行号从代码的第一行开始计数，空行也占一行。把 `{4}` 紧跟在语言名后面，下面的 `msg` 属性就会高亮。

~~~~text
```js{4}
export default {
  data() {
    return {
      msg: "Highlighted!"
    }
  }
}
```
~~~~

```js{4}
export default {
  data() {
    return {
      msg: "Highlighted!"
    }
  }
}
```

行号和语言之间也可以留一个空格。用逗号分隔多个选择，用短横线连接一段连续行号。

| 范围 | 围栏首行中语言后面的写法 |
| --- | --- |
| 单行 | `{5}` 或 `{10}` |
| 连续多行 | `{5-8}`、`{3-10}` 或 `{10-17}` |
| 多个单行 | `{4,7,9}` |
| 单行和区间混用 | `{4,7-13,16,23-27,40}` |

下面的例子同时选中第 1、3、4 行。

~~~~text
```ts {1,3-4}
const site = "DocuPress"
const version = "2.2.1"
const title = site + " " + version
console.log(title)
```
~~~~

```ts {1,3-4}
const site = "DocuPress"
const version = "2.2.1"
const title = site + " " + version
console.log(title)
```

### 用注释跟随代码

经常增删代码时，可以在目标行末尾写 `// [!code highlight]`。增删它上面的行时，标记会跟着代码一起移动。页面会移除这段标记。

~~~~text
```js
export default {
  data() {
    return { // [!code highlight]
      msg: "Highlighted!"
    }
  }
}
```
~~~~

```js
export default {
  data() {
    return { // [!code highlight]
      msg: "Highlighted!"
    }
  }
}
```

需要从当前行开始连续高亮两行时，在标记后加 `:2`。

~~~~text
```js
const title = "快速开始"
const path = "/started" // [!code highlight:2]
const link = { title, path }
console.log(link)
```
~~~~

```js
const title = "快速开始"
const path = "/started" // [!code highlight:2]
const link = { title, path }
console.log(link)
```

## 高亮“错误”和“警告” {#alerts}

用 `[!code error]` 标出会导致失败的配置，用 `[!code warning]` 标出值得检查的配置。两个标记均由作者指定，Shiki 不运行代码或判断程序是否真的报错。

~~~~text
```js
const messages = {
  error: "Error",     // [!code error]
  warning: "Warning", // [!code warning]
  ready: "Ready"
}
```
~~~~

```js
const messages = {
  error: "Error",     // [!code error]
  warning: "Warning", // [!code warning]
  ready: "Ready"
}
```

## 代码块中的颜色差异 {#diff}

把旧行和新行写在一起。`[!code --]` 标记删除行，`[!code ++]` 标记新增行。默认样式用减号和红色底纹标出删除行，用加号和绿色底纹标出新增行。

~~~~text
```js
export default {
  data() {
    return {
      msg: "Removed", // [!code --]
      msg: "Added"    // [!code ++]
    }
  }
}
```
~~~~

```js
export default {
  data() {
    return {
      msg: "Removed", // [!code --]
      msg: "Added"    // [!code ++]
    }
  }
}
```

上例同时展示了修改前后的 `msg`。把代码用于项目时，只保留新增行。

## 代码块中聚焦 {#focus}

若读者只需要修改一处，可以用 `[!code focus]` 保留该行的清晰度。默认主题会淡化其余行，指针移入代码块时能看清上下文。

~~~~text
```js
export default {
  data() {
    return {
      msg: "Focused" // [!code focus]
    }
  }
}
```
~~~~

```js
export default {
  data() {
    return {
      msg: "Focused" // [!code focus]
    }
  }
}
```

## 单词高亮 {#words}

在语言后面写 `/siteName/` 可以标出整段代码中匹配的文字。斜线之间是按字面查找的字符串。

~~~~text
```js /siteName/
const siteName = "DocuPress"
const heading = siteName + " 文档"
console.log(heading)
```
~~~~

```js /siteName/
const siteName = "DocuPress"
const heading = siteName + " 文档"
console.log(heading)
```

也可以直接在代码里写 `[!code word:port]`，从标记所在行开始匹配。如下所示，第一行的 `port` 保持原样。

~~~~text
```js
const defaults = { port: 5210 }
const port = defaults.port // [!code word:port]
console.log(port)
```
~~~~

```js
const defaults = { port: 5210 }
const port = defaults.port // [!code word:port]
console.log(port)
```

渲染器会给命中的文字添加 `highlighted-word` 类。如果你使用自定义主题，可以用 `.shiki .highlighted-word` 选择这些文字。

## 展示标记本身 {#escape}

写教程时，如果要把 `[!code highlight]` 作为注释展示，在感叹号前加一个反斜杠，写成 `[\!code highlight]`。下方的代码会保留注释，不触发行高亮。

```js
const title = "示例" // [\!code highlight]
```

想展示完整的 Markdown 围栏时，可以把三反引号代码块包在四个波浪号组成的外层围栏里。外层语言写 `text`，其中的标记就会保留。

````text
~~~~text
```js
const title = "示例" // [!code highlight]
```
~~~~
````

~~~~text
```js
const title = "示例" // [!code highlight]
```
~~~~

如果你要展示一整组请求和响应字段，可以在[接口文档](/writing/apidoc#examples)中为示例单独指定 `{json}` 等语言。
