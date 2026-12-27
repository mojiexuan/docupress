import { createImageCache } from "./image-cache.js";
import { parseHtmlUrls, type ResolveUrl } from "./urls.js";

const remote = /^(?:https?:)?\/\//i;

export function createOfflineImages(work: string) {
  const lookup = createImageCache(work);
  return async (html: string, file: string, directory: string, resolveUrl: ResolveUrl) => {
    // 在主题与所有 Markdown 扩展渲染完之后扫描，包含 PlantUML 动态生成的 img。
    const parsed = parseHtmlUrls(html, true);
    const failed = new Set<string>();
    await Promise.all(parsed.urls.map(async candidate => {
      const { url } = candidate;
      if (!remote.test(url)) return;
      try {
        candidate.url = resolveUrl(await lookup(url, directory));
      } catch {
        failed.add(url);
      }
    }));
    if (failed.size) {
      console.warn(`[docupress] ${file} 有 ${failed.size} 个图片地址下载失败，已保留原外链。`);
    }
    return parsed.render();
  };
}
