import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { isBuiltin } from "node:module";
import { dirname, relative, resolve } from "node:path";
import { defineConfig } from "rollup";
import typescript from "@rollup/plugin-typescript";
import terser from "@rollup/plugin-terser";

const pkg = JSON.parse(readFileSync("./package.json", "utf-8"));
const dependencies = Object.keys(pkg.dependencies);
const external = id => isBuiltin(id) ||
  dependencies.some(name => id === name || id.startsWith(name + "/"));

// 两种模块格式共用一份静态资源。
function buildTheme(client) {
  const dir = "dist/theme";
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  function css(name, ...widths) {
    const read = file => readFileSync(`src/views/css/${file}.css`, "utf8");
    return [read(name), ...widths.map(width =>
      `@media screen and (min-width: ${width}px) {\n${read(width + "/" + name)}\n}`,
    )].join("\n");
  }
  writeFileSync(dir + "/base.css", css("base") + "\n" + css("header", 640));
  writeFileSync(dir + "/home.css", css("index", 640, 960));
  writeFileSync(dir + "/article.css", css("article", 640, 960, 1200));
  writeFileSync(dir + "/client.js", client.replace(/^\/\/# sourceMappingURL=.*$/m, ""));
  cpSync("src/public", dir + "/public", { recursive: true });
  cpSync("LICENSE", dir + "/public/licenses/create-docu.txt");
  cpSync("node_modules/markdown-it-docu-press/LICENSE", dir + "/public/licenses/markdown-it-docu-press.txt");
  // 只打包当前浏览器使用的 WOFF2 字体，同时保留 KaTeX 的许可文件。
  mkdirSync(dir + "/katex/fonts", { recursive: true });
  const math = readFileSync("node_modules/katex/dist/katex.min.css", "utf8")
    .replace(/src:url\((fonts\/[\w-]+\.woff2)\)[^}]+/g, (_, file) => {
      cpSync("node_modules/katex/dist/" + file, dir + "/katex/" + file);
      return `src:url(${file}) format("woff2")`;
    });
  writeFileSync(dir + "/katex/katex.min.css", math);
  cpSync("node_modules/katex/LICENSE", dir + "/katex/LICENSE");
}

function build(format) {
  const dir = `dist/${format}`;
  return {
    input: ["src/index.ts", "src/cli.ts", ...(format === "esm" ? ["src/create.ts", "src/client.ts"] : [])],
    external,
    output: {
      dir,
      format,
      sourcemap: true,
      sourcemapPathTransform(source, map) {
        const local = source.replaceAll("\\", "/").match(/^(?:\.\.\/)+(src\/.*)$/);
        return local ? relative(dirname(map), resolve(local[1])).replaceAll("\\", "/") : source;
      },
      preserveModules: true,
      ...(format === "cjs" && {
        interop: "auto",
        entryFileNames: "[name].cjs",
        chunkFileNames: "[name].cjs",
      }),
    },
    plugins: [
      {
        name: "docupress-theme",
        buildStart() {
          rmSync(dir, { recursive: true, force: true });
        },
        writeBundle(_options, bundle) {
          if (format === "esm") buildTheme(bundle["client.js"].code);
          // 让 TypeScript 的 Node16/Node18 解析器把这一组声明也视为 CommonJS。
          if (format === "cjs") writeFileSync(dir + "/package.json", '{"type":"commonjs"}\n');
        },
      },
      typescript({
        tsconfig: `./tsconfig.${format}.json`,
        declaration: true,
        declarationDir: dir,
      }),
      terser(),
    ],
  };
}

export default defineConfig([build("esm"), build("cjs")]);
