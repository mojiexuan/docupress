import { existsSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { escapeHtml, resolve } from "../theme/html.js";
import { isHome, ui } from "../theme/i18n.js";
import type { YamlApp } from "../types/site.js";
import type { PageFile } from "../utils/file.utils.js";
import type { ParsedPage } from "./document.js";
import { encodePath, type ResolveUrl } from "./urls.js";

interface Entry {
  title: string;
  description: string;
  canonical?: string;
  modified?: string;
  markdown?: string;
}

function siteOrigin(value?: string): string {
  if (!value) return "";
  const url = /^https?:\/\/[^/?#\\\s]+\/?$/i.test(value) ? URL.parse(value) : null;
  if (!url || !/^https?:$/.test(url.protocol) || url.username || url.password ||
    url.pathname !== "/" || url.search || url.hash) {
    throw new Error("app.siteUrl 仅填写网站源地址，例如 https://docs.example.com。子目录请设置 app.base。");
  }
  return url.origin;
}

function label(value?: string) {
  return String(value ?? "").replace(/\s+/gu, " ").trim().replace(/[\\[\]<>]/g, "\\$&");
}

function xml(loc: string, modified?: string) {
  return "  <url><loc>" + escapeHtml(loc) + "</loc>"
    + (modified ? "<lastmod>" + modified + "</lastmod>" : "") + "</url>";
}

function indexText(app: YamlApp, entries: Entry[]) {
  const lines = ["# " + (label(app.name) || "DocuPress")];
  if (app.description) lines.push("", "> " + label(app.description));
  lines.push("", "## " + ui(app).docs, "");
  for (const entry of entries) {
    if (!entry.markdown) continue;
    const url = entry.markdown.replaceAll("(", "%28").replaceAll(")", "%29");
    lines.push("- [" + label(entry.title) + "](" + url + ")"
      + (entry.description ? ": " + label(entry.description) : ""));
  }
  return lines.join("\n") + "\n";
}

/** 仅保留索引所需的摘要，正文随每批页面落盘。热更新复用同一份索引。 */
export function createDiscovery(app: YamlApp, base: string, publicDir: string) {
  const origin = siteOrigin(app.siteUrl);
  const entries = new Map<string, Entry>();
  const owns = (file: string) => !existsSync(join(publicDir, file));
  const prefix = origin ? new URL(base, origin).href : new URL(base, "https://localhost").pathname;
  const markdownFile = (page: PageFile) => page.file.slice(0, -5) + ".md";

  function prepare(page: PageFile, data: ParsedPage, resolveUrl: ResolveUrl) {
    if (data.noindex) return;
    if (origin) data.canonicalUrl = new URL(resolveUrl(page.link), origin).href;
    if (app.geo !== false && owns(markdownFile(page))) {
      data.markdownUrl = prefix + encodePath(markdownFile(page));
      data.llmsUrl = prefix + "llms.txt";
      // 首页的操作按钮和功能卡片来自 frontmatter，Markdown 正文中没有这些入口。
      if (isHome(data)) {
        const links: string[] = [];
        for (const item of [...(data.actions ?? []), ...(data.features ?? [])]) {
          const name = label(item.name);
          const url = resolve({ resolveUrl }, item.link);
          if (!name || !url) continue;
          const details = "details" in item && typeof item.details === "string" && label(item.details);
          links.push("- [" + name + "](<" + url.replaceAll(">", "%3E") + ">)" + (details ? " " + details : ""));
        }
        if (links.length) data.readerMarkdown = [data.readerMarkdown ?? data.markdown, links.join("\n")].filter(Boolean).join("\n\n");
      }
    }
  }

  function save(page: PageFile, data: ParsedPage, directory: string) {
    const name = markdownFile(page);
    const path = join(directory, name);
    if (data.markdownUrl) {
      const attribution = data.canonicalUrl ? "\n\n[" + ui(data).original + "](<" + data.canonicalUrl + ">)" : "";
      writeFileSync(path, (data.readerMarkdown ?? data.markdown) + attribution + "\n", "utf8");
    } else if (entries.get(page.file)?.markdown && owns(name)) {
      // 开发中给页面加上 noindex 后同步移除上一次生成的副本。
      rmSync(path, { force: true });
    }
    if (data.noindex) {
      entries.delete(page.file);
      return;
    }
    entries.set(page.file, {
      title: data.documentTitle ?? page.link,
      description: data.description === app.description ? "" : data.description ?? "",
      canonical: data.canonicalUrl, modified: data.modified, markdown: data.markdownUrl,
    });
  }

  function write(directory: string) {
    const emit = (name: string, text: string) => {
      if (owns(name)) writeFileSync(join(directory, name), text, "utf8");
    };
    const sorted = [...entries.keys()].sort();
    const first = sorted.indexOf("index.html");
    if (first > 0) sorted.unshift(...sorted.splice(first, 1));
    const pages = sorted.map(key => entries.get(key)!);
    if (origin) {
      const urls = pages.map(page => xml(page.canonical!, page.modified));
      emit("sitemap.xml", [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...urls, "</urlset>", "",
      ].join("\n"));
    }
    if (base === "/") {
      emit("robots.txt", "User-agent: *\nDisallow:\n" + (origin ? "\nSitemap: " + prefix + "sitemap.xml\n" : ""));
    }
    if (app.geo !== false) emit("llms.txt", indexText(app, pages));
  }

  return { prepare, save, write };
}
