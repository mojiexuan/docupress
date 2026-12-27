import { readdir } from "node:fs/promises";
import { isAbsolute, join, posix, relative, resolve, sep } from "node:path";
import type { YamlArticleSidebarItem } from "../types/site.js";
import { ui } from "../theme/i18n.js";

export interface PageFile {
  input: string;
  link: string;
  /** 输出目录中的文件名，统一使用 URL 分隔符。 */
  file: string;
}

/** 文件变更时复用路由表，不需要为提取菜单再次读取整站正文。 */
export function fileSidebar(pages: PageFile[], root = "/", lang = "zh-CN") {
  const groups = new Map<string, YamlArticleSidebarItem[]>();
  const compare = new Intl.Collator(lang, { numeric: true }).compare;
  const articles = pages.filter(page => page.link !== root);
  articles.sort((a, b) => compare(posix.dirname(a.link), posix.dirname(b.link))
    || compare(a.link, b.link));
  for (const { link } of articles) {
    const dir = posix.dirname("/" + link.slice(root.length));
    const items = groups.get(dir) ?? [];
    items.push({ name: posix.basename(link), link: link.split("/").map(encodeURIComponent).join("/") });
    groups.set(dir, items);
  }
  return Array.from(groups, ([dir, items]) => ({
    name: dir === "/" ? ui({ lang }).docs : dir.slice(1).split("/").join(" / "), items,
  }));
}

export function isInside(root: string, path: string) {
  const name = relative(root, path);
  return name !== ".." && !name.startsWith(".." + sep) && !isAbsolute(name);
}

export function publicPath(root: string, name = "public") {
  // 老配置把 /public 写成从文档根目录起算的路径。
  const path = resolve(root, name.replace(/^[/\\]+/, ""));
  if (!isInside(root, path) || path === root || isInside(join(root, ".docupress"), path)) {
    throw new Error(`Invalid public directory: ${name}`);
  }
  return path;
}

/** 与 Markdown 放在一起的本地媒体也随站点发布。其他静态文件由 public 目录显式提供。 */
export const mediaFile = /\.(?:avif|bmp|gif|ico|jpe?g|png|svg|webp|apng|mp3|mp4|ogg|wav|webm|pdf)$/i;

export async function scanSite(root: string, publicDir: string) {
  const pages: PageFile[] = [];
  const media: string[] = [];
  async function visit(dir: string) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
      const input = join(dir, entry.name);
      if (input === publicDir) continue;
      if (entry.isDirectory()) {
        await visit(input);
      } else if (entry.isFile()) {
        const name = relative(root, input).split(sep).join("/");
        if (name.endsWith(".md")) {
          const route = name.slice(0, -3);
          pages.push({ input, link: route === "index" ? "/" : "/" + route, file: route + ".html" });
        } else if (mediaFile.test(name)) {
          media.push(name);
        }
      }
    }
  }
  await visit(root);
  return { pages, media };
}
