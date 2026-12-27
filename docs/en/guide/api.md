---
title: JavaScript and TypeScript API
description: Build, develop and preview a site from Node.js, render individual pages and add plugins to a standalone Markdown instance.
---

Import `build` from `create-docu` to integrate documentation into a release script. Use `renderTheme` when you already have an HTML body. For HTML fragments, call the [Markdown engine](/en/markdown-it-docu-press) directly.

## Install the package {#install}

Projects created with `npm create docu@latest` already include `create-docu`. In other projects, use Node.js 22.12 or later and run this command at the project root.

```bash
npm install --save-dev create-docu@2 --include=optional
```

If you call `renderTheme` or another API at runtime, put `create-docu` in `dependencies`. The package includes TypeScript declarations.

## Build a site

Prepare `docs/` following the [quick start](/en/started). Save this as `build-site.mjs` at the project root, then run `node build-site.mjs`.

```js
import { build } from "create-docu";

try {
  await build("docs");
  console.log("Docs written to docs/.docupress/dist/");
} catch (error) {
  console.error("Build failed", error);
  process.exitCode = 1;
}
```

Node resolves relative directories against the working directory. To run the script from different locations, derive an absolute path from the script URL.

```js
import { fileURLToPath } from "node:url";
import { build } from "create-docu";

const docs = fileURLToPath(new URL("./docs/", import.meta.url));
await build(docs, { mode: "portable" });
```

`build` returns `Promise<void>`. Await it before copying or archiving files. Both modes share an output directory. Save the first edition before building another.

### CommonJS

Existing `.cjs` scripts can keep `require`. The directory alone is sufficient for `build("docs")`, `dev("docs")` and `preview("docs")`.

```js
const { build } = require("create-docu");

build("docs", { mode: "static" }).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
```

## Public API

| Call | Result | Purpose |
| --- | --- | --- |
| `build(dir?, options?)` | `Promise<void>` | Generate all pages and assets |
| `dev(dir?, options?)` | `Promise<void>` | Build, watch source files and start a development server |
| `preview(dir?, options?)` | `void` | Serve existing output locally |
| `defineTheme(overrides?)` | `Theme` | Customize selected theme components |
| `renderTheme(context, overrides?)` | `string` | Render one complete HTML page synchronously |
| `escapeHtml(value)` | `string` | Escape text or a quoted HTML attribute value |

Use `defaultTheme` to call the original component from an override. If you omit the directory, `build`, `dev` and `preview` use the current working directory. Pass an explicit path to avoid publishing unrelated Markdown files.

### BuildOptions

`build` and `dev` take the same options. Omit `theme` and `css` for the defaults. Site builds include the body styles from `markdown-it-docu-press/full.css` and load KaTeX as needed. This example changes paragraph spacing using line height. Both `BuildOptions` and `BuildMode` are public types.

```ts
import { build, type BuildOptions } from "create-docu";

const options = {
  mode: "static",
  base: "/manual/",
  cleanUrls: false,
  css: ".article-content p { line-height: 1.8; }",
} satisfies BuildOptions;

await build("docs", options);
```

| Option | Type | Effect |
| --- | --- | --- |
| `mode` | `BuildMode` | `"static"` generates site paths. `"portable"` uses relative paths and tries to save remote images. |
| `base` | `string` | Static prefix, default `/`. Above, `/started` becomes `/manual/started.html`. |
| `cleanUrls` | `boolean` | Omit `.html` in static page links. Defaults to `false`. |
| `theme` | `Partial<Theme>` | One or more component overrides or a theme from `defineTheme` |
| `css` | `string` | CSS loaded after the defaults and `.docupress/theme.css` |

Call options override [site settings](/en/yaml) for `mode`, `base` and `cleanUrls`. Portable mode ignores `base` and `cleanUrls`. Failed downloads keep their remote URLs. Check the build log for affected pages.

Set `siteUrl`, `lang`, `geo` and `noindex` under `app` in `.docupress/.config.yaml`. With `siteUrl: https://example.org`, the static example above gives `/started` the canonical URL `https://example.org/manual/started.html`. See [SEO and GEO](/en/guide/seo).

A full build renders into a temporary directory. If page rendering fails, the promise rejects and the previous output stays available. If no Markdown pages are found, check the directory and [project structure](/en/guide/structure).

