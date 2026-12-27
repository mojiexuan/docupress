---
title: Quick start
description: Build a two-page DocuPress site from Markdown and publish it on a static host or open it offline.
---

Create a DocuPress 2.2.1 project with `npm create docu@latest`, put Markdown files in `docs/` and run `npm run build` to generate the site.

## Installation

### Prerequisites

Install [Node.js](https://nodejs.org/en/download) 22.12 or later. You also need a terminal and a text editor.

### Create a project {#安装向导}

Choose a new or empty directory. Omit `my-docs` to enter a directory name interactively.

~~~bash
npm create docu@latest my-docs
cd my-docs
~~~

The [create-docu](https://www.npmjs.com/package/create-docu) package installs the builder, default theme and full renderer. The project includes a home page and two sample articles you can replace.

### Add a page and build

Create `docs/changelog.md`. DocuPress registers the route automatically.

~~~md
# Changelog

Today we published our first **DocuPress** manual.
~~~

Without YAML settings, DocuPress uses the first level-one heading as the title and the opening paragraph as the summary. If the heading is missing, the filename becomes the title.

From the project root, run

~~~bash
npm run build
~~~

You’ll find `index.html` and `changelog.html` in `docs/.docupress/dist/`. Upload everything in this directory to a static host. Open the first article from the home page and find **changelog** in the sidebar. To open HTML files directly on your computer, use a [portable build](#build).

Before publishing, set `app.siteUrl` in `docs/.docupress/.config.yaml` to your public origin, such as `https://docs.example.org`. Rebuild to generate canonical links and a sitemap. The default `llms.txt` and Markdown copies work without a domain. See [SEO and GEO](/en/guide/seo).

Run `npm run dev` to preview changes while writing. Keep optional dependencies when moving the project to another computer. If npm has `omit=optional` set, run `npm install --include=dev --include=optional` to install the full renderer.

Moving from Nunjucks? Read the [migration guide](/en/guide/migration) to preserve pages, navigation and existing links.

## Project structure

The root `package.json` defines the build scripts. Site settings live in `docs/.docupress/.config.yaml`. New sites use the same default theme as these docs. Only create `docs/.docupress/theme.css` if you want to [customize the styles](/en/guide/theme).

For a two-page example, keep the configuration and replace the sample articles with these files.

~~~text
docs/
├── index.md
└── guide/
    └── intro.md
~~~

### Write the home page

Save this as `docs/index.md`. The two lines of three hyphens delimit YAML front matter. The title, description and action appear on the home page.

~~~md
---
title: DocuPress
description: Build a documentation site in Markdown
slogan: Start with one page.
actions:
  - name: Read the guide
    link: /guide/intro
features:
  - name: Read offline
    details: Copy the entire portable build and double-click the home page.
---
~~~

### Write the first article

Save this as `docs/guide/intro.md`. Since `title` supplies the level-one heading, start the body at level two.

~~~md
---
title: Welcome to DocuPress
description: Read the first article on this site.
---

## Our first page

DocuPress turns **Markdown** into HTML.

::: tip Try it
Follow the link below to return to the home page.
:::

[Back home](/)
~~~

Here is the rendered callout.

::: tip Try it
Follow the link below to return to the home page.
:::

[Back home](/en/)

## Build and view {#build}

Choose a build mode in the project root. For a quick local preview, run

~~~bash
npm run build:portable
~~~

Open `docs/.docupress/dist/index.html` and select **Read the guide**. The browser should navigate to `guide/intro.html`. Click the Markdown copy button beside the title, then paste into your editor. You should see `# Welcome to DocuPress` and the Markdown body without the YAML block. This also works on hosted pages.

Follow **Back home** to check that navigation works even when the address starts with `file:///`.

For a web server, use the default build.

~~~bash
npm run build
~~~

Publish the contents of `docs/.docupress/dist/`. If your site lives under a subdirectory, set `base` first using the [deployment guide](/en/guide/deploy).

::: warning Shared output directory
Each successful build replaces the previous output. To keep both editions, copy the first build outside the docs directory before running the second. Edit the Markdown source, since the next build will overwrite any HTML changes.
:::

## Customize the sidebar

New projects enable `app.autoSidebar`. Directories become groups and filenames become labels. To control labels, groups and order, replace `docs/.docupress/.config.yaml` with the following settings and rebuild. The **Guide** group will appear on the left. The order also determines the previous and next links.

~~~yaml
app:
  name: DocuPress
  lang: en
  sidebar:
    - name: Guide
      items:
        - name: Welcome to DocuPress
          link: /guide/intro
~~~

Next, [organize files and assets](/en/guide/structure) or add an icon, header links and a footer with [YAML settings](/en/yaml).

## Use an existing Markdown directory

If you already have `docs/` and `docs/index.md`, [install create-docu locally](/en/guide/api#install) and put these commands in `scripts.build` and `scripts.build:portable` in `package.json`. If you installed the CLI globally with `npm install -g create-docu@2 --include=optional`, run either command directly.

~~~bash
docupress build docs
docupress build docs --mode portable
~~~
