---
title: Basic rendering
description: Render HTML with render and renderInline, configure an engine, and inspect or edit Markdown tokens.
---

This guide uses the lightweight `createMarkdown()` entry point. Use `md.render()` for an article and `md.renderInline()` for short text such as a button label. Both return strings synchronously in browsers and Node.js. For syntax highlighting, a table of contents, math, and charts, use [full rendering](/en/engine/full).

## Installation and usage {#install}

Install `markdown-it-docu-press` in your application directory. The lightweight engine supports Node.js 20.19.0 or later. The full engine requires Node.js 22.12.0 or later.

```bash
npm install markdown-it-docu-press@^2.2.1
```

The package includes ES modules, CommonJS, and TypeScript declarations. The default installation includes `yaml` for [reading front matter with `/frontmatter`](/en/engine/plugins#yaml) and [previewing documents with `/editor`](/en/engine/plugins#editor). For a browser project, follow the [quick start](/en/engine/quick-start).

If you only need the lightweight engine, you can use `npm install markdown-it-docu-press@^2.2.1 --omit=optional` in an isolated environment. This skips optional dependencies for the entire project. Keep the default installation for full rendering, [document export](/en/engine/export), or YAML parsing.

## Render your first document

Save this as `render.mjs` and run `node render.mjs`. The same imports also work in frontend projects that support npm packages.

```js
import { createMarkdown } from "markdown-it-docu-press";

const md = createMarkdown();
console.log(md.render("## Today’s plan\n\nStart with the **API reference**."));
console.log(md.renderInline("View the **example**"));
```

The first call parses blocks. The second parses inline markup only. This is the output.

```html
<h2>Today’s plan</h2>
<p>Start with the <strong>API reference</strong>.</p>

View the <strong>example</strong>
```

`render()` returns an HTML fragment immediately. The host page supplies the layout, title bar, and CSS. Use `render()` for lists, code blocks, and multiple paragraphs. Use `renderInline()` for short passages such as button labels or table cells.

CommonJS projects can use `require` directly.

```js
const { createMarkdown } = require("markdown-it-docu-press");
const md = createMarkdown();
console.log(md.renderInline("**Saved**"));
```

## Configure an instance {#config}

`createMarkdown(options?)` returns an independent `MarkdownEngine`. Reuse one instance across pages or messages that share the same rules. Create a separate instance for each different set of options.

```ts
import { createMarkdown, type MarkdownOptions } from "markdown-it-docu-press";

const options = {
  markdown: { breaks: true, linkify: true },
  classes: { a: "message-link", pre: "message-code" },
} satisfies MarkdownOptions;

const chat = createMarkdown(options);
const article = createMarkdown();

const text = "Project homepage\nhttps://example.org";
console.log(chat.render(text));     // Newlines become <br> tags and URLs become links.
console.log(article.render(text));  // Preserve the newline and leave the URL as text.
```

| Option | Purpose |
| --- | --- |
| `markdown` | Pass native markdown-it options such as `breaks`, `linkify`, `typographer`, `html`, and `highlight` |
| `classes` | Append CSS classes to standard HTML elements |
| `components` | Register or replace `:::` containers |
| `defaultComponents` | Defaults to `true`. Set to `false` to disable every built-in container |
| `fences` | Provide a code fence renderer for a specific language |
| `setup(parser)` | Run once when creating the engine to register markdown-it plugins or rendering rules |

The lightweight engine disables raw HTML, automatic links, conversion of single newlines to `<br>`, and typographic substitutions by default. For chat messages from users or AI models, keep `html: false` and review the HTML returned by custom components and plugins. See [styles and themes](/en/engine/styles) for presentation options.

## Parse before rendering {#tokens}

Call `parse()` first to inspect links, collect headings, or build a custom view. It returns an array of tokens. Each token represents a syntax element such as the start of a heading, its inline contents, or the end of the heading. Inline content and containers store nested tokens in `children`.

This example assigns a numbered `id` to each level-two heading and leaves the heading text unchanged.

```ts
import { createMarkdown, type Env, type Token } from "markdown-it-docu-press";

const md = createMarkdown();

function renderArticle(source: string) {
  const env: Env = {};
  const tokens = md.parse(source, env);
  let count = 0;

  function visit(items: Token[]) {
    for (const token of items) {
      if (token.type === "heading_open" && token.tag === "h2") {
        token.attrSet("id", "section-" + ++count);
      }
      if (token.children) visit(token.children);
    }
  }

  visit(tokens);
  return md.renderTokens(tokens, env);
}

console.log(renderArticle("## Installation\n\n## Usage"));
```

The headings now have `id="section-1"` and `id="section-2"`. A native UI can also traverse the tokens directly and build a view from `type`, `tag`, and `children`.

`env` belongs to one document. Plugins can write to it during parsing and read it while rendering. Pass the same object to `parse` and `renderTokens` for a given document. Create a new one for the next document to keep references and plugin data separate.

To change the HTML structure of a specific syntax element, [register a component or a custom code fence](/en/engine/components).
