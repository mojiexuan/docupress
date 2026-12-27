import { SAXParser } from "parse5-sax-parser";
import type { ThemeContext } from "./index.js";

/** 正文锚点优先，只有重名的主题控件才需要改 ID。 */
export function controlIds({ page }: ThemeContext) {
  const taken = new Set<string>();
  for (const html of [page.content, page.outlineHtml]) {
    if (!html || !/dp-(?:sidebar|outline|more|nav-)|theme-switch|&#/.test(html)) continue;
    const parser = new SAXParser();
    parser.on("startTag", ({ attrs }) => {
      const id = attrs.find(attr => attr.name === "id");
      if (id) taken.add(id.value);
    });
    parser.end(html);
  }
  return (name: string) => {
    let id = name;
    for (let i = 1; taken.has(id); i++) id = name + "-" + i;
    taken.add(id);
    return id;
  };
}

/** 自定义面板也可沿用默认 ID。只修改实际面板的属性，保留其中的链接和示例代码。 */
export function menuPanel(html: string, name: string, controlId: (name: string) => string) {
  if (!html) return { html, id: "" };
  const parser = new SAXParser({ sourceCodeLocationInfo: true });
  let target = "";
  parser.on("startTag", ({ attrs, sourceCodeLocation }) => {
    if (!attrs.some(attr => attr.name === "id" && attr.value === name)) return;
    const location = sourceCodeLocation as {
      attrs?: Record<string, { startOffset: number; endOffset: number }>;
    } | null;
    const span = location?.attrs?.id;
    if (!span) return;
    target = controlId(name);
    if (name !== target) html = html.slice(0, span.startOffset) + `id="${target}"` + html.slice(span.endOffset);
    parser.stop();
  });
  parser.end(html);
  return { html, id: target };
}

/** 将配置值或其他普通文本写入 HTML 文本节点、双引号属性。 */
export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

// 相对地址允许保留查询参数和片段。浏览器判断协议时会忽略制表符和换行符。
function safeUrl(value?: string): string {
  if (typeof value !== "string") return "";
  const url = value.replace(/[\t\n\r]/g, "").trim();
  const scheme = /^([^:/?#]+):/.exec(url)?.[1];
  return scheme && !/^(https?|mailto|tel)$/i.test(scheme) ? "" : url;
}

export function resolve(context: Pick<ThemeContext, "resolveUrl">, path?: string): string {
  const url = safeUrl(path);
  return url ? safeUrl(context.resolveUrl(url)) : "";
}

/** 已完成路径解析的资源无需再拼接站点前缀。 */
export function urlAttribute(name: "href" | "src", value: string): string {
  const url = safeUrl(value);
  return url ? ` ${name}="${escapeHtml(url)}"` : "";
}

export function href(context: ThemeContext, path?: string, blank = false): string {
  const attr = urlAttribute("href", resolve(context, path));
  return attr && blank ? attr + ' target="_blank" rel="noopener noreferrer"' : attr;
}

export function image(context: ThemeContext, path?: string): string {
  return urlAttribute("src", resolve(context, path));
}
