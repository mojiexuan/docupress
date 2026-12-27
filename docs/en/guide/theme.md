---
title: Customize the theme
description: Override colors, replace TypeScript components and reuse DocuPress layouts, navigation and URL handling.
---

This site and new projects share the default theme. DocuPress uses the engine's `markdown-it-docu-press/full.css` for Markdown on home and article pages. It includes the base `theme.css` and KaTeX support. The site loads KaTeX styles and fonts only on pages with equations. No manual import is needed.

DocuPress provides the layout, navigation, copy button, home page introduction, actions and cards. The site and content switch color modes together. The logo keeps its original colors.

Create `docs/.docupress/theme.css` to change colors or spacing. Pass components to `build` or `dev` to change the page structure. You can combine both approaches.

## Override styles site-wide

The default orange comes from the DocuPress logo. To switch to green and widen the reading column, add these rules to `docs/.docupress/theme.css`. The `--jxt-*` variables control site layout and navigation. The `--dp-*` variables control the Markdown body.

```css
html[data-theme="Light"] {
  --jxt-main-color: #087155;
  --jxt-main-hover-color: #02553e;
}

html[data-theme="Dark"] {
  --jxt-main-color: #79deb7;
  --jxt-main-hover-color: #9dedc5;
}

:root {
  --jxt-brand: #129d76;
  --jxt-brand-end: #7eba2a;
  --jxt-article-width: 48rem;
}

.dp-markdown {
  --dp-accent: var(--jxt-main-color);
  --dp-line-height: 1.85;
  --dp-radius: 0.75rem;
}

.article-content h2 {
  margin-top: 2.5rem;
}

.index-actions-container-action-link {
  border-radius: 0.5rem;
}
```

Run `npm run build` from the project root. Check links and buttons in both modes on the home page and an article. If the switch is missing, add `- name: theme` to `app.operates` in [site settings](/en/yaml).

### Variables and selectors {#selectors}

Mode names are case-sensitive. The site uses `html[data-theme="Light"]` and `html[data-theme="Dark"]`. The content uses `.dp-markdown[data-theme="light"]` and `.dp-markdown[data-theme="dark"]`. Set variables on `.dp-markdown` to affect both home and article content. See [engine styles](/en/engine/styles).

| Target | Variables or selectors |
| --- | --- |
| Home title gradient | `--jxt-brand`, `--jxt-brand-end` |
| Maximum header, home and article widths | `--jxt-layout-width`, `--jxt-home-width`, `--jxt-article-width` |
| Main and hover colors | `--jxt-main-color`, `--jxt-main-hover-color` |
| Page and card backgrounds | `--jxt-bg-color-card`, `--jxt-feature-card-bg` |
| Navigation and tagline text | `--jxt-text-color-1`, `--jxt-text-color-2`, `--jxt-tagline-color` |
| Dividers and borders | `--jxt-border-divider-color`, `--jxt-border-card-color` |
| Text, headings and links | `--dp-text`, `--dp-heading`, `--dp-accent` |
| Body background, code background and monospace font | `--dp-bg`, `--dp-surface`, `--dp-mono` |
| Article and home Markdown | `article.article-content.dp-markdown`, `.index-content-container.dp-markdown` |
| Header and tagline | `.mjx-header`, `.index-tagline` |
| Current sidebar item | `.article-container-aside [aria-current="page"]` |
| Article copy button | `.article-copy-md` |
| Page outline and active section | `.article-outline-content`, `.article-outline-link`, `.article-outline-link[aria-current="location"]` |

### Responsive layout

The default header is 64px high. The home introduction and cards align within a maximum width of 72rem. Articles span up to 45rem. Long code and tables scroll horizontally inside their own areas.

On phones, open the sidebar and outline below the header. At 960px the chapter list stays on the left. At 1200px the outline appears on the right. Missing navigation panels release their space.

### Load order and asset paths

DocuPress loads the default styles, then `.docupress/theme.css`, followed by the `css` option of `build` or `dev`. Later declarations win when specificity is equal.

Custom styles ship in `dist/assets/`. Relative URLs start there. For an image at `docs/public/pattern.svg`, use

```css
.index-main {
  background-image: url("../pattern.svg");
  background-repeat: no-repeat;
  background-position: right top;
}
```

The same path works for deeply nested articles and under a base such as `/manual/`. For portable builds, save external CSS images and fonts under the public directory yourself and update their paths.

## Replace components with TypeScript

