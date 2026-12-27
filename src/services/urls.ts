import { posix } from "node:path";
import { SAXParser, type StartTag } from "parse5-sax-parser";
import { escapeHtml } from "../theme/html.js";
import type { BuildMode } from "../types/site.js";
import type { PageFile } from "../utils/file.utils.js";

export type ResolveUrl = (url: string) => string;

export function normalizeBase(base = "/") {
  if (/[?#\\]/.test(base) || base.includes("://") || base.split("/").includes("..")) {
    throw new Error("base must be a site path, for example /manual/");
  }
  return posix.join("/", base, "/");
}

function decodePath(path: string) {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

export function encodePath(path: string) {
  return path.split("/").map(encodeURIComponent).join("/");
}

/** 索引只在页面集合变化时重建。输入 URL 始终以源文档的位置为准。 */
export function createRoutes(pages: PageFile[], mode: BuildMode, base: string, cleanUrls: boolean) {
  const byPath = new Map<string, PageFile>();
  for (const page of pages) {
    const path = "/" + page.file;
    const route = path.slice(0, -5);
    byPath.set(path, page);
    byPath.set(route + ".md", page);
    if (route.endsWith("/index")) {
      byPath.set(route.slice(0, -5), page);
      if (!byPath.has(route.slice(0, -6))) byPath.set(route.slice(0, -6), page);
    }
    byPath.set(route, page);
  }

  return (from: PageFile): ResolveUrl => {
    const dir = posix.dirname("/" + from.file);
    return url => {
      if (!url || /^(?:[?#]|\/\/|[a-z][\w+.-]*:)/i.test(url)) return url;
      // 当前路由直接来自文件名，例如 C#.md，保留其字面值用于侧栏选中和分页。
      if (url === from.link && /[?#%]/.test(url)) url = encodePath(url);
      const boundary = url.search(/[?#]/);
      const path = boundary < 0 ? url : url.slice(0, boundary);
      const suffix = url.slice(path.length);
      const name = posix.resolve(dir, decodePath(path));
      const page = byPath.get(path.endsWith("/") && name !== "/" ? name + "/" : name);
      if (mode === "portable") {
        const file = page ? "/" + page.file : name;
        const relative = posix.relative(dir, file);
        return (relative.startsWith("../") ? "" : "./") + encodePath(relative) + suffix;
      }
      let target = name;
      if (page) {
        target = page.link.endsWith("/") || cleanUrls ? page.link : "/" + page.file;
      } else if (path.endsWith("/") && name !== "/") {
        target += "/";
      }
      return base + encodePath(target.slice(1)) + suffix;
    };
  };
}

function imageAttrs({ tagName, attrs }: StartTag): string[] {
  switch (tagName) {
    case "img": return ["src", "srcset", "data-src", "data-srcset"];
    case "source": return ["srcset", "data-srcset"];
    case "video": return ["poster"];
    case "image": return ["href", "xlink:href"];
    case "link": {
      const rel = attrs.find(a => a.name === "rel")?.value ?? "";
      if (/\bicon\b/i.test(rel) ||
        (/\bpreload\b/i.test(rel) && attrs.some(a => a.name === "as" && a.value.toLowerCase() === "image"))) {
        return ["href", "imagesrcset"];
      }
    }
  }
  return [];
}

interface Candidate {
  start: number;
  end: number;
  url: string;
}

// URL 内部允许逗号（尤其是 data:）。只替换地址，原样保留空白、描述符和分隔符。
function srcsetUrls(value: string): Candidate[] {
  const urls: Candidate[] = [];
  const token = /[^, \t\n\f\r][^ \t\n\f\r]*/g;
  for (let match; (match = token.exec(value));) {
    const start = match.index;
    let end = token.lastIndex;
    while (value[end - 1] === ",") end--;
    urls.push({ start, end, url: value.slice(start, end) });
    const comma = value.indexOf(",", end);
    if (comma < 0) break;
    token.lastIndex = comma + 1;
  }
  return urls;
}

/** SAX 解码 HTML 属性中的实体，改写后只对发生变化的属性转义一次。 */
export function parseHtmlUrls(html: string, imagesOnly = false) {
  const parser = new SAXParser({ sourceCodeLocationInfo: true });
  const attributes: { start: number; end: number; name: string; value: string; urls: Candidate[] }[] = [];
  parser.on("startTag", tag => {
    const names = imageAttrs(tag);
    const location = tag.sourceCodeLocation as {
      attrs?: Record<string, { startOffset: number; endOffset: number }>;
    } | null;
    for (const attr of tag.attrs) {
      const name = attr.prefix ? attr.prefix + ":" + attr.name : attr.name;
      if (!names.includes(name) && (imagesOnly || !/^(?:src|href|xlink:href|poster|action)$/.test(name))) continue;
      const span = location?.attrs?.[name];
      const srcset = name.endsWith("srcset");
      const value = srcset ? attr.value : attr.value.trim();
      if (!span || !value) continue;
      const urls = srcset ? srcsetUrls(value) : [{ start: 0, end: value.length, url: value }];
      attributes.push({ start: span.startOffset, end: span.endOffset, name, value, urls });
    }
  });
  parser.end(html);

  return {
    urls: attributes.flatMap(attr => attr.urls),
    render() {
      const result: string[] = [];
      let offset = 0;
      for (const { start, end, name, value, urls } of attributes) {
        let updated = "";
        let cursor = 0;
        for (const candidate of urls) {
          updated += value.slice(cursor, candidate.start) + candidate.url;
          cursor = candidate.end;
        }
        updated += value.slice(cursor);
        if (updated === value) continue;
        result.push(html.slice(offset, start), name + '="' + escapeHtml(updated) + '"');
        offset = end;
      }
      return result.join("") + html.slice(offset);
    },
  };
}

export function rewriteHtmlUrls(html: string, resolveUrl: ResolveUrl): string {
  if (!html.includes("=")) return html;
  const parsed = parseHtmlUrls(html);
  for (const candidate of parsed.urls) candidate.url = resolveUrl(candidate.url);
  return parsed.render();
}
