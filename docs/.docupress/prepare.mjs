// 只为官网体验页生成浏览器脚本。普通站点和 DocuPress 发布包不携带这份引擎。
import { fileURLToPath } from "node:url";
import { cpSync, readFileSync } from "node:fs";
import { createMarkdown } from "markdown-it-docu-press";
import { rollup } from "rollup";
import terser from "@rollup/plugin-terser";
import ts from "typescript";

const file = path => fileURLToPath(new URL(path, import.meta.url));

// 与教程共用同一段 TypeScript。页面已加载引擎默认样式，两个体验页共享引擎。
const chatExamples = new Map([
  ["virtual:chat-example", "../engine/chat.md"],
  ["virtual:chat-example-en", "../en/engine/chat.md"],
]);

function chatModule(path) {
  const source = readFileSync(file(path), "utf8");
  const example = createMarkdown().parse(source).find(t => t.type === "fence" && t.info === "ts");
  if (!example) throw new Error(path + " 缺少多轮对话示例");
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
      if (id.startsWith("\0") && chatExamples.has(id.slice(1))) return chatModule(chatExamples.get(id.slice(1)));
    },
    resolveId(id) {
      if (chatExamples.has(id)) return "\0" + id;
      if (id === "markdown-it") return fileURLToPath(import.meta.resolve("markdown-it/browser"));
      if (["markdown-it-docu-press", "markdown-it-docu-press/dom", "markdown-it-docu-press/typewriter"].includes(id)) {
        return fileURLToPath(import.meta.resolve(id));
      }
    },
  }, terser()],
});
try {
  await bundle.write({ format: "iife", file: file("../public/playground.js") });
  cpSync(file("../../node_modules/markdown-it/LICENSE"), file("../public/licenses/markdown-it.txt"));
} finally {
  await bundle.close();
}
