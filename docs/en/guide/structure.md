---
title: Files, links and assets
description: Map source files to routes and share images, scripts and public files across articles.
---

This site keeps its sources in `docs/`. Navigation and article links refer to source routes, so a single set of Markdown files works for web hosting and offline reading.

## A real project

Here is part of the documentation tree, with generated files and other chapters omitted.

~~~text
docs/
├── .docupress/
│   ├── .config.yaml
│   └── playground.js
├── public/
│   └── playground.js
├── index.md
├── started.md
├── markdown.md
├── guide/
│   ├── structure.md
│   └── deploy.md
└── engine/
    ├── stream.md
    └── playground.md
~~~

- The root `index.md` uses the home layout. An ordinary `guide/index.md` is an article at `guide/index.html`.
- DocuPress scans regular `.md` files, skipping hidden files and directories, `node_modules` and the public directory.
- Page front matter overrides matching fields in `.docupress/.config.yaml`. Arrays replace whole arrays. See [YAML settings](/en/yaml).
- The default theme works without extra files. Create `.docupress/theme.css` to [override styles](/en/guide/theme). This site's demo scripts are optional.
- New sites use `app.autoSidebar` to group files by directory and label them by filename. An explicit `app.sidebar` lists only the entries you choose. Unlisted articles still get pages.

## Write links {#links}

Use relative paths for neighboring files, root paths for site routes and fragments for sections.

~~~md
[Deployment](./deploy.md)
[Quick start](/started)
[Portable builds](/guide/deploy#portable)
~~~

Try [Deployment](./deploy.md), [Quick start](/en/started) and [Portable builds](/en/guide/deploy#portable). Assign an explicit heading ID to preserve bookmarks after edits.

~~~md
## Portable builds {#portable}
~~~

From `guide/structure.md` the builder produces these paths with `base: /manual/` and `cleanUrls: false`.

| Source | Static | Portable |
| --- | --- | --- |
| `/` | `/manual/` | `../index.html` |
| `/started` | `/manual/started.html` | `../started.html` |
| `./deploy.md#portable` | `/manual/guide/deploy.html#portable` | `./deploy.html#portable` |
| `/favicon.ico` | `/manual/favicon.ico` | `../favicon.ico` |
| `#links` | `#links` | `#links` |

Query parameters and fragments survive conversion. Only scanned pages have HTML routes. Rename links in navigation, sidebars and articles when renaming files.

## Share assets

DocuPress copies the contents of `docs/public/` to the output root. Reference `docs/public/logo.svg` as `/logo.svg`. Our browser tab, header and home page use the built-in `/favicon.ico`.

~~~md
![DocuPress logo =68x68](/favicon.ico)
~~~

![DocuPress logo =68x68](/favicon.ico)

Keep page-specific files alongside the Markdown. For instance, link to `guide/flow.svg` with `![Build steps](./flow.svg)` from another file in `guide/`. The builder copies these formats automatically.

- Images in `avif`, `bmp`, `gif`, `ico`, `jpg`, `jpeg`, `png`, `svg`, `webp` and `apng`.
- Media in `mp3`, `mp4`, `ogg`, `wav` and `webm`, plus PDF files.

Put downloadable samples, fonts and other formats in `public/`. Custom styles ship under `assets/`, so use `url("../logo.svg")` from `.docupress/theme.css`.

::: warning Public files
Readers receive the contents of the public directory as-is. Keep private documents, environment files, tokens and build scripts elsewhere. Avoid filenames that collide with generated pages.
:::

## Embed HTML

DocuPress supports HTML in trusted source files. A portable build resolves this link locally.

~~~html
<a href="/engine/playground">Try incremental rendering</a>
~~~

DocuPress resolves `href`, `src`, `poster` and `action` relative to the current page. Code examples, script bodies and CSS strings remain unchanged. Use [context.resolveUrl](/en/guide/theme) when writing theme components.
