// 只为官网体验页生成浏览器脚本。普通站点和 DocuPress 发布包不携带这份引擎。
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { createMarkdown } from "markdown-it-docu-press";
import { rollup } from "rollup";
import terser from "@rollup/plugin-terser";
import ts from "typescript";

const file = path => fileURLToPath(new URL(path, import.meta.url));

// 与教程共用同一段 TypeScript。正文样式由官网主题提供，两个体验页共享引擎。
function chatModule() {
  const source = readFileSync(file("../engine/chat.md"), "utf8");
  const example = createMarkdown().parse(source).find(t => t.type === "fence" && t.info === "ts");
  if (!example) throw new Error("缺少多轮对话示例");
  const { outputText } = ts.transpileModule(example.content, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  const lines = outputText.split("\n");
  const imports = lines.filter(line => line.startsWith("import ") && !line.includes("theme.css"));
  const body = lines.filter(line => !line.startsWith("import "));
  return [...imports, "export default function mountChat() {", ...body, "}"].join("\n");
}

const bundle = await rollup({
  input: file("./playground.js"),
  plugins: [{
    name: "playground-imports",
    load(id) {
      if (id === "\0chat-example") return chatModule();
    },
    resolveId(id) {
      if (id === "virtual:chat-example") return "\0chat-example";
      if (id === "markdown-it") return fileURLToPath(import.meta.resolve("markdown-it/browser"));
      if (["markdown-it-docu-press", "markdown-it-docu-press/dom", "markdown-it-docu-press/typewriter"].includes(id)) {
        return fileURLToPath(import.meta.resolve(id));
      }
    },
  }, terser()],
});
try {
  await bundle.write({ format: "iife", file: file("../public/playground.js") });
} finally {
  await bundle.close();
}
