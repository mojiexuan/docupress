---
title: Plugins
description: Import just the plugins you need for YAML, editor previews, API documentation, and charts. Handle unfinished Markdown during streaming.
---

Use [full rendering](/en/engine/full) for the entire set of DocuPress authoring extensions. This guide shows how to add individual rules to the lightweight engine, customize chart output, parse YAML independently, and generate editor previews.

| Entry point | Exports and purpose | Setup |
| --- | --- | --- |
| `markdown-it-docu-press` | `createMarkdown` creates a lightweight engine | See [installation and usage](/en/markdown-it-docu-press#install) |
| `markdown-it-docu-press/full` | `createFullMarkdown` renders an article and an outline with highlighting, math, and charts | See [full rendering](/en/engine/full) |
| `markdown-it-docu-press/export` | `createExporter` generates HTML, PDF, Word, and PNG files | See [document export](/en/engine/export) for per-format requirements |
| `markdown-it-docu-press/full.css` | Styles for the full engine | Add the `dp-markdown` class to the container |
| `markdown-it-docu-press/frontmatter` | `parseYaml` separates YAML from the body | Default installation includes `yaml` |
| `markdown-it-docu-press/editor` | `renderDocument` and `renderWriting` generate [previews and source marks](#editor) | Default installation includes `yaml` |
| `markdown-it-docu-press/apidoc` | `apiDocPlugin` parses API documentation directives | Register with `parser.use` |
| `markdown-it-docu-press/chart` | `chartPlugin` reads JSON5 chart options | Supply a synchronous `render` callback |
| `markdown-it-docu-press/dom` | `createDomSink` applies stream updates to an element. `mountCodeBlocks` activates tabs and copy controls | See [streaming](/en/engine/stream) and [full rendering](/en/engine/full#browser) |
| `markdown-it-docu-press/typewriter` | `createTypewriter` buffers chunks and fades in characters | See [character fade-in](/en/engine/typewriter) |
| `markdown-it-docu-press/history` | `createHistoryRenderer` renders a range of messages | See [message history](/en/engine/history) |
| `markdown-it-docu-press/theme.css` | Styles scoped to `.dp-markdown` | See [styles and themes](/en/engine/styles) |

## Add tasks and math to the lightweight engine {#task-math}

In a Vite TypeScript project, install the task list and math plugins. The `katex` package supplies the styles and fonts for equations.

```sh
npm install markdown-it-docu-press@^2.2.0 @mdit/plugin-tasklist @mdit/plugin-katex katex
```

Keep `<div id="app"></div>` in the HTML and put the following code in `src/main.ts`.

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { tasklist } from "@mdit/plugin-tasklist";
import { katex } from "@mdit/plugin-katex";
import "katex/dist/katex.min.css";

const md = createMarkdown({
  setup(parser) {
    parser.use(tasklist).use(katex);
  },
});

const source = "- [x] Complete the derivation\n\n$E = mc^2$";
document.getElementById("app")!.innerHTML = md.render(source);
```

The page displays a checked box and a typeset equation. Remove `setup` and the page displays `[x]` and `$E = mc^2$` as text. With plugins registered, stream updates still use debouncing and parse the whole document on each refresh by default. To render the text incrementally and show tasks and math at the end, use `md.createStream({ deferPlugins: true })`.

For other features, see the [extension migration table](/en/engine/migration#extensions). The full engine already enables these plugins. Skip manual registration when using `createFullMarkdown()`.

## Separate YAML from the body {#yaml}

The YAML section between delimiters at the top of a document is called front matter. The default installation includes `yaml`. If you skipped optional dependencies and only need the YAML parser, install it separately.

```bash
npm install yaml@^2.9.1
```

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { parseYaml, type FrontMatter } from "markdown-it-docu-press/frontmatter";

const source = "---\ntitle: Quick start\n---\nInstall the **dependencies**.";
const { data, content }: FrontMatter = parseYaml(source);
const title = typeof data.title === "string" ? data.title : "Untitled";
const html = createMarkdown().render(content);

console.log(title); // Quick start
console.log(html);  // <p>Install the <strong>dependencies</strong>.</p>
```

`data` has the type `Record<string, unknown>`. Check the type of each field before reading it. You can pass `content` directly to the engine. The parser leaves the title and other metadata out of the body.

- Put the opening `---` on the first line. Close with `---` or `...` alone on a line. The parser accepts a UTF-8 BOM and LF, CRLF, or CR line endings.
- If the delimiters are incomplete, `data` is an empty object and `content` contains the original input. When streaming a document with front matter, wait for the complete header before sending the body to the Markdown stream.
- Invalid YAML throws a parsing error. The top level must be a mapping. Arrays, strings, and numbers throw a `TypeError`. Empty documents and `null` become an empty object.

## Editor previews and source marks {#editor}

The `/editor` entry point processes a complete document in a browser, a Web Worker, or Node.js. It checks for front matter and needs [the YAML parser](#yaml) even if your documents contain no YAML.

```ts
import {
  extractExcerpt, imageSources, renderDocument, renderWriting,
} from "markdown-it-docu-press/editor";

const source = "# DocuPress\n\nUse **portable mode**.\n\n![Site icon](logo.png)";
const preview = renderDocument(source);
console.log(preview.headings[0]?.line); // 1

const layout = renderWriting(source);
const mark = layout.marks.find(item => item.kind === "bold");
if (mark) console.log(source.slice(mark.from, mark.to)); // **portable mode**
console.log(extractExcerpt(source, "DocuPress")); // Use portable mode.
console.log(imageSources(source)); // ["logo.png"]
```

`renderDocument` returns the article HTML and a heading outline for standalone previews. `renderWriting` returns the outline, source marks, previewable blocks, and table layout together for an editor. Line numbers start at 1. The `from` and `to` offsets count UTF-16 code units in the original source and work directly with `slice`.

Relative image paths are stored in `data-local-image`. The host application validates paths and reads images only from directories it can access. `imageSources` resolves reference-style images and ignores image syntax in code examples.

## Generate API documentation

`apiDocPlugin` turns the fields between `@apiStart` and `@apiEnd` into request parameter tables, response tables, and code samples. This example generates the HTML for an endpoint.

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { apiDocPlugin } from "markdown-it-docu-press/apidoc";

const md = createMarkdown({
  setup(parser) {
    parser.use(apiDocPlugin, {
      className: "apidoc user-api",
      onError(error) {
        console.error("Could not render the API example", error);
      },
    });
  },
});

const source = [
  "@apiStart",
  "@apiName Get user",
  "@apiMethod GET",
  "@apiPath /users/{id}",
  "@apiParam {number} [id=1] <required> User ID",
  "@apiSuccess {string} [name] Username",
  "@apiSuccessExample {json}",
  '{"name":"Lin Qing"}',
  "@apiEnd",
].join("\n");

console.log(md.render(source));
```

The default wrapper class is `apidoc`. The plugin also adds a method-specific class such as `apidoc-get`. Setting `className` replaces the base class. Include `apidoc` as shown above to keep the built-in styles.

| `ApiDocPluginOptions` field | Purpose |
| --- | --- |
| `highlight(code, language)` | Return highlighted HTML for the `<code>` element or an empty string to use escaped source |
| `render(data, context)` | Replace the entire API documentation block using the typed `ApiDoc` object |
| `className`, `onError` | Set the wrapper class or handle rendering errors |

For example, an endpoint index might only need the HTTP method and path. This configuration replaces the default tables with compact markup.

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { apiDocPlugin, type ApiDocPluginOptions } from "markdown-it-docu-press/apidoc";

const compact: ApiDocPluginOptions = {
  render(data, { escapeHtml }) {
    const path = escapeHtml(data.path ?? "/");
    return `<code>${data.method} ${path}</code>`;
  },
};

const md = createMarkdown({
  setup: parser => parser.use(apiDocPlugin, compact),
});

console.log(md.render("@apiStart\n@apiMethod get\n@apiPath /users\n@apiEnd"));
```

The plugin converts `data.method` to uppercase and uses `ALL` for a missing or unknown method. The fields `header`, `param`, `body`, `success`, and `error` are arrays of type `ApiField[]`. The `successExample` and `errorExample` fields contain `language` and `code`. See [API documentation](/en/writing/apidoc) for all fields and syntax.

## Render a chart

`chartPlugin` reads a JSON5 object between `@chartStart` and `@chartEnd`. Your application chooses how to display it, for example as SVG, a table, or other HTML. The plugin itself does not load ECharts.

This example displays a percentage using the native HTML `<meter>` element. Checking types and restricting the range before inserting attributes keeps arbitrary values out of the HTML.

```ts
import { createMarkdown } from "markdown-it-docu-press";
import { chartPlugin, type ChartPluginOptions } from "markdown-it-docu-press/chart";

const meter: ChartPluginOptions = {
  render(options, { escapeHtml }) {
    const { title, value } = options;
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new TypeError("value must be a finite number");
    }
    const percent = Math.max(0, Math.min(100, value));
    const label = escapeHtml(typeof title === "string" ? title : "Progress");
    return `<label>${label} <meter max="100" value="${percent}">${percent}%</meter></label>`;
  },
  onError(error) {
    console.error("Invalid chart configuration", error);
  },
};

const md = createMarkdown({
  setup: parser => parser.use(chartPlugin, meter),
});

console.log(md.render("@chartStart\n{ title: 'Completion', value: 72, }\n@chartEnd"));
```

The required `render` callback returns the inner HTML or SVG. The plugin wraps it in `<div class="chart">` by default. Change the class with `className`. The options have the type `Record<string, unknown>`. The top level must be an object. Arrays, `null`, and primitive values are rejected, as are the keys `__proto__`, `constructor`, and `prototype`.

DocuPress sites and the standalone [full engine](/en/engine/full) use ECharts to generate SVGs for desktop and mobile. You can use the examples in [charts and diagrams](/en/writing/diagrams) directly.

## Handle incomplete input and errors

Both directive plugins require each opening and closing marker on its own line. While only the opening marker is present, the engine shows escaped source inside `<pre><code>` and skips `render` and `onError`. This lets a streamed reply display partial input.

After a directive closes, a chart parsing error or custom renderer exception triggers the optional `onError(error, context)` callback. The plugin then falls back to escaped source. `DirectiveContext` provides the inner `source`, the current `env`, `className`, and `escapeHtml`. Custom renderers and highlighters must return trusted HTML synchronously.

## Migrate from 1.x {#migrate}

If your project uses `getInstance`, `parseMd`, or `renderTemplate`, see the [API comparison and migration example](/en/engine/migration).

## Check the browser bundle {#size}

Import only the features you need in the browser. See [bundle sizes by entry point](/en/engine/performance#size) for compressed sizes.
