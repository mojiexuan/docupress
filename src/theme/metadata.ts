import type { PageData } from "../types/site.js";
import { escapeHtml } from "./html.js";
import type { ThemeContext } from "./index.js";
import { isHome } from "./i18n.js";

function text(value: unknown) {
  return String(value ?? "").trim() || undefined;
}

export function pageLanguage(page: PageData): string {
  return text(page.lang) || "zh-CN";
}

/** 构建器已拼好部署前缀。直接调用 renderTheme 时也只接受站点路径或 HTTP(S) 地址。 */
function publicUrl(value?: string, allowPath = false) {
  if (typeof value !== "string" || /[\t\n\r\\]/.test(value)) return;
  if (allowPath && value.startsWith("/") && !value.startsWith("//")) return value;
  if (/^https?:\/\//i.test(value) && URL.canParse(value)) return value;
}

export function metadata({ page, mode, resolveUrl }: ThemeContext): string {
  const home = isHome(page);
  const site = text(page.name);
  const heading = text(page.documentTitle) || text(page.title);
  const title = !home && site && heading && heading !== site ? `${heading} · ${site}` : site || heading || page.url;
  const description = text(page.description);
  const lang = pageLanguage(page);
  const modified = text(page.modified);
  const publish = mode === "static" && !page.noindex;
  const canonical = publish ? publicUrl(page.canonicalUrl) : undefined;
  const markdown = publish && publicUrl(page.markdownUrl, true);
  const llms = publish && publicUrl(page.llmsUrl, true);

  const tags = [`<title>${escapeHtml(title)}</title>`];
  if (page.noindex) tags.push('<meta name="robots" content="noindex">');
  if (canonical) tags.push(`<link rel="canonical" href="${escapeHtml(canonical)}">`);
  if (markdown) tags.push(`<link rel="alternate" type="text/markdown" href="${escapeHtml(markdown)}">`);
  if (llms) tags.push(`<link rel="describedby" type="text/plain" href="${escapeHtml(llms)}">`);
  // 缺译时语言菜单可以回到首页，但首页不能作为该文章的翻译参与搜索收录。
  const translations = page.languages?.filter(item => !item.fallback);
  if (publish && translations && translations.length > 1) {
    for (const item of translations) {
      const link = publicUrl(resolveUrl(item.link), true);
      if (!link) continue;
      const href = canonical ? new URL(link, canonical).href : link;
      tags.push(`<link rel="alternate" hreflang="${escapeHtml(item.lang)}" href="${escapeHtml(href)}">`);
    }
  }

  function meta(key: string, value?: string) {
    if (!value) return;
    const attr = key.startsWith("twitter:") ? "name" : "property";
    tags.push(`<meta ${attr}="${key}" content="${escapeHtml(value)}">`);
  }
  meta("og:type", home ? "website" : "article");
  meta("og:title", title);
  meta("og:site_name", site);
  meta("og:description", description);
  meta("og:url", canonical);
  if (/^[a-z]{2,3}-[A-Z]{2}$/.test(lang)) meta("og:locale", lang.replace("-", "_"));
  if (!home) meta("article:modified_time", modified);
  meta("twitter:card", "summary");
  meta("twitter:title", title);
  meta("twitter:description", description);

  // script 的原始文本不会解码 HTML 实体。用 JSON 转义阻止标题或摘要提前闭合标签。
  const json = JSON.stringify({
    "@context": "https://schema.org",
    ...(home ? { "@type": "WebSite", name: title } : {
      "@type": "TechArticle",
      headline: heading || title,
      isPartOf: site ? { "@type": "WebSite", name: site } : undefined,
    }),
    description,
    inLanguage: lang,
    url: canonical,
    dateModified: modified,
  }).replaceAll("<", "\\u003c");
  tags.push(`<script type="application/ld+json">${json}</script>`);
  return tags.join("\n    ");
}
