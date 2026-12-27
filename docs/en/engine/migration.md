---
title: Migrate from 1.x to 2.2.1
description: Replace singleton access, front matter parsing, and template calls while preserving your existing article preview.
---

Locate the parts of your project that parse YAML, render the article body, and build the surrounding page. After upgrading, use an independent engine instance for the article and keep the layout in your application.

To keep the site’s writing extensions, use [`createFullMarkdown()`](/en/engine/full). The default installation includes the YAML parser used in the article preview below.

```bash
npm install markdown-it-docu-press@^2.2.1
```

If you already use 2.x, keep your rendering code and import `createExporter` from `markdown-it-docu-press/export` wherever you need to [export a document](/en/engine/export). Pass `{ engine: md }` to reuse your existing rendering rules.

## Map the old API to 2.2.1 {#migrate}

The 1.x API combined singleton state, YAML, Markdown, and template rendering in one object. Look for a sequence like this in your project.

```js
// For 1.1.1
import DocuPress from "markdown-it-docu-press";

const docuPress = DocuPress.getInstance(config);
const { data, content } = docuPress.parseYaml(markdown);
const body = await docuPress.parseMd(content, false, data);

docuPress.render("/views/article.njk", { ...data, content: body });
docuPress.renderTemplate("{{ content | safe }}", { ...data, content: body });
```

In 1.1.1, the second argument controls whether to add the article wrapper. Use `parseMd(content)` for the body alone. In 1.0.6, the second argument was the page configuration, as in `parseMd(content, data)`.

| Old call or behavior | Replacement in 2.2.1 |
| --- | --- |
| `new DocuPress(config)`, `getInstance(config)`, `setConfig(config)` | Create a full engine with `await createFullMarkdown(options)` or a lightweight one with `createMarkdown(options)` |
| `docuPress.parseYaml(markdown)` | Import `parseYaml` from `/frontmatter` |
| `await docuPress.parseMd(content, false, data)` | Use `await md.render(content)` with the full engine or `md.render(content)` with the lightweight engine |
| `await docuPress.parseMd(content, true, data)` | Use `await md.renderPage(content)` to generate the body and outline. Supply the title, footer, and layout in the application or site theme |
| `render(templatePath, data)`, `renderTemplate(templateString, data)` | Render the page in your application or use DocuPress TypeScript theme components |
| Line breaks, automatic links, and typographic substitutions | Enabled by default in the full engine. In the lightweight engine, enable `markdown.breaks`, `markdown.linkify`, and `markdown.typographer` individually |
| Built-in Shiki, math, footnotes, and table of contents | Enabled by default in the full engine. With the lightweight engine, use `markdown.highlight`, `fences`, or `setup` to add the features you need |
| Existing callout styles | The full engine keeps `.custom-container`. The lightweight engine uses `.dp-container[data-type]` and `.dp-container-title`. Change the markup with `components` |

Check old calls to `render` carefully. **In 2.x, `md.render("article.njk")` treats the filename itself as Markdown text.** The engine neither reads template files nor evaluates template expressions.

## Map existing extensions {#extensions}

DocuPress and the standalone [full engine](/en/engine/full) include the extensions below. Use the [Markdown examples](/en/markdown) directly. Refer to this table if you want to assemble your own plugin set for the lightweight engine.

| Feature | How to enable it with `createMarkdown()` |
| --- | --- |
| Tables, strikethrough, callouts, and disclosures | Built in. Available containers include `info`, `tip`, `warning`, `danger`, and `details` |
| Tasks and KaTeX equations | Install and register `@mdit/plugin-tasklist` and `@mdit/plugin-katex`. See the [complete example](/en/engine/plugins#task-math) |
| Footnotes, abbreviations, definition lists, and emoji | Register `markdown-it-footnote`, `markdown-it-abbr`, `markdown-it-deflist`, and `markdown-it-emoji` respectively |
| Subscripts, superscripts, insertions, and highlights | Register `markdown-it-sub`, `markdown-it-sup`, `markdown-it-ins`, and `markdown-it-mark` respectively |
| Heading anchors, table of contents, and custom attributes | Register `markdown-it-anchor`, `markdown-it-toc-done-right`, and `markdown-it-attrs`. Limit allowed attributes for external input |
| Alerts, ruby annotations, and spoilers | Register `@mdit/plugin-alert`, `@mdit/plugin-ruby`, and `@mdit/plugin-spoiler` |
| Image captions, lazy loading, and image sizes | Register `@mdit/plugin-figure`, `@mdit/plugin-img-lazyload`, and `@mdit/plugin-img-size` |
| Code highlighting | Pass a synchronous highlighter to `markdown.highlight`. With Shiki, initialize it in advance or process code blocks between `parse` and `renderTokens` |
| PlantUML | Register `@mdit/plugin-plantuml`. The generated image URLs require a reachable PlantUML service |
| API documentation and ECharts | Register the [API and chart plugins](/en/engine/plugins) with `setup`. The `/chart` plugin parses the configuration. Your application invokes the chart library |

Both standalone entry points escape raw HTML by default. Keep `markdown.html` disabled for user input and AI replies. Footnotes and the table of contents depend on the complete document. The [full engine](/en/engine/full#stream) processes the full text at the end of a stream. The lightweight engine can also [defer custom plugins until completion](/en/engine/stream#defer-plugins).

## Preview an article with the lightweight engine {#preview}

This example rebuilds a simple article preview. The old global title becomes a default that each document can override in its YAML. Native browser elements hold the title and body.

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { parseYaml } from "markdown-it-docu-press/frontmatter";

const md = createMarkdown({
  markdown: { breaks: true, linkify: true, typographer: true },
});

function preview(markdown: string, defaultTitle = "User guide") {
  const { data, content } = parseYaml(markdown);
  const article = document.createElement("article");
  const heading = document.createElement("h1");
  const body = document.createElement("div");

  heading.textContent = typeof data.title === "string" ? data.title : defaultTitle;
  body.innerHTML = md.render(content);
  article.append(heading, body);
  return article;
}

document.body.append(preview("---\ntitle: Installation\n---\nSet up **Node.js**."));
```

An existing application can keep its template system and pass in the rendered body and validated metadata. To build a complete site, use [DocuPress TypeScript theme components](/en/guide/theme) for the header, body, outline, and footer.

## Verify the result

Compare the old and new output for a document containing links, single newlines, callouts, and fenced code. Check [engine configuration](/en/engine/basic#config) for formatting, [styles and themes](/en/engine/styles) for presentation, and [components and rules](/en/engine/components) for custom syntax. To upgrade a full documentation site, see the [DocuPress migration guide](/en/guide/migration).
