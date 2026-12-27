import { existsSync } from "node:fs";
import { createServer } from "node:http";
import { join, resolve } from "node:path";
import { watch } from "chokidar";
import sirv from "sirv";
import { WebSocketServer, WebSocket } from "ws";
import { buildSite, type BuildOptions } from "./build.js";
import { loadConfig } from "./config/index.js";
import { normalizeBase } from "./services/urls.js";
import debounce from "./utils/debounce.utils.js";
import { getErrorMessage } from "./utils/error.utils.js";
import { isInside, mediaFile } from "./utils/file.utils.js";

function sitePath(url: string, base: string) {
  const [raw] = url.split(/[?#]/, 1);
  if (!raw.startsWith("/") || /%2f/i.test(raw)) return;
  let path: string;
  try {
    path = decodeURIComponent(raw);
    base = decodeURIComponent(base);
  } catch {
    return;
  }
  if (path.includes("\0") || path.includes("\\") || path.split("/").includes("..")) return;
  if (path === base.slice(0, -1)) return "/";
  return path.startsWith(base) ? path.slice(base.length - 1) : path;
}

function siteServer(output: string, base: () => string, live: boolean) {
  // sirv 建立预览索引时会把 C++.html 中的 +. 当作隐藏文件前缀，改为按路径段过滤。
  const serve = sirv(output, {
    dev: live, dotfiles: true,
    setHeaders(res, path) {
      if (path.endsWith(".md")) res.setHeader("Content-Type", "text/markdown; charset=utf-8");
      if (path.endsWith(".txt")) res.setHeader("Content-Type", "text/plain; charset=utf-8");
    },
  });
  return createServer((req, res) => {
    let path = sitePath(req.url ?? "/", base());
    if (!path) return res.writeHead(400).end();
    if (/\/\.(?!well-known\/)/.test(path)) return res.writeHead(404).end();

    // 同时存在 guide.html 和 guide/index.html 时，尾斜杠指定目录首页。
    if (path.endsWith("/")) path += "index";
    // sirv 使用 decodeURI，不能解开 %2B 等保留字符。只保护已解码文件名中的百分号。
    req.url = path.replaceAll("%", "%25");
    // 用 @polka/url 的解析缓存保留文件名中的 # 和 ?，避免被拆成片段或查询参数。
    if (/[?#]/.test(path)) Object.assign(req, { _parsedUrl: { raw: req.url, pathname: req.url } });
    serve(req, res);
  });
}

export function preview(path = "", options: Pick<BuildOptions, "mode" | "base"> = {}) {
  const work = resolve(path, ".docupress");
  const output = join(work, "dist");
  if (!existsSync(output)) throw new Error('Run "docupress build" before preview.');
  const { app } = loadConfig(join(work, ".config.yaml"));
  const base = (options.mode ?? app.mode) === "portable" ? "/" : normalizeBase(options.base ?? app.base);
  const port = app.port || 5210;
  siteServer(output, () => base, false).listen(port, app.host || "0.0.0.0", () => {
    console.log(`Preview server running at http://localhost:${port}${base}`);
  });
}

export async function dev(path = "", options: BuildOptions = {}) {
  const root = resolve(path);
  const work = join(root, ".docupress");
  const configPath = join(work, ".config.yaml");
  const themePath = join(work, "theme.css");
  let site = await buildSite(root, options, true);
  const { host, port = 5210 } = site.config.app;
  const server = siteServer(site.output, () => site.base, true);
  const wss = new WebSocketServer({ server });
  const changes = new Set<string>();
  let pending = Promise.resolve();

  // 多文件连续保存合并为一批，上一批未完成时顺序执行，避免旧结果覆盖新页面。
  const rebuild = debounce(() => {
    const files = new Set(changes);
    changes.clear();
    pending = pending.then(async () => {
      const changed = site.pages.filter(page => files.has(page.input));
      const full = changed.length !== files.size || changed.some(page => !existsSync(page.input));
      if (full) {
        site = await buildSite(root, options, true);
      } else {
        for (const page of changed) await site.writePage(page);
        site.updateIndexes();
      }
      const file = !full && changed.length === 1 ? changed[0].link : undefined;
      const message = JSON.stringify({ type: "reload", file });
      for (const client of wss.clients) {
        if (client.readyState === WebSocket.OPEN) client.send(message);
      }
    }).catch(error => console.error("[dev] Build error:", getErrorMessage(error)));
  }, 300);

  const watcher = watch(root, {
    ignoreInitial: true,
    ignored: path => {
      // Chokidar 在 Windows 上也可能传入正斜杠路径。
      const file = resolve(path);
      if (isInside(work, file)) return file !== work && file !== configPath && file !== themePath;
      return isInside(join(root, "node_modules"), file) || isInside(join(root, ".git"), file);
    },
  });
  watcher.on("all", (event, path) => {
    if (event === "addDir" || event === "unlinkDir") return;
    const file = resolve(path);
    if (file !== configPath && file !== themePath && !file.endsWith(".md")
      && !mediaFile.test(file) && !isInside(site.publicDir, file)) return;
    changes.add(file);
    rebuild();
  });
  watcher.once("ready", () => {
    server.listen(port, host || "0.0.0.0", () => {
      console.log(`[dev] Dev server running at http://localhost:${port}${site.base}`);
    });
  });
}
