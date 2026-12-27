import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { build, defaultTheme } from "../dist/esm/index.js";

async function bilingual(t) {
  const root = await mkdtemp(join(tmpdir(), "docu-locales-"));
  t.after(() => rm(root, { recursive: true, force: true, maxRetries: 3 }));
  for (const dir of [".docupress", "guide", "en/guide"]) await mkdir(join(root, dir), { recursive: true });
  const write = (name, text) => writeFile(join(root, name), text);
  const read = name => readFile(join(root, ".docupress/dist", name), "utf8");
  await write(".docupress/.config.yaml", `app:
  name: 手册
  siteUrl: https://example.org
  base: /docs/
  autoSidebar: true
  locales:
    - lang: zh-CN
      label: 简体中文
      path: /
    - lang: en
      label: English
      path: /en/
      name: Manual
      description: English documentation
      slogan: Learn by example
`);
  await write("index.md", "---\ntitle: 手册\n---");
  await write("guide/C#.md", "# 学习指南");
  await write("guide/仅中文.md", "# 新文章");
  await write("en/index.md", "---\ntitle: Manual\nfeatures:\n  - name: Learn\n    link: /guide/C%23\n---");
  await write("en/guide/C#.md", "# Guide\n\n## Install\n\n[Back](/en/)");
  const links = new Map();
  const theme = {
    header(context) {
      links.set(context.page.url, context.page.languages.map(item =>
        [item.lang, context.resolveUrl(item.link), item.current]));
      return defaultTheme.header(context);
    },
  };
  return { write, read, links, generate: options => build(root, { theme, ...options }) };
}

test("语言首页、对应译文和缺译回退按部署地址生成，自动侧栏只展示当前语言", async t => {
  const { read, links, generate } = await bilingual(t);
  await generate();
  const home = await read("en/index.html");
  assert.match(home, /<html lang="en" dir="ltr"/);
  assert.match(home, /class="index-main"/);
  assert.match(home, /<title>Manual<\/title>/);
  assert.match(home, /rel="canonical" href="https:\/\/example.org\/docs\/en\/"/);
  assert.ok(home.includes('href="/docs/en/guide/C%23.html">Start reading</a>'));
  assert.ok((await read("en/index.md")).includes("[Learn](</docs/en/guide/C%23.html>)"));
  const english = await read("en/guide/C#.html");
  assert.match(english, /class="article-content dp-markdown"/);
  assert.match(english, /data-copied="Copied" data-failed="Failed"/);
  assert.match(english, /<span>Copy MD<\/span>/);
  assert.doesNotMatch(english, /仅中文/);
  assert.deepEqual(links.get("/en/guide/C#"), [
    ["zh-CN", "/docs/guide/C%23.html", false], ["en", "/docs/en/guide/C%23.html", true],
  ]);
  for (const file of ["guide/C#.html", "en/guide/C#.html"]) {
    const html = await read(file);
    assert.ok(html.includes('hreflang="zh-CN" href="https://example.org/docs/guide/C%23.html"'));
    assert.ok(html.includes('hreflang="en" href="https://example.org/docs/en/guide/C%23.html"'));
  }
  assert.equal(links.get("/guide/仅中文")[1][1], "/docs/en/");
  assert.doesNotMatch(await read("guide/仅中文.html"), /<link [^>]*hreflang=/);
  assert.ok((await read("sitemap.xml")).includes("<loc>https://example.org/docs/en/</loc>"));
  await generate({ cleanUrls: true });
  assert.equal(links.get("/guide/C#")[1][1], "/docs/en/guide/C%23");
});

test("便携版的语言菜单使用相对 HTML 路径，不输出 hreflang", async t => {
  const { generate, read, links } = await bilingual(t);
  await generate({ mode: "portable" });
  assert.equal(links.get("/guide/C#")[1][1], "../en/guide/C%23.html");
  assert.equal(links.get("/en/guide/C#")[0][1], "../../guide/C%23.html");
  assert.equal(links.get("/en/")[0][1], "../index.html");
  const html = await read("en/guide/C#.html");
  assert.ok(html.includes('href="../index.html">Back</a>'));
  assert.doesNotMatch(html, /<link [^>]*hreflang=|rel="canonical"/);
});

test("拒绝语言目录冲突与非法路径", async t => {
  const { generate, write } = await bilingual(t);
  for (const path of ["/", "/a/../b/", "//example.org/"]) {
    await write(".docupress/.config.yaml", `app:
  locales:
    - { lang: zh-CN, label: 中文, path: / }
    - { lang: en, label: English, path: ${path} }
`);
    await assert.rejects(generate(), /app.locales|base must be a site path/);
  }
});
