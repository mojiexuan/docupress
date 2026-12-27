---
title: Code highlighting
description: Show filenames, add tabs with icons, copy code and highlight lines, changes, errors and words with Shiki.
---

Enclose code in triple backticks and add a language identifier such as `js`, `ts`, `python`, `sh` or `json` on the opening line. DocuPress highlights code with Shiki at build time. Switching the site's color mode also changes the code colors.

Each pair shows the Markdown source first and the rendered example second. Missing or unknown languages fall back to plain text.

## Filenames and copying {#name}

Write the filename in square brackets after the language. The filename appears at the top left and the language at the top right. Hover over the block or press Tab to reach the copy button. On touchscreens, the button stays visible.

When you copy code, the copy icon changes to a checkmark for 2 seconds and then returns to normal. You can click the checkmark to copy again. Each successful copy restarts the timer. If copying fails, “Copy failed” appears next to the button.

~~~~markdown
```ts [src/main.ts] icon=ts
const title = "DocuPress";
```
~~~~

```ts [src/main.ts] icon=ts
const title = "DocuPress";
```

## Code groups with icons {#groups}

Wrap the code fences in `::: code-group`. Each label in square brackets becomes a tab. Use `icon=` to add an optional icon. To show a filename inside the active tab, also set `file=src/main.ts`. Quote paths that contain spaces, such as `file="src/My App.ts"`.

Select **npm** or **pnpm** below to switch between installation commands.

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

Use the Left and Right arrow keys to switch tabs, or press Home or End to jump to the first or last tab. Built-in icons include `ts`, `js`, `vue`, `react`, `npm`, `pnpm`, `yarn` and `bun`. You can also use an emoji. See [Frontend integration](/en/engine/frontend) for complete examples.

## Highlight lines {#lines}

### Select by line number

Start counting at one and include blank lines. Add `{4}` immediately after the language to highlight the `msg` property.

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

A space between the language and range also works. Separate choices with commas and join the ends of a range with a hyphen.

| Selection | Syntax after the language |
| --- | --- |
| One line | `{5}` or `{10}` |
| A range | `{5-8}`, `{3-10}` or `{10-17}` |
| Several lines | `{4,7,9}` |
| Lines and ranges | `{4,7-13,16,23-27,40}` |

This example selects lines 1, 3 and 4.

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

### Keep highlights with their code

Append `// [!code highlight]` to the target line. Edits above that line leave the marker in place. The marker disappears from the rendered result.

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

Append `:2` to highlight two lines starting with the marked line.

~~~~text
```js
const title = "Quick start"
const path = "/started" // [!code highlight:2]
const link = { title, path }
console.log(link)
```
~~~~

```js
const title = "Quick start"
const path = "/started" // [!code highlight:2]
const link = { title, path }
console.log(link)
```

## Errors and warnings {#alerts}

Use `[!code error]` for a setting that causes a failure and `[!code warning]` for one worth checking. You choose the markers. Shiki does not execute your code.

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

## Show changes {#diff}

Place old and new lines together. Mark removals with `[!code --]` and additions with `[!code ++]`. The default theme shows a minus on red and a plus on green.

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

The example shows both versions of `msg`. Keep only the added line when applying the change.

## Focus on a line {#focus}

Use `[!code focus]` to direct attention to one line. The default theme dims the surrounding code. Hover over the block or focus it to see the full context.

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

## Highlight words {#words}

Write `/siteName/` after the language to highlight every occurrence. The text between slashes is a literal string.

~~~~text
```js /siteName/
const siteName = "DocuPress"
const heading = siteName + " docs"
console.log(heading)
```
~~~~

```js /siteName/
const siteName = "DocuPress"
const heading = siteName + " docs"
console.log(heading)
```

A `[!code word:port]` comment starts matching at its own line. Here the first `port` stays unchanged.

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

The renderer adds `highlighted-word` to matches. Target them in your theme with `.shiki .highlighted-word`.

## Show the marker itself {#escape}

To show `[!code highlight]` in a tutorial, escape the exclamation mark with a backslash, as in `[\!code highlight]`. The following comment remains visible.

```js
const title = "Example" // [\!code highlight]
```

To display a complete Markdown fence, wrap a triple-backtick block in four tildes. Use `text` for the outer language to preserve the markers.

````text
~~~~text
```js
const title = "Example" // [!code highlight]
```
~~~~
````

~~~~text
```js
const title = "Example" // [!code highlight]
```
~~~~

When documenting request and response fields, you can assign a language such as `{json}` to each [API example](/en/writing/apidoc#examples).