## Development and preview

The development server builds the site, watches files and notifies the browser to refresh.

```js
import { dev } from "create-docu";

await dev("docs", { mode: "static", base: "/manual/" });
```

Editing an existing article usually rebuilds only that page. Adding or removing pages or changing site settings, theme styles or local assets triggers a full build. Restart after changing the host, port or a component defined in your script.

Use a separate script for final preview. `preview` reads `.docupress/dist/` and throws if it does not exist. This example builds first and serves the same deployment prefix.

```js
import { build, preview } from "create-docu";

const options = { mode: "static", base: "/manual/" };
await build("docs", options);
preview("docs", options);
```

The second argument of `preview` accepts only `mode` and `base` to match the output prefix. Existing links remain unchanged. Both servers use `app.host` and `app.port`. Only one process can use a given port at a time. The default is `3000`.

::: tip Startup
The watcher may still be initializing when `dev` resolves. Wait for the URL in the terminal. Stop either server with Ctrl+C. Production only requires the [built files](/en/guide/deploy).
:::

## Render existing content

For articles from a database, editor or another builder, construct a `ThemeContext` in memory. Write the returned string to an HTTP response or a file.

```js
import { renderTheme } from "create-docu";

const html = renderTheme({
  page: {
    lang: "en",
    url: "/guide/notice",
    name: "DocuPress",
    title: "Release notes",
    description: "Changes in this release.",
    content: "<p>Portable mode is now available. Open the home page to read offline.</p>",
  },
  mode: "static",
  resolveUrl: path => path,
  styles: [],
  scripts: [],
});

console.log(html);
```

The resulting `<title>` is “Release notes · DocuPress”. With empty resource lists and an identity resolver, this example includes no theme CSS or interaction script. Pass final browser-accessible URLs in `styles` and `scripts`. Use `build` for filesystem discovery, URL mapping, copying assets, downloading images or generating a sitemap.

### Page and component types

| Type | Purpose |
| --- | --- |
| `Config`, `YamlApp` | Site settings and the `app` field |
| `YamlLocale`, `PageLanguage` | Language settings and the resolved menu links for a page |
| `YamlIndex`, `YamlArticle`, `YamlData` | Home, article and merged settings |
| `PageData` | Source route, settings, article body, outline and pagination |
| `ThemeContext` | Page, build mode, resolver, styles and scripts |
| `Theme`, `ThemeComponent` | A complete theme and an individual synchronous component |

Supply `page.url` as the source route. The root `/` uses the home layout. Use trusted HTML for `page.content` and `page.outlineHtml`. Set `page.pagination.prev` and `page.pagination.next` to objects with `{ name, link }`. Manual `renderTheme` calls supply this data directly. Full site builds generate the outline and pagination for you.

When providing these optional fields manually, include file URLs only for resources that exist.

