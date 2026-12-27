import type { PageData } from "../types/site.js";

const zh = {
  more: "更多", language: "语言", light: "浅色模式", next: "下一页", prev: "上一页",
  copy: "复制 MD", copyTitle: "复制本文的 Markdown 源码", copied: "已复制", failed: "复制失败",
  lastUpdated: "最后更新于", start: "开始阅读", menu: "文档目录", outline: "本页内容",
  docs: "文档", home: "首页", original: "原文",
};

const en: typeof zh = {
  more: "More", language: "Language", light: "Light mode", next: "Next", prev: "Previous",
  copy: "Copy MD", copyTitle: "Copy this page as Markdown", copied: "Copied", failed: "Failed",
  lastUpdated: "Last updated", start: "Start reading", menu: "Menu", outline: "On this page",
  docs: "Docs", home: "Home", original: "Source",
};

export function ui(page: Pick<PageData, "lang">) {
  return !page.lang || /^zh(?:-|$)/i.test(page.lang) ? zh : en;
}

export function isHome(page: PageData) {
  return page.url === (page.localeRoot ?? "/");
}

export function direction(page: PageData) {
  if (page.dir === "rtl" || page.dir === "ltr") return page.dir;
  return /^(ar|fa|he|ur|ps|dv|yi)(-|$)/i.test(page.lang ?? "") ? "rtl" : "ltr";
}
