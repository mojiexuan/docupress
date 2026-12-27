---
title: Hosting and offline distribution
description: Choose a build mode, configure subdirectory and extensionless URLs, and cache remote images and PlantUML diagrams.
---

Both modes produce complete HTML files and need no DocuPress process in production. The **Copy MD** button copies the article heading and body without YAML front matter.

| Feature | Static | Portable |
| --- | --- | --- |
| Entry point | Website home page | Double-click `index.html` |
| Internal links | Relative to the deployment prefix | Relative to the current HTML file |
| Remote images and PlantUML | Browser requests the original URL | Builder tries to download images and rewrite URLs |
| KaTeX fonts | Local font files | WOFF2 embedded in local CSS |
| Canonical URLs and `sitemap.xml` | Generated with `app.siteUrl` | Omitted |
| `llms.txt` and individual `.md` files | Enabled unless `app.geo: false` | Omitted |
| Delivery | Upload the output directory's contents | Copy the complete directory or extract the ZIP |

Run these commands at the root of a project created with `npm create docu@latest`. Both use the same output directory. Copy the first build elsewhere if you need both.

## Publish a static site {#static}

~~~bash
npm run build
~~~

Upload **everything inside** `docs/.docupress/dist/` to your hosting directory. For a root deployment, the home page maps to `/index.html`. Keep `assets/`, article folders and public files in their relative positions.

For `https://docs.example.org/`, set `app.siteUrl` to `https://docs.example.org` and keep `base: /`. The generated `robots.txt` will include the sitemap URL. Include that URL yourself if you supply `docs/public/robots.txt`.

### Deploy under a subdirectory

For `https://example.org/manual/`, update `docs/.docupress/.config.yaml` and rebuild.

~~~yaml
app:
  siteUrl: https://example.org
  base: /manual/
  cleanUrls: false
~~~

A navigation link to `/started` now becomes `/manual/started.html`. Upload the site to `manual/` on the server. Leave the prefix out of source links.

Subdirectory builds skip `robots.txt`. Add `Sitemap: https://example.org/manual/sitemap.xml` to the domain's root `robots.txt`. Check the [sitemap and Markdown files](/en/guide/seo) after publishing. Your host must serve `.xml`, `.txt` and `.md` files directly.

### Keep extensionless URLs

For old bookmarks like `/what`, configure the server to serve `/what.html` for `/what` and `/guide/deploy.html` for `/guide/deploy`. Once those rules work, enable `app.cleanUrls: true`.

This setting changes page links, canonical URLs and sitemap entries. Files on disk keep the `.html` suffix. Open a deep URL and refresh to confirm you get the article. Redirecting every unknown route to the home page loses the reader's place.

## Build a portable copy {#portable}

~~~bash
npm run build:portable
~~~

Portable builds ignore `base` and `cleanUrls`. Copy all of `docs/.docupress/dist/` to the other computer and open `index.html`. If using a ZIP, extract it fully first.

### Images and PlantUML

After rendering the article and theme, DocuPress inspects the HTML. For a [PlantUML example](/en/writing/diagrams#uml), the renderer produces an image URL. The portable builder downloads the image to `assets/images/` and replaces the URL with a relative path.

- Supported URLs begin with HTTP, HTTPS or `//`. Sources include `img` and its candidates, lazy-loaded images, `source` elements with `srcset`, video posters, external SVG images, site icons and preloaded images.
- References to the same URL share a download. The builder fetches up to six images at a time, with a 20 MiB limit per image and a 15-second timeout.
- **If a download fails, the builder keeps the original URL and continues.** Check the log for affected pages and URL counts. Those images may be unavailable offline.
- Successful downloads go into `docs/.docupress/cache/images/`. Clear that cache and rebuild if the remote content changes under the same URL. Distribute only `dist/`.

::: warning What leaves your computer
A remote PlantUML URL contains the encoded diagram. The reader's browser requests it in static mode and the build machine requests it in portable mode. Export sensitive diagrams as local files in a controlled environment. Only build trusted documents and themes.
:::

### Check before distribution

1. Check for failed downloads, disconnect from the network and open the extracted home page and a nested article.
2. Test the outline, pagination and color switch. Check code, equations, charts and images.
3. Supply your own CSS backgrounds, fonts, scripts, media and embedded pages through `public/` and reference local files. These resources are outside the automatic image download step.
4. External links still require internet access. Keep essential reading material available locally.

## Update a build

The builder prepares the site in a temporary directory and replaces `docs/.docupress/dist/` on success. Rebuild to remove deleted articles. Changes to `theme.css` generate a new fingerprinted filename. Publish HTML and assets together so pages can find the matching stylesheet.
