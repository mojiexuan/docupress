---
title: Styles and themes
description: Apply the default theme, change colors and fonts with CSS variables, or use your project’s CSS classes.
---

DocuPress uses the engine’s built-in styles, so you can start writing Markdown as soon as you create a site. When using the engine directly, wrap the output in an element with the `dp-markdown` class and import the stylesheet for your entry point. If you already have a design system, jump to [Use your own CSS classes](#classes).

| Engine | Import in your frontend entry file |
| --- | --- |
| [Full rendering](/en/engine/full#browser) with `createFullMarkdown()` | `import "markdown-it-docu-press/full.css";` |
| [Lightweight rendering](/en/engine/basic) with `createMarkdown()` | `import "markdown-it-docu-press/theme.css";` |

## Apply the default theme {#theme}

The engine returns HTML. This example assumes a frontend build tool that supports CSS imports. Add an output container to your page.

```html
<article id="answer" class="dp-markdown chat"></article>
```

Import the lightweight engine and its stylesheet in your frontend entry file.

```ts
import { createMarkdown } from "markdown-it-docu-press";
import "markdown-it-docu-press/theme.css";

const md = createMarkdown();
const target = document.querySelector<HTMLElement>("#answer")!;
target.innerHTML = md.render("::: tip Save draft\nPress **Ctrl + S** to save.\n:::");
```

The rules are scoped to `.dp-markdown`. Wide tables and code blocks scroll horizontally, and images scale to their container. By default the theme follows the system color scheme. Set `data-theme="dark"` or `data-theme="light"` on the container to choose a theme explicitly. Remove the attribute to follow the system again. If Node.js renders the HTML, load the CSS on the page that displays it.

```css
.chat.dp-markdown {
  --dp-accent: #087155;
  --dp-font-size: 1rem;
  --dp-line-height: 1.85;
  --dp-spacing: 1.15em;
  --dp-radius: 12px;
  --dp-font: system-ui, sans-serif;
  --dp-mono: ui-monospace, monospace;
}

.chat.dp-markdown[data-theme="dark"] {
  --dp-accent: #79deb7;
}

.chat .dp-container[data-type="tip"] {
  --dp-radius: 16px;
}
```

| Variables | Scope |
| --- | --- |
| `--dp-bg`, `--dp-surface` | Backgrounds for the document and surfaces such as code blocks and table headers |
| `--dp-text`, `--dp-heading`, `--dp-muted` | Body text, headings, and secondary text such as quotations and completed tasks |
| `--dp-accent`, `--dp-border` | Accent color for links, callouts and checked boxes, and the color of separators |
| `--dp-font-size`, `--dp-line-height` | Body font size and line height |
| `--dp-spacing`, `--dp-inset` | Vertical spacing between blocks and horizontal padding inside code blocks and callouts |
| `--dp-code`, `--dp-code-bg` | Inline code color and code backgrounds. They default to the accent and surface colors |
| `--dp-tip`, `--dp-warning`, `--dp-danger`, `--dp-important` | Callout titles, backgrounds and borders |
| `--dp-radius`, `--dp-font`, `--dp-mono` | Corner radius, body font, and monospace font |

DocuPress uses these same variables for Markdown content. See [site themes](/en/guide/theme) to style the top bar, sidebar, or overall layout.

## Alerts and collapsible blocks {#admonitions}

[GitHub-style alerts](/en/markdown#github-style-alerts) and containers share the engine's default styles. The background and thin border use tints of the title color. Each nested container keeps its own color.

| Alert | Container | Default color | CSS variable |
| --- | --- | --- | --- |
| `[!NOTE]` | `::: info` | Orange | `--dp-accent` |
| `[!IMPORTANT]` | — | Purple | `--dp-important` |
| `[!TIP]` | `::: tip` | Green | `--dp-tip` |
| `[!WARNING]` | `::: warning` | Amber | `--dp-warning` |
| `[!CAUTION]` | `::: danger` | Red | `--dp-danger` |
| — | `::: details` | Gray | `--dp-muted` |

The lightweight entry supports the five containers. The full entry also supports the alert syntax. To change only the Note color, add `.dp-markdown .markdown-alert-note { --dp-marker: #2563eb; }` after the default styles.

The [playground](/en/engine/playground) and [chat demo](/en/engine/chat) use `full.css` too. Wrap `.dp-toolbar`, `.dp-panes` and `.dp-stats` in `.dp-example` for a live example. Use `.dp-chat` with `.dp-history` and `.dp-prompts` for chat. These classes provide the layout. See the examples for the interactive behavior.

## Use your own CSS classes {#classes}

If you already have styles, skip `theme.css` and use `classes` to map standard elements to CSS classes. The engine appends your classes and preserves existing attributes such as language identifiers.

```ts
import { createMarkdown } from "markdown-it-docu-press";

const md = createMarkdown({
  classes: { h2: "heading", a: "link", pre: "panel", code: "mono" },
});

console.log(md.render("## Example\n\n~~~js\nlet n = 1;\n~~~"));
```

```html
<h2 class="heading">Example</h2>
<pre class="panel"><code class="mono language-js">let n = 1;
</code></pre>
```

`ElementName` defines the allowed `classes` keys. These include `h1` through `h6`, `p`, `blockquote`, `hr`, `ul`, `ol`, `li`, table elements, `a`, `img`, `em`, `strong`, `s`, `pre`, and `code`. Add classes yourself to HTML returned directly by custom components or highlighters.

To change the markup structure, [register components](/en/engine/components) or [customize code fences](/en/engine/components#fences).
