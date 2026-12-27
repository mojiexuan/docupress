import { createHash } from "node:crypto";
import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { BuildMode } from "../types/site.js";

const themeDir = fileURLToPath(new URL("../../theme/", import.meta.url));

/** 每次建站读取实际参与渲染的引擎样式。KaTeX 由 writeMathAssets 按需处理离线字体。 */
function markdownStyles() {
  const require = createRequire(import.meta.url);
  const css = (file: string) => readFileSync(require.resolve("markdown-it-docu-press/" + file), "utf8");
  const styles = css("full.css")
    .replace(/@import\s+["']\.\/theme\.css["'];/, () => css("theme.css"))
    .replace(/@import\s+["']katex\/dist\/katex\.min\.css["'];/, "");
  if (/^\s*@import\b/m.test(styles)) throw new Error("无法解析 markdown-it-docu-press/full.css 中的样式导入");
  return styles;
}

/** 构建时每个站点只写一份公共资源。用户 public 中的文件可以覆盖默认图标。 */
export function writeAssets(
  root: string,
  publicDir: string,
  out: string,
  media: string[],
  css = "",
) {
  cpSync(join(themeDir, "public"), out, { recursive: true });
  if (existsSync(publicDir)) {
    cpSync(publicDir, out, { recursive: true, filter: path => !lstatSync(path).isSymbolicLink() });
  }
  for (const file of media) cpSync(join(root, file), join(out, file));

  const assets = join(out, "assets");
  mkdirSync(assets, { recursive: true });
  function emit(name: string, ext: string, source: string) {
    const hash = createHash("sha256").update(source).digest("hex").slice(0, 10);
    const file = `${name}.${hash}.${ext}`;
    writeFileSync(join(assets, file), source);
    return "/assets/" + file;
  }
  const bundled = (file: string) => readFileSync(join(themeDir, file), "utf8");
  const overrides = join(root, ".docupress", "theme.css");
  const custom = [existsSync(overrides) ? readFileSync(overrides, "utf8") : "", css].join("\n").trim();
  // 新版引擎同时提供浏览器经典脚本，旧项目仍可继续使用原来的围栏输出。
  const require = createRequire(import.meta.url);
  let codeControls: string | undefined;
  try {
    const path = require.resolve("markdown-it-docu-press/code-controls.js");
    codeControls = emit("code-controls", "js", readFileSync(path, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ERR_PACKAGE_PATH_NOT_EXPORTED") throw error;
  }
  return {
    base: emit("base", "css", bundled("base.css")),
    home: emit("home", "css", bundled("home.css")),
    article: emit("article", "css", bundled("article.css")),
    markdown: emit("markdown", "css", markdownStyles()),
    codeControls,
    client: emit("theme", "js", bundled("client.js")),
    custom: custom ? emit("custom", "css", custom) : undefined,
  };
}

/** 仅带数学公式的站点需要 KaTeX 字体和样式。 */
export function writeMathAssets(out: string, mode: BuildMode) {
  const src = join(themeDir, "katex");
  const dest = join(out, "assets", "katex");
  if (mode === "portable") {
    // 避免部分浏览器阻止 file:// 页面从另一个文件加载字体。
    const css = readFileSync(join(src, "katex.min.css"), "utf8")
      .replace(/url\((fonts\/[\w-]+\.woff2)\)/g, (_, file) =>
        `url(data:font/woff2;base64,${readFileSync(join(src, file)).toString("base64")})`);
    mkdirSync(dest, { recursive: true });
    writeFileSync(join(dest, "katex.min.css"), css);
    cpSync(join(src, "LICENSE"), join(dest, "LICENSE"));
  } else {
    cpSync(src, dest, { recursive: true });
  }
  return "/assets/katex/katex.min.css";
}