| Field | Use in the default theme |
| --- | --- |
| `documentTitle` | Page title without the site name. Falls back to `title`. |
| `localeRoot`, `languages` | Language home route and the available translations for this page. See [language versions](/en/yaml#locales). |
| `markdown` | Plain text for **Copy MD**, with the heading and body but no YAML. Requires the theme script. |
| `modified` | Valid explicit page `time` used for `dateModified` |
| `canonicalUrl` | Absolute HTTP or HTTPS canonical URL |
| `markdownUrl`, `llmsUrl` | URLs for this page's Markdown and the site's `llms.txt` |

## Reuse the site's Markdown renderer

DocuPress 2.2.1 calls `renderPage()` from [`markdown-it-docu-press/full`](/en/engine/full) to produce the body and outline. For database content, run `npm install markdown-it-docu-press@^2.2.1` and feed both fragments to the theme.

```js
import { renderTheme } from "create-docu";
import { createFullMarkdown } from "markdown-it-docu-press/full";

const md = await createFullMarkdown();
const { content, outline } = await md.renderPage("## Release checklist\n\n- [x] Build the site");
const html = renderTheme({
  page: {
    lang: "en",
    url: "/release",
    title: "Release notes",
    content,
    outline: { label: "On this page" },
    outlineHtml: outline,
  },
  mode: "static",
  resolveUrl: path => path,
  styles: [],
  scripts: [],
});
console.log(html);
```

The standalone engine disables raw HTML by default. Site builds explicitly enable `markdown: { html: true }` for trusted docs and rewrite internal links through [`transformTokens`](/en/engine/full#tokens).

The default `article` and `home` components wrap Markdown content in `.dp-markdown`. Import `markdown-it-docu-press/full.css` in your frontend for the same typography. When calling `renderTheme` yourself, supply site layout styles and scripts separately.

## Add Markdown plugins

Install the [lightweight engine](/en/engine/basic) alongside `create-docu`. The default installation includes the YAML parser used by `/frontmatter`.

```bash
npm install markdown-it-docu-press@^2.2.1
```

### Style a table on a standalone page

This example separates front matter, registers a plugin, renders a Markdown table with a custom class and uses the theme to produce complete HTML.

```js
import { defaultTheme, renderTheme } from "create-docu";
import { createMarkdown } from "markdown-it-docu-press";
import { parseYaml } from "markdown-it-docu-press/frontmatter";

function reportTables(parser) {
  parser.core.ruler.push("report_tables", state => {
    for (const token of state.tokens) {
      if (token.type === "table_open") token.attrJoin("class", "report-table");
    }
  });
}

const engine = createMarkdown({
  setup(parser) {
    parser.use(reportTables);
  },
});

const source = `---
title: Releases
---

| Version | Feature |
| --- | --- |
| 2.0 | Portable builds |`;

const { data, content } = parseYaml(source);
const html = renderTheme({
  page: {
    lang: "en",
    url: "/releases",
    name: "DocuPress",
    title: String(data.title ?? "Releases"),
    content: engine.render(content),
  },
  mode: "static",
  resolveUrl: path => path,
  styles: [],
  scripts: [],
}, {
  head(context, components) {
    return defaultTheme.head(context, components)
      + "<style>.report-table td { padding: 0.5rem 1rem; }</style>";
  },
});

console.log(html);
```

Look for `<table class="report-table">` in the result. `setup` runs once during engine creation. Reuse the instance with fresh content and metadata for each page.

### Use another renderer inside a site theme

`BuildOptions` has no `setup` or `plugins` fields. For extra content, create an independent engine in your theme. Here it renders a shared reading note above every article.

```js
import { build, defaultTheme, defineTheme } from "create-docu";
import { createMarkdown } from "markdown-it-docu-press";

const notes = createMarkdown({ classes: { strong: "note-key" } });
const notice = notes.renderInline("Check the **version** before using this example.");

const theme = defineTheme({
  article(context, components) {
    const page = {
      ...context.page,
      content: `<p class="reading-note">${notice}</p>` + (context.page.content ?? ""),
    };
    return defaultTheme.article({ ...context, page }, components);
  },
});

await build("docs", {
  theme,
  css: ".reading-note .note-key { color: var(--jxt-main-color); }",
});
```

Those rules affect only the note. The full engine keeps the original [Markdown extensions](/en/markdown), highlighting and outline. To control parsing order completely, parse in your application and call `renderTheme` as in the previous example. See [themes](/en/guide/theme) and [engine components](/en/engine/components).

## Migrate old scripts

Keep passing the docs directory to site APIs. Replace direct engine 1.x calls according to the output you need.

| Old call | Current equivalent |
| --- | --- |
| `DocuPress.getInstance(config)` | Use `.docupress/.config.yaml` for site settings, or create a standalone instance with `await createFullMarkdown(options)` or `createMarkdown(options)`. |
| `instance.parseYaml(markdown)` | Import `parseYaml` from `markdown-it-docu-press/frontmatter` and destructure `{ data, content }`. |
| `await instance.parseMd(content)` or `await instance.parseMd(content, false, data)` | Use `await md.render(content)` in full mode, `md.render(content)` in lightweight mode, or `await md.renderPage(content)` for an outline. The theme handles titles and footers. See [migration](/en/engine/migration#migrate). |
| `instance.render(templatePath, data)` | Define the structure with `defineTheme` and call `build` or `renderTheme`. |
| `instance.renderTemplate(template, data)` | Return HTML from a component. Escape text and quoted attributes with `escapeHtml`. |

Old `views/article.njk`, `views/index.njk` and `views/layouts/` map to `article`, `home` and `layout`. Applications that still depend on Nunjucks can render templates separately and pass trusted HTML into a component.
