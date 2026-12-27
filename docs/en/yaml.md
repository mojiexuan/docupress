---
title: YAML settings
description: Configure site metadata, navigation, the home page and per-page overrides for static and portable builds.
---

Put shared settings under `app` in `docs/.docupress/.config.yaml`. Put page titles and descriptions at the top of each Markdown file. You can omit either set of settings. If an article starts with `# Title`, keep the heading.

## Configure a site {#全局配置}

Assume `docs/` contains `index.md`, `what.md`, `started.md` and `yaml.md`. Save this as `docs/.docupress/.config.yaml` to share a sidebar across the three articles.

```yaml
app:
  name: DocuPress
  lang: en
  siteUrl: https://docs.example.org
  description: Write and publish static documentation with Markdown
  slogan: Write once, read online or offline
  favicon: /favicon.ico
  keywords: DocuPress, Markdown, static docs
  author: DocuPress Docs Team
  host: "127.0.0.1"
  port: 5210
  public: /public
  base: /
  cleanUrls: false
  operates:
    - name: Home
      link: /
    - name: Quick start
      link: /started
    - name: theme
    - name: github
      link: https://github.com/mojiexuan/docupress
      blank: true
  menu:
    label: Menu
  outline:
    label: On this page
  sidebar:
    - name: Introduction
      items:
        - name: What is DocuPress?
          link: /what
        - name: Quick start
          link: /started
    - name: Reference
      items:
        - name: YAML settings
          link: /yaml
```

Replace `siteUrl` with your public origin or leave it out until you have a domain. Save the following article as `docs/started.md`. The sidebar highlights **Quick start**. Previous leads to `/what` and Next crosses into the next group at `/yaml`.

```markdown
---
title: Quick start
description: Publish your first Markdown page.
time: "2026-06-18"
---

## Prepare the files

Create a home page in the docs directory.
```

## Which settings take precedence?

Site settings start with `app:`. Page settings, also called front matter, go directly between two `---` lines at the very start of the file. Avoid a leading blank line. Without the closing delimiter, the parser treats the block as article text.

| Value | Priority, highest first |
| --- | --- |
| Article title | Page `title` → first level-one heading → filename |
| Summary | Page `description` → first paragraph → site description |
| Author, navigation and shared data | Page front matter → matching `app.locales` entry → site `app` → defaults |
| Build mode, base path and URL suffix | Call options → site `app` → defaults |
| Source directory | CLI directory argument or first API argument |

Merging is shallow. A page's `sidebar` replaces the entire shared sidebar. Omit it to inherit the site's navigation. The same rule applies to `operates`, `menu` and `outline`.

::: tip Writing YAML
Indent with spaces and start each list item with `-`. Quote dates and strings containing `: ` or `#`, for example `time: "2026-06-18"`. Use a number for the port and unquoted `true` or `false` for booleans.
:::

## Site and page metadata {#页面配置}

Set these fields under `app` or directly in page front matter.