[Install DocuPress](/en/guide/api#install). With `docs/index.md` and `docs/started.md` in place, this example adds a browser theme color and a link at the end of articles without a footer.

Save it as `build-site.mts` in your project root and run it in your TypeScript environment. You can also save the same code as `build-site.mjs` and run it with Node.js.

```ts
import { build, defaultTheme, defineTheme, escapeHtml } from "create-docu";

const theme = defineTheme({
  head(context, components) {
    return defaultTheme.head(context, components)
      + '<meta name="theme-color" content="#bc421b">';
  },

  footer(context, components) {
    const existing = defaultTheme.footer(context, components);
    if (existing || context.page.url === (context.page.localeRoot ?? "/")) return existing;

    const href = escapeHtml(context.resolveUrl((context.page.localeRoot ?? "/") + "started"));
    return `<footer class="reading-footer">
      <a href="${href}">Quick start</a>
    </footer>`;
  },
});

await build("docs", {
  mode: "portable",
  theme,
  css: `
    .reading-footer { padding: 2rem; text-align: center; }
    .reading-footer a { color: var(--jxt-main-color); }
  `,
});
```

The original `head` generates the browser title. Appending a tag after calling `defaultTheme.head` retains [metadata](/en/guide/seo#metadata), icons and styles. The footer override first checks for an existing footer.

::: tip Choose the entry point
The CLI reads `.docupress/theme.css` automatically. Run your own script to activate custom components and the `css` option, or pass the same theme to `dev("docs", { theme })`. Placing a script in the docs directory does not activate it.
:::

## How components work together

`defineTheme(overrides)` returns a complete read-only theme. Unchanged components come from `defaultTheme`. All components return HTML strings synchronously.

| Component | Default behavior | Example customization |
| --- | --- | --- |
| `layout` | Assemble HTML, choose a home or article layout and load scripts | New page structure |
| `head` | Title, metadata, icons and stylesheets | Extra metadata |
| `header` | Logo, navigation and color switch | Product header |
| `home` | Introduction, actions, features and Markdown | Product landing page |
| `article` | Body, copy button, menus, sidebar, outline, date and pagination | Custom reading view |
| `sidebar` | Grouped links from `page.sidebar` | Chapter tree |
| `outline` | Wrap `page.outlineHtml` | Collapsible outline |
| `pagination` | Previous and next links from `page.pagination` | Custom pager |
| `footer` | Site footer from `page.footer` | Copyright and feedback |

The second argument, `components`, contains every active component. Inside `article`, `components.sidebar(context, components)` calls your sidebar override. Calling `components.article` there would recurse. Use `defaultTheme.article(context, components)` to keep the original article layout.

If replacing `article` or `home`, keep the [content classes](#selectors) and load `context.scripts` for mode switching. Keep site controls outside `.dp-markdown` so they do not inherit article typography.

### Replace one component

This example adds a divider before the existing pagination links.

```ts
import { build, defaultTheme, type ThemeComponent } from "create-docu";

const pagination: ThemeComponent = (context, components) => {
  if (!context.page.pagination) return "";
  return "<hr>" + defaultTheme.pagination(context, components);
};

await build("docs", { theme: { pagination } });
```

You can pass a partial theme directly. Use `defineTheme` to share a complete theme between development and production.

## Read page data and assets

The first component argument is `ThemeContext`. Its URL helpers let one component support both static and portable builds.

| Field | Meaning |
| --- | --- |
| `context.page` | Merged `PageData` including content, outline and pagination |
| `context.page.url` | Source route such as `/` or `/guide/theme` without the deployment prefix |
| `context.page.localeRoot` | [Language root](/en/yaml#locales) such as `/en/`, or undefined for a single edition |
| `context.page.languages` | Language entries with `label`, `lang`, `link`, `current` and `fallback`. Resolve their links with `resolveUrl`. |
| `context.page.documentTitle` | Page title without the site name |
| `context.page.markdown` | Copyable heading and body without YAML |
| `context.mode` | Active mode, `static` or `portable` |
| `context.resolveUrl(path)` | Resolve a page or asset path for this document |
| `context.styles` | Final stylesheet URLs in load order |
| `context.scripts` | Final script URLs |

Resolve new links with `resolveUrl`. From `/guide/theme`, `/started` becomes `/started.html` in a default static build and `../started.html` in portable mode. Use `styles` and `scripts` directly because their URLs are already resolved.

### Replace the entire layout

Reuse `head`, `header`, `home`, `article` and `footer` to change just the page structure. The default `head` outputs stylesheet tags. Include the scripts in your own `layout`.

```ts
import { build, defineTheme, escapeHtml } from "create-docu";

const theme = defineTheme({
  layout(context, components) {
    const body = context.page.url === (context.page.localeRoot ?? "/") ? components.home : components.article;
    const scripts = context.scripts.map(src =>
      `<script defer src="${escapeHtml(src)}"></script>`
    ).join("\n");

    return `<!doctype html>
<html lang="${escapeHtml(context.page.lang || "en")}" data-theme="Light">
  <head>${components.head(context, components)}</head>
  <body>
    ${components.header(context, components)}
    <main class="mjx-main" id="content">${body(context, components)}</main>
    ${components.footer(context, components)}
    ${scripts}
  </body>
</html>`;
  },
});

await build("docs", { theme });
```

## Test your theme

1. **Escape plain text.** Use `escapeHtml` for titles, authors and quoted attributes. Insert trusted `page.content` and `page.outlineHtml` as HTML. Validate URL sources and protocols separately.
2. **Try mobile navigation.** Controls use `data-dp-toggle` and `aria-controls` to toggle `data-open`. Preserve `id="dp-sidebar"` or `id="dp-outline"` when replacing a panel. The color switch uses `.mjx-theme-switch input`.
3. **Test nested paths.** Open the home page, an article in a subdirectory and a return link. Move the whole portable output and double-click the home page to check scripts, styles and images.
4. **Copy a page.** Retain `defaultTheme.article` and load `context.scripts` to keep **Copy MD**. Paste the result into an editor. Escape `page.markdown` with `escapeHtml` before embedding it in a custom component.

For existing content, [render a complete HTML page](/en/guide/api) or [customize the Markdown components](/en/engine/components).
