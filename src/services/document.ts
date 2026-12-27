import { posix } from "node:path";
import type { Token } from "markdown-it-docu-press";
import type { PageData } from "../types/site.js";
import { rewriteHtmlUrls, type ResolveUrl } from "./urls.js";
import { isHome } from "../theme/i18n.js";

export interface ParsedPage extends PageData {
  /** 面向阅读工具的版本使用发布地址。复制按钮始终使用原文中的链接。 */
  readerMarkdown?: string;
}

function line(value: unknown) {
  return String(value ?? "").replace(/\s+/gu, " ").trim();
}

function textOf(token?: Token) {
  let text = "";
  for (const child of token?.children ?? []) {
    if (child.type === "softbreak" || child.type === "hardbreak") text += " ";
    else if (["text", "code_inline", "emoji", "math_inline"].includes(child.type)) text += child.content;
    else if (child.type === "image") text += textOf(child) || child.content;
    if (text.length > 512) break;
  }
  return line(text);
}

function modified(value: unknown) {
  if (typeof value !== "string") return;
  const date = /^(\d{4}-\d{2}-\d{2})(?:T\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d))?$/.exec(value);
  if (!date || !Number.isFinite(Date.parse(value))) return;
  if (new Date(date[1]).toISOString().slice(0, 10) === date[1]) return value;
}

function updateLines(lines: string[], start: number, end: number, text: string) {
  const updated = text.split("\n");
  for (let i = start; i < end; i++) lines[i] = updated[i - start] ?? "";
}

/** 只转换解析器识别过的行内链接和图片，代码片段与外链保持原样。 */
function rewriteInline(text: string, inline: Token, resolveUrl: ResolveUrl) {
  const urls = new Map<string, string>();
  for (const child of inline.children ?? []) {
    if (child.type !== "link_open" && child.type !== "image") continue;
    const href = child.attrGet(child.type === "image" ? "src" : "href");
    if (typeof href !== "string" || !href || /^(?:[?#]|\/\/|[a-z][a-z\d+.-]*:)/i.test(href)) continue;
    const target = resolveUrl(href).replaceAll("(", "%28").replaceAll(")", "%29");
    urls.set(href, target);
    try { urls.set(decodeURI(href), target); } catch { /* 保留含字面百分号的文件名 */ }
  }
  if (!urls.size) return text;
  return text.replace(/(`+)[\s\S]*?\1|(\]\(\s*<?)([^()\s<>]+)(?=>?[\s)])/g,
    (raw, code, open, href) => !code && urls.has(href) ? open + urls.get(href) : raw);
}

/** 从引擎本次解析的 token 读取标题、导语和页面脚本的位置，跳过代码示例。 */
export function describePage(
  page: ParsedPage, data: Record<string, unknown>, source: string, tokens: Token[], resolveUrl?: ResolveUrl,
) {
  const home = isHome(page);
  let heading = "";
  let summary = "";
  let lines: string[] | undefined;
  const changes: { start: number; end: number; text: string }[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.type === "heading_open" && token.tag === "h1" && token.level === 0 && !heading) {
      heading = textOf(tokens[i + 1]);
    }
    if (!home && !data.description && !summary && token.type === "paragraph_open" && token.level === 0) {
      summary = textOf(tokens[i + 1]);
    }
    if (!token.map) continue;
    const html = token.type === "html_block";
    const inline = token.type === "inline" && token.content.includes("](");
    if (!html && !(inline && resolveUrl)) continue;
    lines ??= source.split(/\r\n?|\n/);
    const [start, end] = token.map;
    const original = lines.slice(start, end).join("\n");
    let clean = original;
    if (html) {
      clean = original.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "");
      if (clean !== original) updateLines(lines, start, end, clean);
    }
    if (!resolveUrl) continue;
    const published = html ? rewriteHtmlUrls(clean, resolveUrl) : rewriteInline(clean, token, resolveUrl);
    if (published !== clean) changes.push({ start, end, text: published });
  }
  const fallback = home ? page.name : posix.basename(page.url);
  page.documentTitle = line(page.title) || heading || line(fallback);
  if (summary) {
    const chars = Array.from(summary);
    page.description = chars.length <= 160 ? summary : chars.slice(0, 159).join("") + "…";
  }
  page.modified = modified(data.time);
  // 这些地址只能由构建器根据实际的输出模式和目录生成。
  delete page.canonicalUrl;
  delete page.markdownUrl;
  delete page.llmsUrl;
  const title = heading || !page.documentTitle ? "" : "# " + page.documentTitle;
  const intro = home ? [line(page.description), line(page.slogan)].filter(Boolean).join("\n\n") : "";
  const format = (body: string) => [title, intro, body.replace(/^(?:[ \t]*\r?\n)+/, "").trimEnd()]
    .filter(Boolean).join("\n\n");
  page.markdown = format(lines ? lines.join("\n") : source);
  delete page.readerMarkdown;
  if (lines && changes.length) {
    for (const { start, end, text } of changes) updateLines(lines, start, end, text);
    page.readerMarkdown = format(lines.join("\n"));
  }
}
