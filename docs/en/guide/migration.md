---
title: Migrate to DocuPress 2.2.1
description: Move from Nunjucks templates while preserving existing Markdown, routes and site assets.
---

DocuPress 2.2.1 renders complete HTML pages with TypeScript components at build time. Keep your Markdown and routes, move navigation and layout into site settings and the theme, then generate a static or portable edition.

## Upgrade from 2.0.0 or 2.2.0 {#from-2}

Keep your articles, site settings and build commands. Run these commands in the project root to update `create-docu` and rebuild your site.

```bash
npm install -D create-docu@^2.2.1 --include=optional
npm run build
```

Version 2.2.0 made the [engine theme](/en/engine/styles) the default and added Markdown copies of public pages and a `llms.txt` index to static builds. See [SEO and GEO](/en/guide/seo) for configuration options. If you customized article styles in 2.0.0, review the selectors in `docs/.docupress/theme.css`. DocuPress still loads site overrides last.

In 2.2.1, the [copy button on each code block](/en/writing/code#name) shows a checkmark after a successful copy. You can keep your Markdown unchanged.

## Identify your old project

Projects created by `create-docu@0.0.4` included a server, templates and rendering source. Start with `npm create docu@latest my-docs`. Copy articles from `src/docs/` to `my-docs/docs/` and assets from `src/public/` to `my-docs/docs/public/`. Move site settings from `src/.config.yaml` to `my-docs/docs/.docupress/.config.yaml`. Keep the new `package.json`. Run `npm run build` in `my-docs`.

If your server starts from `index.js` and uses `.njk` templates in `views/`, back up the articles, settings, templates and assets. Follow the [quick start](/en/started) in a fresh directory and test the pages and links before switching sites.

| Previous files | Destination |
| --- | --- |
| `docs/*.md` | Keep the names and directories. Check front matter and links. |
| `views/index.njk` | Move actions, features and footer into `docs/index.md` front matter. |
| `views/article.njk` | Start with the default layout, then customize the `article` component. |
| `views/layouts` | Replace individual components such as `layout`, `head`, `header`, `sidebar` and `outline`. |
| `views/css` and `views/js` | Put style overrides in `.docupress/theme.css` and public scripts in `public/`. Load scripts where needed. |
| Rendering and server code in `index.js` | Build static pages or call [build](/en/guide/api) from a script. |
| Root `dist/` | Deploy `docs/.docupress/dist/`. |

Rewrite template expressions and loops as [TypeScript theme components](/en/guide/theme). `page.content` already contains HTML. Use `escapeHtml` for plain text and attributes.

## Update site settings

Put shared fields under `app` in `docs/.docupress/.config.yaml`. Use `slogan` on the home page and `name` and `link` in sidebar items. Remove duplicate page-level `sidebar` arrays if you want articles to follow the site navigation.

When `title` in front matter supplies the page heading, start your article at `##` to avoid duplicate titles.

## Preserve existing URLs

The original DocuPress docs kept these six routes. The links below lead to their English versions. Check [server URL mapping](/en/guide/deploy#static) for extensionless bookmarks.

| Original route | English page |
| --- | --- |
| `/` | [DocuPress](/en/) |
| `/what` | [What is DocuPress?](/en/what) |
| `/started` | [Quick start](/en/started) |
| `/yaml` | [YAML settings](/en/yaml) |
| `/markdown` | [Markdown extensions](/en/markdown) |
| `/markdown-it-docu-press` | [Markdown engine](/en/markdown-it-docu-press) |

When splitting an article, keep the original IDs with links to the new pages. Check old fragments, especially explicit IDs and repeated headings.

## Verify rendering

- Test your existing [API markup](/en/writing/apidoc), [charts](/en/writing/diagrams) and [code highlighting](/en/writing/code) with the full renderer.
- If your application calls `getInstance`, `parseMd` or `renderTemplate`, see [engine migration](/en/engine/migration). [`createFullMarkdown()`](/en/engine/full) includes the writing extensions and disables raw HTML by default when used independently.
- Test the hosted site and portable copy. Open the home page, nested pages and deep links. Check pagination, menus, images, code blocks, formulas and theme switching. Follow the [offline checklist](/en/guide/deploy#portable) before distributing external images.
