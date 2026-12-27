import { readFile } from "node:fs/promises";
import { parseYaml } from "markdown-it-docu-press/frontmatter";
import { renderMarkdown } from "./markdown.js";
import { renderTheme, type Theme, type ThemeContext } from "../theme/index.js";
import type { Config, PageData } from "../types/site.js";
import type { ResolveUrl } from "./urls.js";

const identity: ResolveUrl = url => url;

/** 保持页面元数据中的源路由不变，渲染链接时再转换成目标格式。 */
export async function parse(
  input: string,
  link: string,
  config: Config,
  resolveUrl: ResolveUrl = identity,
): Promise<PageData> {
  const { data, content } = parseYaml(await readFile(input, "utf8"));
  const page: PageData = { ...config.app, ...data, url: link };
  if (link === "/" && config.app.autoSidebar && page.actions === undefined) {
    const first = page.sidebar?.find(group => group.items?.length)?.items?.[0];
    if (first?.link) page.actions = [{ name: "开始阅读", link: first.link }];
  }
  if (link === "/" && !content.trim()) return page;

  const article = await renderMarkdown(content, resolveUrl);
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