| Field | Type | Default or effect |
| --- | --- | --- |
| `name` | string | Defaults to `DocuPress`. Used in the header, `application-name` metadata and browser title. |
| `lang` | string | Defaults to `zh-CN`. Sets the HTML and structured data language, for example `en-US`. See [language versions](#locales). |
| `dir` | string | Overrides the inferred text direction with `ltr` or `rtl`. |
| `favicon` | string | Defaults to `/favicon.ico`. Used by the browser tab, header and home page. |
| `description` | string | Supplies the page description and the text under the home page title. |
| `slogan` | string | Home page tagline between the description and buttons. |
| `keywords` | string | Keywords for metadata, in one string. |
| `author` | string | Author metadata, also available to custom themes. |
| `time` | string | Supplies `revised` and the article update date, defaulting to the local date when reading settings. Only an explicit valid page date sets `lastmod` and `dateModified`. |
| `noindex` | boolean | Defaults to `false`. When enabled, excludes a page from generated indexes and skips its Markdown copy. The HTML and copy button remain available. |

`title` belongs to the page. It appears in the home page introduction or as an article's top heading. When you supply it, start article sections at level two. The browser title is the site name on the home page and “Article title · Site name” elsewhere, such as “Quick start · DocuPress”. Matching names appear just once.

## Build, paths and local servers

Set these options under `app`. Page front matter cannot change the build mode or server address.

| Option | Type | Default | Use |
| --- | --- | --- | --- |
| `mode` | string | `static` | `static` or `portable` for API calls without a mode |
| `siteUrl` | string | Unset | HTTP or HTTPS origin such as `https://docs.example.org`. Used for static canonical URLs and `sitemap.xml`. |
| `base` | string | `/` | Deployment prefix such as `/manual/`. Omit the origin, query and fragment. |
| `cleanUrls` | boolean | `false` | Drops `.html` from static page links. Files keep their extension. |
| `geo` | boolean | `true` | Generates `llms.txt`, page `.md` files and discovery links in static mode. Copying still works when disabled. |
| `public` | string | `/public` | Assets relative to the docs root. Contents go to the output root. |
| `autoSidebar` | boolean | Off | Enabled by the scaffold. Derives navigation from files and directories. `sidebar` takes precedence and `sidebar: []` hides it. |
| `host` | string | `0.0.0.0` | Development and preview server address. Use `127.0.0.1` for local access only. |
| `port` | number | `3000` | Development and preview port. The example uses `5210`. |
| `docs` | string | `/docs` | Legacy data field. Change the source directory through the CLI or API argument. |

With `autoSidebar`, top-level articles share a group and nested files are grouped by relative directory. If the home page omits `actions`, it offers a button for the first article. Use `actions: []` to hide it.

The scaffold's `npm run build` and `npm run build:portable` scripts run these commands respectively.

```sh
docupress build docs
docupress build docs --mode portable
```

Both write to `docs/.docupress/dist/`. The first explicitly selects static mode and the second portable mode. The [JavaScript API](/en/guide/api) reads `app.mode` when you call `build("docs")` without a mode.

A link to [Build and view](/en/started#build) written as `/started#build` from `docs/guide/theme.md` resolves as follows.

| Build | Output link |
| --- | --- |
| Static defaults | `/started.html#build` |
| Static with `base: /manual/` | `/manual/started.html#build` |
| Also using `cleanUrls: true` | `/manual/started#build` |
| Portable | `../started.html#build` |

Portable builds ignore `base` and `cleanUrls`. Only enable extensionless URLs if the static host can map requests to HTML files. Use source routes and let DocuPress handle prefixes and suffixes. See [deployment](/en/guide/deploy).

`host` and `port` affect local servers. `siteUrl`, `base` and `cleanUrls` determine public addresses. See [SEO and GEO](/en/guide/seo) for sitemaps, `robots.txt` and Markdown copies.

Reference `docs/public/brand/logo.svg` with `favicon: /brand/logo.svg`, or replace the built-in icon with `docs/public/favicon.ico`. The public directory must live inside the docs directory and cannot be the root itself or `.docupress`. See [files and assets](/en/guide/structure).

## Header actions

`operates` lists header actions in display order. The defaults include home, language, theme and GitHub. Use `[]` to clear these actions. Sites with multiple available languages also get an automatic language switcher.

| Field | Use |
| --- | --- |
| `name` | Link text or a special control. `theme` switches colors, `github` and `lang` use icons. |
| `link` | Site path or external URL. Set the repository URL for `github` and omit it for `theme`. |
| `blank` | Use `true` to open a new tab. |
| `list` | Submenu items with `name`, `link` or `path`, and an optional `blank`. Language items can also carry a `value`. |

A fixed list can point at two language roots. Supply the translated pages yourself. When a label has a submenu, selecting it opens the menu. On phones, expand the group under **More**. Use a manual list for fixed destinations, or [configure locales](#locales) to keep readers on the same article.

```yaml
app:
  operates:
    - name: lang
      link: /started
      list:
        - name: 中文
          value: zh-CN
          path: /
        - name: English
          value: en-US
          path: /en/
    - name: theme
```

## Language versions {#locales}

Use `app.locales` to connect translations of the same article. DocuPress matches files by their paths relative to each language root. To try it, write one version of each file in each directory.

| Page | Simplified Chinese | English |
| --- | --- | --- |
| Home | `docs/index.md` | `docs/en/index.md` |
| Quick start | `docs/started.md` | `docs/en/started.md` |
| Settings | `docs/yaml.md` | `docs/en/yaml.md` |

Add the following fields to your existing `app` block. The **Guides** submenu groups two article links. The language icon switches between editions, and the last button switches the color mode.

~~~yaml
app:
  lang: zh-CN
  locales:
    - lang: zh-CN
      label: 简体中文
      path: /
    - lang: en
      label: English
      path: /en/
  operates:
    - name: Guides
      list:
        - name: Quick start
          link: /started
        - name: Reference
          link: /yaml
    - name: lang
    - name: theme
~~~

Open **Quick start**, choose **English** in the header and verify that the English article opens. Select the logo to return to the English home page. Both static and portable builds resolve the links for their deployment mode.

### Language settings

Each entry requires a unique language tag in `lang`, a menu label in `label` and a unique site path in `path`. Start paths with `/`. Keep any deployment prefix such as `/manual/` in `app.base`. The two settings combine so the English home page would appear at `/manual/en/`.

You can override `description`, `slogan`, `operates`, `sidebar`, `menu` and `outline` inside a language entry. For example, to translate the English header, replace the English entry above with the following list item under `app.locales`.

~~~yaml
- lang: en
  label: English
  path: /en/
  menu:
    label: Chapters
  outline:
    label: In this article
  operates:
    - name: Read
      list:
        - name: Quick start
          link: /started
        - name: YAML settings
          link: /yaml
    - name: lang
    - name: theme
~~~

The theme supplies Chinese interface labels for Chinese pages and English labels for other languages. Supply your own translations for articles, navigation names and home page content. The theme infers right-to-left direction for Arabic, Persian, Hebrew and several other languages. Set `dir: rtl` or `dir: ltr` to override it.

### How links resolve

- **Language menu.** `name: lang` sets its position. With locales enabled, the menu comes from the available editions and takes precedence over a fixed `list`. If a translation is missing, the reader goes to that language's home page or its first available article. A language with no files stays out of the menu.
- **Navigation.** DocuPress resolves `/started` to `/en/started` in the English header, sidebar, home page actions, cards and footer when the English article exists. Otherwise, the original destination remains. With `autoSidebar` enabled, each edition gets its own list of articles.
- **Article links.** Write a relative link like `[Settings](./yaml.md)` in `docs/en/started.md` or use `[Settings](/en/yaml)`. Paths in the article body remain explicit. Share images across languages with root paths such as `/brand/logo.svg`.
- **Search engines.** The default theme adds `hreflang` links between translated pages in an indexable static build. A fallback home page is excluded from these translation links. See [SEO and GEO](/en/guide/seo#metadata).

## Sidebar and page outline

The sidebar links articles. The outline tracks headings on the current page as you scroll. You can also open it on mobile.

| Field | Use |
| --- | --- |
| `menu.label` | Sidebar button label on narrow screens |
| `outline.label` | Outline heading and compact navigation button. An empty string hides the panel. |
| `sidebar[].name` | Group title |
| `sidebar[].items` | Ordered articles in the group |
| `sidebar[].items[].name` | Link text for the sidebar and pagination |
| `sidebar[].items[].link` | Article route. Prefer paths starting with `/` without queries or fragments. |

DocuPress combines the groups in order and matches the current resolved URL. The first article only has a next link, the last only a previous link. Pages outside the list have neither. Set `sidebar: []` in front matter to clear inherited items.

Save this example in `docs/yaml.md` to highlight the current article and make **Markdown extensions** the next one.

```markdown
---
title: YAML settings
sidebar:
  - name: Introduction
    items:
      - name: What is DocuPress?
        link: /what
      - name: Quick start
        link: /started
      - name: YAML settings
        link: /yaml
  - name: Writing
    items:
      - name: Markdown extensions
        link: /markdown
  - name: API reference
    items:
      - name: Markdown engine
        link: /markdown-it-docu-press
---

## Site settings

Put shared settings in the site file.
```

## Home page and footer {#示例}

Use `index.md` at a site or language root for the home layout. Configure actions, feature cards and the footer together, then add Markdown below the front matter. Other nested index files use the article layout.

```markdown
---
title: DocuPress
description: Write project docs for online and offline use.
slogan: Start with one Markdown file
actions:
  - name: Quick start
    link: /started
  - name: View source
    link: https://github.com/mojiexuan/docupress
    blank: true
features:
  - icon: "📖"
    name: Write docs
    details: Organize chapters in a sidebar and generate an outline from headings.
    link: /yaml
  - icon: "📦"
    name: Read on the go
    details: Copy the entire portable build to your device.
    link: /guide/deploy#portable
    blank: true
footer:
  - name: DocuPress
    link: /
  - name: Overview
    link: /what
    icon: /favicon.ico
---

## Read more

Explore [Markdown extensions](/markdown) and [custom themes](/guide/theme).
```

| Array | Item fields |
| --- | --- |
| `actions` | `name` labels the button, `link` sets the destination and `blank` opens a new tab. The first button uses the primary color. |
| `features` | `name` is the heading, `details` the description and `icon` a symbol or emoji. Add `link` for a clickable card and `blank: true` for a new tab. |
| `footer` | `name` supplies the text. `link` is optional. `icon` is the image path and takes precedence over its legacy alias `image`. |

The cards on this site use `features`. Omit `link` to show a plain card. Any Markdown below the cards uses the article styles. On articles, the footer follows pagination. Footer links open a new tab by default.

## Migrate old settings

- Move former instance settings under `app` in `docs/.docupress/.config.yaml`. Keep page settings in front matter.
- Rename `tagline` to `slogan` and sidebar `text` to `name`. Preserve `items` and `link`.
- Keep source routes like `/what` and `/started` without adding the deployment prefix or `.html` manually.
