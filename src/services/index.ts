import { readFile } from "node:fs/promises";
import { parseYaml } from "markdown-it-docu-press/frontmatter";
import { renderMarkdown } from "./markdown.js";
import { describePage, type ParsedPage } from "./document.js";
import { renderTheme, type Theme, type ThemeContext } from "../theme/index.js";
import type { Config, PageData } from "../types/site.js";
import { isHome, ui } from "../theme/i18n.js";
import type { LocalizePage } from "./locales.js";
import type { ResolveUrl } from "./urls.js";

const identity: ResolveUrl = url => url;

/** 保持页面元数据中的源路由不变，渲染链接时再转换成目标格式。 */
export async function parse(
  input: string,
  link: string,
  config: Config,
  resolveUrl: ResolveUrl = identity,
  publishMarkdown = false,
  localize?: LocalizePage,
): Promise<ParsedPage> {
  const { data, content } = parseYaml(await readFile(input, "utf8"));
  const page: PageData = localize ? localize(link, data) :
    { ...config.app, ...data, url: link, localeRoot: undefined, languages: undefined };
  if (isHome(page) && page.autoSidebar && page.actions === undefined) {
    const first = page.sidebar?.find(group => group.items?.length)?.items?.[0];
    if (first?.link) page.actions = [{ name: ui(page).start, link: first.link }];
  }
  if (config.app.noindex) page.noindex = true;
  if (isHome(page) && !content.trim()) {
    describePage(page, data, content, []);
    return page;
  }

  const publish = publishMarkdown && !page.noindex;
  const article = await renderMarkdown(content, resolveUrl, tokens =>
    describePage(page, data, content, tokens, publish ? resolveUrl : undefined), page.lang);
  page.content = article.content;
  page.outlineHtml = article.outline;
  const items = page.sidebar?.flatMap(group => group.items ?? []) ?? [];
  const current = resolveUrl(link);
  const index = items.findIndex(item => item.link && resolveUrl(item.link) === current);
  if (index >= 0) page.pagination = { prev: items[index - 1], next: items[index + 1] };
  return page;
}

export function render(
  page: PageData,
  context: Omit<ThemeContext, "page"> = { mode: "static", styles: [], scripts: [], resolveUrl: identity },
  theme?: Partial<Theme>,
) {
  return renderTheme({ ...context, page }, theme);
}
