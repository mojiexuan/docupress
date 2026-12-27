import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "../dist/esm/index.js";
import { scaffold } from "../dist/esm/scaffold.js";

const manifest = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
const cli = fileURLToPath(new URL("../" + manifest.bin["create-docu"], import.meta.url));

async function sandbox(t) {
  const root = await mkdtemp(join(tmpdir(), "create-docu-"));
  t.after(() => rm(root, { recursive: true, force: true, maxRetries: 3 }));
  return root;
}

test("npm create docu 只创建一个本地依赖，支持非英文目录名和空目录", async t => {
  const root = await sandbox(t);
  for (const name of ["项目 手册", "create-docu", "My-Site"]) {
    const dir = join(root, name);
    await mkdir(dir);
    scaffold(dir);
    const app = JSON.parse(await readFile(join(dir, "package.json"), "utf8"));
    assert.equal(app.private, true);
    assert.equal(app.name, name === "My-Site" ? "my-site" : "docupress-site");
    assert.deepEqual(app.devDependencies, { "create-docu": "^" + manifest.version });
    assert.equal(app.scripts.build, "docupress build docs");
    assert.equal(app.scripts["build:portable"], "docupress build docs --mode portable");
    assert.equal(app.scripts.start, app.scripts.dev);
    assert.match(await readFile(join(dir, ".gitignore"), "utf8"), /docs\/\.docupress\/dist/);
  }
});

test("初始化拒绝覆盖已有文件、非空目录和错误参数，帮助命令不写入文件", async t => {
  const dir = await sandbox(t);
  const run = (args, input = "") => spawnSync(process.execPath, [cli, ...args],
    { cwd: dir, encoding: "utf8", input, timeout: 5000, windowsHide: true });
  const help = run(["--help"]);
  assert.equal(help.status, 0);
  assert.match(help.stdout, /npm create docu@latest/);
  await writeFile(join(dir, "README.md"), "保留原文");
  for (const args of [["."], [], ["README.md"], ["a", "b"]]) {
    const result = run(args, ".\n");
    assert.equal(result.status, 1);
    assert.match(result.stderr, /目录/);
  }
  assert.deepEqual(await readdir(dir), ["README.md"]);
  assert.equal(await readFile(join(dir, "README.md"), "utf8"), "保留原文");
});

test("模板和新增的普通 Markdown 可直接构建，侧栏、首页、分页与便携路径同步", async t => {
  const root = await sandbox(t);
  const docs = join(scaffold(join(root, "demo")), "docs");
  assert.ok(!(await readdir(join(docs, ".docupress"))).includes("theme.css"));
  const page = name => readFile(join(docs, ".docupress/dist", name + ".html"), "utf8");
  await mkdir(join(docs, "笔记"));
  await writeFile(join(docs, "笔记/第10篇.md"), "# 第十篇");
  await writeFile(join(docs, "笔记/第2篇.md"), "# 第二篇\n\n[首页](/)");
  await writeFile(join(docs, "C#.md"), "# C#");
  await build(docs);
  assert.match(await page("index"), /开始阅读/);
  const article = await page("开始写作");
  assert.match(article, /<article class="article-content dp-markdown">/);
  assert.match(article, /href="\/assets\/markdown\.[a-f0-9]+\.css"/);
  assert.doesNotMatch(article, /\/assets\/custom\./);
  assert.match(article, /第2篇[\s\S]+第10篇/);
  assert.ok(article.includes('href="/' + encodeURIComponent("笔记") + "/" + encodeURIComponent("第2篇") + '.html"'));
  assert.match(await page("语法示例"), /class="katex-html"/);
  assert.match(await page("笔记/第2篇"), /第二篇/);
  assert.match(await page("C#"), /href="\/C%23.html" aria-current="page"/);
  await build(docs, { mode: "portable" });
  const portable = await page("笔记/第2篇");
  assert.match(portable, /href="\.\.\/index.html"/);
  assert.ok(portable.includes('href="./' + encodeURIComponent("第10篇") + '.html" rel="next"'));
  await writeFile(join(docs, ".docupress/.config.yaml"),
    "app:\n  autoSidebar: true\n  sidebar:\n    - name: 目录\n      items:\n        - { name: 自选, link: /语法示例 }\n");
  await build(docs);
  assert.match(await page("开始写作"), /自选/);
  assert.doesNotMatch(await page("开始写作"), /第10篇/);
});

test("静态站与便携站保留默认主题、渲染引擎和公式字体的许可文件", async t => {
  const root = await sandbox(t);
  const docs = join(scaffold(join(root, "site")), "docs");
  const licenses = [
    ["licenses/create-docu.txt", "../LICENSE"],
    ["licenses/markdown-it-docu-press.txt", "../node_modules/markdown-it-docu-press/LICENSE"],
    ["assets/katex/LICENSE", "../node_modules/katex/LICENSE"],
  ];
  for (const mode of ["static", "portable"]) {
    await build(docs, { mode });
    for (const [file, original] of licenses) {
      const output = await readFile(join(docs, ".docupress/dist", file));
      assert.deepEqual(output, await readFile(new URL(original, import.meta.url)), mode + " " + file);
    }
  }
});

test("安装失败保留模板，命令显示可重试的安装方式", async t => {
  const root = await sandbox(t);
  const entry = join(root, "npm-cli.js");
  await writeFile(entry, "process.exit(42)");
  const result = spawnSync(process.execPath, [cli, "my-site"], {
    cwd: root, encoding: "utf8", windowsHide: true, timeout: 5000,
    env: { ...process.env, npm_execpath: entry },
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /npm install --include=dev --include=optional/);
  assert.match(await readFile(join(root, "my-site/docs/index.md"), "utf8"), /DocuPress/);
});
