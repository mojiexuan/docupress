import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { build } from "../dist/esm/index.js";

async function site(t, config = "") {
  const root = await mkdtemp(join(tmpdir(), "docupress-discovery-"));
  t.after(() => rm(root, { recursive: true, force: true, maxRetries: 3 }));
  const put = async (name, value) => {
    const path = join(root, name);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, value);
  };
  const read = name => readFile(join(root, ".docupress/dist", name), "utf8");
  const missing = name => assert.rejects(read(name), { code: "ENOENT" });
  await put(".docupress/.config.yaml", "app:\n  name: 示例站\n  description: 公共摘要\n" + config);
  await put("index.md", "---\ntitle: 示例站\ndescription: 使用指南\nslogan: 写作指南\n---");
  await put("guide/C# 介绍.md", [
    "---", "time: '2024-02-29'", "internalKey: SHOULD_NOT_BE_EXPORTED", "---",
    "# **基础** 用法 {#intro}", "", "首段有 **强调**、[链接](/) 和 `code`。", "",
    "<!-- private note -->", "", "~~~html", '<script src="example.js"></script>', "~~~", "",
    '<script src="site.js"></script>',
  ].join("\n"));
  await put("hidden.md", "---\nnoindex: true\ntitle: 已停用的页面\n---\n旧文档");
  return { read, missing, put, generate: options => build(root, options) };
}

test("首页卡片在站点和 Markdown 副本中共用发布路径，仅输出有效链接", async t => {
  const { generate, read, put } = await site(t, "  base: /docs/\n");
  await put("index.md", [
    "---", "title: 使用指南", "features:", "  - name: 详情", "    link: /intro", "    blank: true",
    "    details: 了解更多", "  - name: 普通卡片", "    link: javascript:invalid", "---",
  ].join("\n"));
  await put("intro.md", "# 概览");
  await generate();
  const html = await read("index.html");
  assert.match(html, /<a class="index-features-container-item-container" href="\/docs\/intro\.html" target="_blank" rel="noopener noreferrer">/);
  assert.match(html, /<div class="index-features-container-item-container">/);
  const markdown = await read("index.md");
  assert.ok(markdown.includes("- [详情](</docs/intro.html>) 了解更多"));
  assert.doesNotMatch(html + markdown, /javascript:invalid/);
});

