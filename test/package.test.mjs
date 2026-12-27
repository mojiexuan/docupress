import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));
const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

test("ESM 与 CommonJS 提供相同的公开 API 和对应模块格式的类型声明", async () => {
  const esm = await import("../dist/esm/index.js");
  const cjs = createRequire(import.meta.url)("../dist/cjs/index.cjs");
  assert.deepEqual(Object.keys(cjs).sort(), Object.keys(esm).sort());
  assert.equal(typeof cjs.build, "function");

  // 从包根目录按包名解析，覆盖 exports 中 import 和 require 两条分支。
  const options = { module: ts.ModuleKind.Node16, moduleResolution: ts.ModuleResolutionKind.Node16 };
  for (const [entry, format] of [["app.mts", ts.ModuleKind.ESNext], ["app.cts", ts.ModuleKind.CommonJS]]) {
    const { resolvedModule } = ts.resolveModuleName(
      manifest.name, join(root, entry), options, ts.sys, undefined, undefined, format,
    );
    assert.ok(resolvedModule, entry);
    const inferred = ts.getImpliedNodeFormatForFile(resolvedModule.resolvedFileName, undefined, ts.sys, options);
    assert.equal(inferred, format, resolvedModule.resolvedFileName);
  }
});

test("发布清单包含可执行 CLI 和正式版本的渲染引擎运行依赖", () => {
  assert.equal(manifest.name, "create-docu");
  assert.match(readFileSync(join(root, manifest.bin["create-docu"]), "utf8"), /^#!\/usr\/bin\/env node\r?\n/);
  const cli = readFileSync(join(root, manifest.bin.docupress), "utf8");
  assert.match(cli, /^#!\/usr\/bin\/env node\r?\n/);
  assert.match(manifest.dependencies["markdown-it-docu-press"], /^[~^]?\d+\.\d+\.\d+$/);
  assert.equal(manifest.dependencies["markdown-it"], undefined);
  assert.ok(manifest.devDependencies["markdown-it"], "文档演示需要 markdown-it/browser");
});

test("源码映射从产物所在目录指回实际 TypeScript 文件", () => {
  for (const format of ["esm", "cjs"]) {
    const directory = join(root, "dist", format);
    const maps = readdirSync(directory, { recursive: true }).filter(name => name.endsWith(".map"));
    assert.ok(maps.length);
    for (const name of maps) {
      const path = join(directory, name);
      const map = JSON.parse(readFileSync(path, "utf8"));
      for (const [i, file] of map.sources.entries()) {
        const source = readFileSync(resolve(dirname(path), file), "utf8");
        assert.equal(map.sourcesContent[i], source, name);
      }
    }
  }
});
