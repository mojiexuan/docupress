---
title: Custom components and rules
description: Register containers with components, customize code fences by language, and install markdown-it rules with setup.
---

After you [create an engine](/en/markdown-it-docu-press), choose the simplest way to make your change. Override CSS variables to change colors, add a function to `components` to insert a disclosure panel, or use `fences` to turn a particular kind of code block into a preview.

## Register a disclosure panel

The following example registers an `answer` component. An author can start an answer with `::: answer` and continue to use Markdown inside it.

```ts
import { createMarkdown, type Component } from "markdown-it-docu-press";

const answer: Component = ({ title, html, escapeHtml }) => {
  const label = escapeHtml(title || "Show answer");
  return `<details class="answer"><summary>${label}</summary>${html}</details>`;
};

const md = createMarkdown({ components: { answer } });
const source = [
  ":::: answer Why is there no line break?",
  "Two consecutive lines form **one paragraph**.",
  "",
  "::: tip",
  "To turn a single newline into a break, set `breaks: true`.",
  ":::",
  "::::",
].join("\n");

console.log(md.render(source));
```

Open a container with at least three colons, the registered name, and an optional title. The closing line contains only colons and must use at least as many as the opening line. The example uses four for the outer container and three for the inner one to make the nesting easy to see. Colons inside fenced code remain literal.

- Names are case sensitive. Start with an English letter and use letters, digits, underscores, or hyphens for the remaining characters. Invalid names throw a `TypeError`.
- The built-in containers are `info`, `tip`, `warning`, `danger`, and `details`. Register a component with the same name to replace one. Set `defaultComponents: false` to keep only your own components.
- Default callouts use `.dp-container[data-type]` and `.dp-container-title`. Unregistered names fall back to ordinary Markdown.

A `Component` is a synchronous function. Its `ComponentContext` includes these fields.

| Field | Meaning |
| --- | --- |
| `name`, `title` | The component name and original title. The title has not been HTML escaped |
| `html` | Rendered body including nested components, ready to place in the outer markup |
| `tokens` | Read-only array of tokens for the component body |
| `closed` | Whether the input contains the closing delimiter |
| `env` | The current parsing environment, such as the object passed to `md.render(source, env)` |
| `escapeHtml(text)` | Escape plain text before inserting it into HTML |

## Customize a code fence {#fences}

Suppose a `~~~preview` fence contains JSON that can only be parsed once all data has arrived. Show a placeholder until the fence closes and fall back to the source text if parsing fails. Other languages keep their usual rendering rules.

```ts
import { createMarkdown, type FenceRenderer } from "markdown-it-docu-press";

const preview: FenceRenderer = ({ code, meta, closed, escapeHtml }) => {
  if (!closed) return "<p>Receiving data…</p>";
  let formatted: string;
  try {
    formatted = JSON.stringify(JSON.parse(code), null, 2);
  } catch {
    formatted = code;
  }
  return `<figure><figcaption>${escapeHtml(meta)}</figcaption>`
    + `<pre><code>${escapeHtml(formatted)}</code></pre></figure>`;
};

const md = createMarkdown({ fences: { preview } });
console.log(md.render('~~~preview Query results\n{"count":3}\n~~~'));
```

In `FenceContext`, `language` is the first whitespace-delimited word after the opening fence, here `preview`. The remaining text, `Query results`, is `meta`. The original code is in `code`. The fields `closed`, `env`, and `escapeHtml` work the same way as in a component.

To change only highlighting, configure `markdown.highlight`. The callback must return highlighted markup synchronously. Return an empty string to let the default renderer escape the code. You can initialize an asynchronous highlighter before rendering or process code tokens between `parse()` and `renderTokens()`. During streaming, defer expensive work until the fence closes whenever possible.

## Install a markdown-it rule

The `setup` function receives the underlying parser when the engine is created. Call `parser.use(plugin, options)` to install a plugin or edit the parser’s rendering rules directly. This example opens links starting with `http://` or `https://` in a new tab.

```ts
import { createMarkdown } from "markdown-it-docu-press";

const md = createMarkdown({
  setup(parser) {
    parser.renderer.rules.link_open = (tokens, index, options, _env, renderer) => {
      const token = tokens[index]!;
      const href = token.attrGet("href");
      if (typeof href === "string" && /^https?:\/\//i.test(href)) {
        token.attrSet("target", "_blank");
        token.attrSet("rel", "noopener noreferrer");
      }
      return renderer.renderToken(tokens, index, options);
    };
  },
});

console.log(md.renderInline("[example](https://example.org)"));
```

When you register `setup`, each stream refresh parses the entire document by default. Debouncing still applies. A table of contents, footnotes, and numbering across paragraphs often depend on the whole document. For a rule like the one above that only reads the current link, verify that the output stays the same before enabling [incremental rendering](/en/engine/stream).

::: warning Handle custom HTML carefully
The engine uses strings from components, fences, and plugins directly as HTML. Escape source text such as titles, metadata, and code. Check the URL scheme before inserting a link. Keep raw HTML disabled for untrusted input and sanitize the final output before displaying it when necessary.
:::

## Apply a theme

Add `dp-markdown` to the container and import the engine’s CSS. See [Apply the default theme](/en/engine/styles#theme) for a complete example.

## Use your own CSS classes

The `classes` option appends CSS classes to headings, paragraphs, links, code, and other elements. See [mapping element names to classes](/en/engine/styles#classes).
