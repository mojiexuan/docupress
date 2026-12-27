import type { BuildMode, PageData } from "../types/site.js";
import { escapeHtml, href, urlAttribute } from "./html.js";
import { metadata, pageLanguage } from "./metadata.js";
import { header, pagination, sidebar } from "./navigation.js";
import { article, footer, home, outline } from "./pages.js";
import { direction, isHome } from "./i18n.js";

export { escapeHtml };

export interface ThemeContext {
  /** 只有 content 和 outlineHtml 是已渲染的 HTML。 */
  readonly page: PageData;
  readonly mode: BuildMode;
  /** 解析站点内链接及图片等公共资源地址。 */
  readonly resolveUrl: (url: string) => string;
  /** 按加载顺序排列的最终资源地址，无需再次解析。 */
  readonly styles: readonly string[];
  readonly scripts: readonly string[];
}

/** 组件返回可信 HTML。可调用 theme 的其他组件，或复用 defaultTheme 的同名实现。 */
export type ThemeComponent = (context: ThemeContext, theme: Theme) => string;

export interface Theme {
  readonly layout: ThemeComponent;
  readonly head: ThemeComponent;
  readonly header: ThemeComponent;
  readonly home: ThemeComponent;
  readonly article: ThemeComponent;
  readonly sidebar: ThemeComponent;
  readonly outline: ThemeComponent;
  readonly pagination: ThemeComponent;
  readonly footer: ThemeComponent;
}

function head(context: ThemeContext): string {
  const { page, styles } = context;
  const links = styles.map(url => {
    const attr = urlAttribute("href", url);
    return attr ? `<link rel="stylesheet"${attr}>` : "";
  });
  const icon = href(context, page.favicon);
  return `<meta charset="UTF-8">
    <meta http-equiv="X-UA-Compatible" content="IE=Edge,chrome=1">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="dark light">
    <meta name="description" content="${escapeHtml(page.description)}">
    <meta name="keywords" content="${escapeHtml(page.keywords)}">
    <meta name="author" content="${escapeHtml(page.author)}">
    <meta name="revised" content="${escapeHtml(page.time)}">
    <meta name="application-name" content="${escapeHtml(page.name)}">
    ${metadata(context)}
    ${icon ? `<link rel="shortcut icon"${icon}>` : ""}
    ${links.join("\n    ")}`;
}

function layout(context: ThemeContext, theme: Theme): string {
  const content = isHome(context.page) ? theme.home : theme.article;
  const scripts = context.scripts.map(url => {
    const attr = urlAttribute("src", url);
    return attr ? `<script defer${attr}></script>` : "";
  });
  return `<!DOCTYPE html>
<html lang="${escapeHtml(pageLanguage(context.page))}" dir="${direction(context.page)}" data-theme="Light">
  <head>
    ${theme.head(context, theme)}
  </head>
  <body>
    ${theme.header(context, theme)}
    <main class="mjx-main">${content(context, theme)}</main>
    ${theme.footer(context, theme)}
    ${scripts.join("\n    ")}
  </body>
</html>`;
}

export const defaultTheme: Theme = Object.freeze({
  layout, head, header, home, article, sidebar, outline, pagination, footer,
});

/** 创建独立的主题，不改变其他站点或并发构建所用的默认组件。 */
export function defineTheme(overrides: Partial<Theme> = {}): Theme {
  return Object.freeze({ ...defaultTheme, ...overrides });
}

export function renderTheme(context: ThemeContext, overrides?: Partial<Theme>): string {
  const theme = overrides ? defineTheme(overrides) : defaultTheme;
  return theme.layout(context, theme);
}
