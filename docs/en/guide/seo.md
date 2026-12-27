---
title: SEO and GEO
description: Generate canonical URLs, a sitemap, llms.txt and Markdown pages. Choose which documents to index.
---

For search engine optimization (SEO), start with clear titles and summaries. Set a public origin to generate a sitemap. For generative engine optimization (GEO), DocuPress publishes Markdown copies and an `llms.txt` index for compatible readers and AI assistants.

## Configure a public origin {#site-url}

For a site at `https://example.org/manual/`, edit `docs/.docupress/.config.yaml`, then [build and publish](/en/guide/deploy#static).

~~~yaml
app:
  name: Product manual
  lang: en
  siteUrl: https://example.org
  base: /manual/
  cleanUrls: false
~~~

`siteUrl` accepts an HTTP or HTTPS origin with an optional port. Omit paths, queries and fragments. Specify the subdirectory in `base`. For a root deployment, omit `base` or use `/`.

For `docs/guide/install.md`, the default theme writes a `rel="canonical"` link in the HTML `<head>`. The sitemap uses the same URL.

| Setting | Home | Installation guide |
| --- | --- | --- |
| `cleanUrls: false` | `https://example.org/manual/` | `https://example.org/manual/guide/install.html` |
| `cleanUrls: true` | `https://example.org/manual/` | `https://example.org/manual/guide/install` |

Enable `cleanUrls` only if your host supports extensionless URLs. Without `siteUrl`, DocuPress skips canonical URLs and the sitemap. It can still generate [Markdown files](#geo).

### Help crawlers find the sitemap

For a root deployment, static builds generate `robots.txt` and include the sitemap address if you configured `siteUrl`. Supply `docs/public/robots.txt` to use your own rules.

For `/manual/`, add the following line to `https://example.org/robots.txt` while retaining existing rules.

~~~text
Sitemap: https://example.org/manual/sitemap.xml
~~~

## Set page metadata {#metadata}

Save this as `docs/guide/install.md`. Use the actual revision date for `time`.

~~~md
---
title: Installation guide
description: Install the desktop client and import existing settings.
time: "2026-06-18"
---

## Install the client

Download the installer for your operating system, open it and follow the instructions.
~~~

The article tab reads “Installation guide · Product manual” and the home page reads “Product manual”. Without `title`, DocuPress uses the first level-one heading or the filename. Without `description`, it looks for an opening paragraph and extracts up to 160 characters.

The theme generates Open Graph and Twitter Card metadata and JSON-LD structured data. The home page uses `WebSite` and articles use `TechArticle`.

When you [configure language versions](/en/yaml#locales), the theme adds `rel="alternate"` links with `hreflang` for matching articles. For example, `docs/guide/install.md` and `docs/en/guide/install.md` point to one another. Configure `siteUrl` for absolute URLs. The language menu can send readers to a home page if an article has no translation. That fallback stays out of the translation metadata.

Only a valid `time` in page front matter sets sitemap `lastmod` and JSON-LD `dateModified`. Use a date such as `"2026-06-18"` or a timestamp with a timezone such as `"2026-06-18T14:30:00+08:00"`. The builder never substitutes a global date or build time.

## Publish Markdown {#geo}

Static builds generate these files by default.

| Path | Contents |
| --- | --- |
| `/manual/llms.txt` | Site introduction and links to Markdown pages |
| `/manual/index.md` | Home page in Markdown |
| `/manual/guide/install.md` | Installation guide title and body without front matter |

With `siteUrl` set, each Markdown copy includes a link to its source page. A matching file in `docs/public/` takes precedence. Keep any custom `llms.txt` or `sitemap.xml` up to date yourself.

In the HTML `<head>`, `rel="alternate"` points to the page's Markdown and `rel="describedby"` points to `llms.txt`. Site paths still work without `siteUrl`. The `.md` extension remains with `cleanUrls` enabled.

To disable automatic Markdown copies, `llms.txt` and their discovery links while keeping the sitemap and page metadata, set

~~~yaml
app:
  geo: false
~~~

::: tip Indexing and citations
Tools that support the [llms.txt proposal](https://llmstxt.org/) can use this index. Google's AI search features do not require it. See the [Google Search guidance](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide). Publishing files cannot guarantee indexing, ranking or citations.
:::

### Copy an article

Use **Copy MD** beside the title to copy the title and body without YAML settings. This works with `geo` disabled and in portable mode without separate `.md` files.

Both copied and published Markdown omit standalone scripts, style blocks and HTML comments. Examples inside code fences remain intact.

## Exclude a page {#noindex}

For an older installation guide that must stay accessible, use `noindex: true` in page front matter.

~~~md
---
title: Legacy installation guide
noindex: true
---

This page covers the previous client.
~~~

The theme adds a `noindex` directive and omits the canonical, alternate and describedby links. DocuPress excludes the page from generated `sitemap.xml` and `llms.txt` and skips its Markdown copy. Set `app.noindex: true` for the whole site. A page cannot reverse that setting with `noindex: false`.

::: warning The page is still public
Anyone with the URL can read and copy the article. Keep private information out of a public build.
:::
