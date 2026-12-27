---
title: What is DocuPress?
description: Learn how DocuPress builds a website, what the default theme provides and how to use the Markdown engine on its own.
---

DocuPress is a search-friendly static site generator for blogs, technical documentation and knowledge bases. Write Markdown and get HTML pages with navigation, an outline and highlighted code. You can publish the site on a static host or send readers a portable copy they can open by double-clicking the home page.

The npm package is [create-docu](https://www.npmjs.com/package/create-docu). Run `npm create docu@latest my-docs`, put your files in `my-docs/docs/`, then run `npm run build` from `my-docs`.

This documentation is a DocuPress 2.2.1 project that uses the [engine’s default styles](/en/engine/styles). Home page settings define the buttons, site settings order the sidebar and headings generate the outline.

> [!tip]
> Follow the [quick start](/en/started) to write your first DocuPress guide and read it offline.

## From Markdown to HTML

1. **Find the pages.** DocuPress scans the source directory and assigns each Markdown file a route. The root `index.md` uses the home layout.
2. **Render the content.** DocuPress separates front matter and calls `renderPage()` from [`markdown-it-docu-press/full`](/en/engine/full) to render syntax highlighting, equations, charts and the outline. It resolves internal links for the selected build mode.
3. **Apply the theme.** TypeScript components combine the content, metadata and navigation into HTML. The reading layout takes inspiration from [VitePress](https://vitepress.dev/){target="_blank"}.
4. **Write the site.** The builder writes HTML, shared styles, scripts and public assets to `docs/.docupress/dist/` for hosting or local use.

::: details Where does this page come from?
This page lives in `docs/en/what.md`. Its heading comes from the `title` field. The sidebar in `docs/.docupress/.config.yaml` determines the next page in the sequence.
:::

## Less JavaScript {#较少的javascript}

The HTML already contains the article, outline, syntax highlighting, description, author and keywords. Readers can browse pages and follow links with JavaScript disabled.

A small script handles color mode, mobile menus, outline tracking and copying. Use **Copy MD** beside an article title to copy its heading and Markdown body without the YAML settings. This also works in portable builds.

ECharts generates SVG at build time, so readers do not have to download the chart library. The [playground](/en/engine/playground) and [chat demo](/en/engine/chat) run the lightweight engine in the browser.

## Where to start

| Goal | Guide |
| --- | --- |
| Write a project guide or maintain a knowledge base | [Files, links and assets](/en/guide/structure) |
| Share a blog archive or a product manual offline | [Portable builds](/en/guide/deploy#portable) |
| Generate a sitemap or share Markdown with AI assistants | [SEO and GEO](/en/guide/seo) |
| Document request parameters, return values and JSON together | [API documentation](/en/writing/apidoc) |
| Include charts, equations or sequence diagrams | [Charts and diagrams](/en/writing/diagrams) |
| Match a site's colors and navigation to your product | [Customize the theme](/en/guide/theme) |

## markdown-it-docu-press

An application that already has a layout can use [markdown-it-docu-press](/en/markdown-it-docu-press) directly. Choose the [full renderer](/en/engine/full) for the writing extensions used here, or use the lightweight entry below for synchronous HTML and token output. Both run in the browser and Node.js.

~~~ts
import { createMarkdown } from "markdown-it-docu-press";

const md = createMarkdown();
const html = md.renderInline("Read the **DocuPress** docs");
// Read the <strong>DocuPress</strong> docs
~~~

The same instance can create a separate stream for each AI response. See [incremental rendering](/en/engine/stream) for debouncing, patches and DOM updates.
