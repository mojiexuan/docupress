// 仅在更新官网导出样例时运行。日常站点构建直接复制已验证的下载文件。
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const examples = new URL("./examples/", import.meta.resolve("markdown-it-docu-press/package.json"));
const cache = fileURLToPath(new URL("./cache/", import.meta.url));
const output = fileURLToPath(new URL("../public/examples/export/", import.meta.url));
const files = ["guide.md", "export.mjs", "guide.html", "guide.docx", "guide.pdf", "guide.png"];
const variants = [["", "guide.md"], ["en", "guide.en.md"]];
mkdirSync(cache, { recursive: true });
const stage = mkdtempSync(join(cache, "export-"));
try {
  for (const [locale, source] of variants) {
    const dir = join(stage, locale);
    mkdirSync(dir, { recursive: true });
    copyFileSync(new URL(source, examples), join(dir, "guide.md"));
    copyFileSync(new URL("export.mjs", examples), join(dir, "export.mjs"));
    execFileSync(process.execPath, ["export.mjs"], { cwd: dir, stdio: "inherit" });
    for (const file of files) {
      if (!statSync(join(dir, file)).size) throw new Error("Empty sample: " + file);
    }
  }
  // 两种语言都成功后才替换下载文件。
  for (const [locale] of variants) {
    const target = join(output, locale);
    mkdirSync(target, { recursive: true });
    for (const file of files) copyFileSync(join(stage, locale, file), join(target, file));
  }
} finally {
  rmSync(stage, { recursive: true, force: true });
}