test("静态站统一规范网址、站点地图与 Markdown 索引，使用原文而非 HTML 或 YAML", async t => {
  const { generate, read, missing, put } = await site(t, "  siteUrl: https://example.org/\n");
  await put("intro.md", "---\ntitle: '安装 [工具]'\ntime: '2025-02-29'\n---\n## 第一步\n\n详细说明。");
  await generate();
  const home = await read("index.html");
  assert.ok(home.includes('rel="canonical" href="https://example.org/"'));
  assert.match(await read("index.md"), /^# 示例站\n\n使用指南\n\n写作指南/);
  const path = "https://example.org/guide/C%23%20" + encodeURIComponent("介绍");
  const article = await read("guide/C# 介绍.html");
  assert.ok(article.includes("<title>基础 用法 · 示例站</title>"));
  assert.ok(article.includes('name="description" content="首段有 强调、链接 和 code。"'));
  assert.ok(article.includes('rel="canonical" href="' + path + '.html"'));
  assert.ok(article.includes('type="text/markdown" href="' + path + '.md"'));
  assert.ok(article.includes('"dateModified":"2024-02-29"'));
  const sitemap = await read("sitemap.xml");
  assert.ok(sitemap.includes("<loc>" + path + ".html</loc><lastmod>2024-02-29</lastmod>"));
  assert.equal(sitemap.match(/<loc>/g).length, 3);
  assert.equal(sitemap.match(/<lastmod>/g).length, 1);
  assert.match(await read("robots.txt"), /^Sitemap: https:\/\/example\.org\/sitemap\.xml$/m);
  const index = await read("llms.txt");
  assert.ok(index.startsWith("# 示例站\n\n> 公共摘要"));
  assert.ok(index.includes("[基础 用法](" + path + ".md)"));
  assert.ok(index.includes("安装 \\[工具\\]"));
  assert.doesNotMatch(sitemap + index, /hidden|已停用/);
  assert.match(await read("hidden.html"), /name="robots" content="noindex"/);
  await missing("hidden.md");
  const md = await read("guide/C# 介绍.md");
  assert.match(md, /^# \*\*基础\*\* 用法/);
  assert.equal(md.match(/^# /gm).length, 1);
  assert.ok(md.includes("~~~html\n<script src=\"example.js\"></script>\n~~~"));
  assert.doesNotMatch(md, /SHOULD_NOT_BE_EXPORTED|private note|site\.js/);
  assert.doesNotMatch(article, /SHOULD_NOT_BE_EXPORTED/);
  assert.match(await read("intro.md"), /^# 安装 \[工具\]\n\n## 第一步/);
});

test("子路径和 cleanUrls 采用同一套路由，便携版无需域名或索引文件", async t => {
  const { generate, read, missing } = await site(t, "  siteUrl: https://example.org\n  base: /手册/\n");
  await generate({ cleanUrls: true });
  const prefix = "https://example.org/" + encodeURIComponent("手册") + "/";
  const path = prefix + "guide/C%23%20" + encodeURIComponent("介绍");
  assert.ok((await read("sitemap.xml")).includes("<loc>" + path + "</loc>"));
  assert.ok((await read("guide/C# 介绍.html")).includes('rel="canonical" href="' + path + '"'));
  assert.ok((await read("llms.txt")).includes("(" + path + ".md)"));
  await missing("robots.txt");
  await generate({ mode: "portable" });
  for (const name of ["sitemap.xml", "robots.txt", "llms.txt", "index.md", "guide/C# 介绍.md"]) await missing(name);
  const html = await read("guide/C# 介绍.html");
  assert.doesNotMatch(html, /example\.org|rel="(?:canonical|alternate|describedby)"/);
  assert.match(html, /data-dp-markdown/);
});

test("无域名使用站内 Markdown 地址，自定义公共文件优先，关闭 GEO 后保留复制功能", async t => {
  const { generate, read, missing, put } = await site(t);
  await put("public/robots.txt", "User-agent: *\nDisallow: /private/");
  await put("public/index.md", "自定义版本");
  await generate();
  await missing("sitemap.xml");
  assert.equal(await read("index.md"), "自定义版本");
  assert.ok((await read("llms.txt")).includes("(/guide/C%23%20"));
  assert.doesNotMatch(await read("index.html"), /rel="canonical"|rel="alternate"/);
  assert.match(await read("guide/C# 介绍.html"), /rel="describedby" type="text\/plain" href="\/llms.txt"/);
  await put(".docupress/.config.yaml", "app:\n  siteUrl: https://example.org\n  geo: false\n");
  await generate();
  assert.match(await read("robots.txt"), /Disallow: \/private/);
  assert.match(await read("sitemap.xml"), /example\.org/);
  await missing("llms.txt");
  await missing("guide/C# 介绍.md");
  assert.match(await read("guide/C# 介绍.html"), /data-dp-markdown/);
  await put("public/sitemap.xml", "自定义地图");
  await put("public/llms.txt", "自定义索引");
  await put(".docupress/.config.yaml", "app:\n  siteUrl: https://example.org\n");
  await generate();
  assert.equal(await read("sitemap.xml"), "自定义地图");
  assert.equal(await read("llms.txt"), "自定义索引");
});

test("拒绝把无效站点地址写入元数据，保留上一次成功的输出", async t => {
  const { generate, put, read } = await site(t);
  await generate();
  const previous = await read("index.html");
  for (const value of ["javascript:alert(1)", "https://example.org/docs/", "https://user@example.org"]) {
    await put(".docupress/.config.yaml", "app:\n  siteUrl: " + value + "\n");
    await assert.rejects(generate(), /siteUrl/);
    assert.equal(await read("index.html"), previous);
  }
});

test("导出的 Markdown 使用部署地址，复制保留源链接，代码示例不参与路径转换", async t => {
  const { generate, read, put } = await site(t, "  base: /manual/\n");
  await put("guide/article.md", [
    "---", "title: 示例", "---", "[开始](/start#top) `[示例](/start#top)`",
    "![预览](./demo.png)", "", '<div><a href="/start">文档</a></div>',
    '<script src="/app.js"></script>', "", "~~~md", "[示例](/start#top)", "~~~",
  ].join("\n"));
  await put("start.md", "## 开始 {#top}");
  await generate();
  const source = await read("guide/article.md");
  assert.ok(source.includes("[开始](/manual/start.html#top) `[示例](/start#top)`\n![预览](/manual/guide/demo.png)"));
  assert.ok(source.includes('href="/manual/start.html"'));
  assert.ok(source.includes("~~~md\n[示例](/start#top)\n~~~"));
  assert.ok(!source.includes("app.js"));
  assert.ok((await read("guide/article.html")).includes("[开始](/start#top)"));
});
