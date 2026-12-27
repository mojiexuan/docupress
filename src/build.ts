import {
  existsSync, lstatSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { loadConfig } from "./config/index.js";
import { parse, render } from "./services/index.js";
import { writeAssets, writeMathAssets } from "./services/assets.js";
import { createDiscovery } from "./services/discovery.js";
import { createOfflineImages } from "./services/offline.js";
import { createRoutes, normalizeBase } from "./services/urls.js";
import { createLocales } from "./services/locales.js";
import { isHome } from "./theme/i18n.js";
import type { Theme } from "./theme/index.js";
import type { BuildMode } from "./types/site.js";
import { publicPath, scanSite, type PageFile } from "./utils/file.utils.js";

export interface BuildOptions {
  /** static 为静态托管，portable 可双击 index.html。 */
  mode?: BuildMode;
  /** 静态站点所在路径，例如 /manual/。 */
  base?: string;
  cleanUrls?: boolean;
  theme?: Partial<Theme>;
  /** 在默认样式与 .docupress/theme.css 后加载。 */
  css?: string;
}

function checkMode(value: string): BuildMode {
  if (value !== "static" && value !== "portable") {
    throw new Error(`Invalid mode '${value}'. Expected static or portable.`);
  }
  return value;
}

const reloadScript = `<script>
  (function(){
    const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
    ws.onmessage = () => location.reload();
    ws.onclose = () => setTimeout(() => location.reload(), 1000);
  })();
</script>`;

/** 开发模式与正式构建使用同一套链接、主题和资源处理逻辑。 */
export async function buildSite(root: string, options: BuildOptions, live: boolean) {
  const work = join(root, ".docupress");
  const output = join(work, "dist");
  const config = loadConfig(join(work, ".config.yaml"));
  const mode = checkMode(options.mode ?? config.app.mode ?? "static");
  const localize = mode === "portable" ? createOfflineImages(work) : undefined;
  const base = mode === "portable" ? "/" : normalizeBase(options.base ?? config.app.base);
  const cleanUrls = options.cleanUrls ?? config.app.cleanUrls ?? false;
  const publicDir = publicPath(root, config.app.public);
  const discovery = mode === "static" ? createDiscovery(config.app, base, publicDir) : undefined;
  const { pages, media } = await scanSite(root, publicDir);
  if (!pages.length) throw new Error(`No Markdown pages found in ${root}`);
  const localizePage = createLocales(config.app, pages);
  const resolver = createRoutes(pages, mode, base, cleanUrls);

  // 先在独立目录完成所有页面，渲染失败时已有站点仍可使用。
  mkdirSync(work, { recursive: true });
  if (lstatSync(work).isSymbolicLink()) throw new Error("Invalid .docupress directory");
  const stage = mkdtempSync(join(work, ".build-"));
  try {
    const assets = writeAssets(root, publicDir, stage, media, options.css);
    let math: string | undefined;
    async function writePage(page: PageFile, directory = output) {
      const resolveUrl = resolver(page);
      const data = await parse(page.input, page.link, config, resolveUrl,
        mode === "static" && config.app.geo !== false, localizePage);
      discovery?.prepare(page, data, resolveUrl);
      const styles = [assets.base, isHome(data) ? assets.home : assets.article];
      if (!isHome(data) || data.content) styles.push(assets.markdown);
      if (data.content?.includes('class="katex"')) {
        math ??= writeMathAssets(directory, mode);
        styles.push(math);
      }
      if (assets.custom) styles.push(assets.custom);
      let html = render(data, {
        mode, resolveUrl, styles: styles.map(resolveUrl),
        scripts: [resolveUrl(assets.client),
          ...(data.content?.includes('class="dp-code"') && assets.codeControls ? [resolveUrl(assets.codeControls)] : [])],
      }, options.theme);
      if (localize) html = await localize(html, page.file, directory, resolveUrl);
      const file = join(directory, page.file);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, live ? html.replace("</body>", reloadScript + "</body>") : html, "utf8");
      discovery?.save(page, data, directory);
      console.log(`${live ? "[dev] " : ""}${page.link}: ${page.input} -> ${join(output, page.file)}`);
    }

    // 限制同时读取和高亮的文章数量。等待同批写入完成后才回收临时目录。
    for (let i = 0; i < pages.length; i += 8) {
      const batch = pages.slice(i, i + 8);
      const results = await Promise.allSettled(batch.map(page => writePage(page, stage)));
      const failures = results.filter(result => result.status === "rejected");
      if (failures.length === 1) throw failures[0].reason;
      if (failures.length) throw new Error(failures.map(item => String(item.reason)).join("\n"));
    }
    discovery?.write(stage);
    if (existsSync(output)) rmSync(output, { recursive: true });
    renameSync(stage, output);
    return { config, base, publicDir, output, pages, writePage, updateIndexes: () => discovery?.write(output) };
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}

export async function build(path = "", options: BuildOptions = {}): Promise<void> {
  await buildSite(resolve(path), options, false);
}
