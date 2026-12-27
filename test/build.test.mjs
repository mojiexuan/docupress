import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, sep } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { build } from "../dist/esm/index.js";

const image = '<svg xmlns="http://www.w3.org/2000/svg"><circle r="4"/></svg>';
const files = {
  "index.md": "---\ntitle: 首页\nactions:\n  - name: 开始\n    link: /guide/start\n---",
  "what.md": "## 概述 {#intro}",
  "faq/end.md": "## 回答 {#answer}",
  "public/media/icon.svg": image,
  "guide/figure 1.svg": image,
  "guide/start.md": [
    "---",
    "title: 阅读指南",
    "sidebar:",
    "  - name: 导航",
    "    items:",
    "      - { name: 概述, link: /what }",
    "      - { name: 指南, link: /guide/start }",
    "      - { name: 回答, link: /faq/end }",
    "---",
    "## 介绍 {#intro}",
    "",
    "[概述](/what?from=start#intro) [回答](../faq/end.md#answer) [原位](#more) [查询](?tab=2)",
    "",
    "[外部](https://example.org/what.md#intro) ![图标](/media/icon.svg) ![插图](./figure%201.svg)",
    "",
    '<a id="more" data-href="/what" href="/faq/end.md?from=html">更多</a>',
    "",
    "示例：`[概述](/what)`",
    "",
    "```text",
    '<a href="/what">示例</a>',
    "```",
  ].join("\n"),
};

async function fixture(t, options = "") {
  const dir = await mkdtemp(join(tmpdir(), "docupress 示例-"));
  t.after(() => rm(dir, { recursive: true, force: true, maxRetries: 3 }));
  const config = "app:\n  name: 示例站\n  operates:\n    - { name: 概述, link: /what }\n";
  for (const [name, text] of Object.entries({
    ...files,
    ".docupress/.config.yaml": config + options,
  })) {
    const file = join(dir, name);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, text);
  }
  return { dir, dist: join(dir, ".docupress", "dist") };
}

// 只提取指定区域中的链接，避免侧栏和分页的同名目标互相掩盖。
function checkLinks(html, region, ...targets) {
  const sections = html.match(new RegExp("<" + region + "\\b[^>]*>.*?</" + region + ">", "gs"));
  assert.ok(sections, "未找到 " + region);
  const links = Array.from(sections.join("").matchAll(/<(?:a|img|link)\b[^>]*\s(?:href|src)="([^"]+)"/g),
    ([, value]) => value.replace(/^\.\//, ""));
  for (const target of targets) {
    assert.ok(links.includes(target), region + " 缺少链接 " + target + "，实际为 " + links.join(", "));
  }
}

async function checkAssets(html, file, dist, portable, base = "/") {
  const refs = Array.from(html.matchAll(/<(?:link|script)\b[^>]*\s(?:href|src)="([^"]+\.(?:css|js))(?:[?#][^"]*)?"/g),
    ([, ref]) => ref);
  for (const ext of [".css", ".js"]) {
    assert.ok(refs.some(ref => ref.endsWith(ext)), "未引用 " + ext + " 文件");
  }
  if (portable) assert.doesNotMatch(html, /<script\b[^>]*type="module"/);
  const root = pathToFileURL(dist + sep);
  for (const ref of refs) {
    if (!portable) assert.ok(ref.startsWith(base), "缺少站点前缀 " + ref);
    const asset = portable ? new URL(ref, pathToFileURL(file)) : new URL(ref.slice(base.length), root);
    assert.ok(asset.href.startsWith(new URL("assets/", root).href), "资源地址错误 " + ref);
    assert.ok((await stat(asset)).size > 0);
  }
}

for (const mode of ["static", "portable"]) {
  test(mode + " 构建支持跨目录导航、分页和资源引用，保留示例代码", async t => {
    const { dir, dist } = await fixture(t);
    const portable = mode === "portable";
    if (portable) await build(dir, { mode });
    else await build(dir);

    const homeFile = join(dist, "index.html");
    const guideFile = join(dist, "guide/start.html");
    const home = await readFile(homeFile, "utf8");
    const guide = await readFile(guideFile, "utf8");
    const root = portable ? "../" : "/";
    const what = root + "what.html";
    const answer = root + "faq/end.html";
    checkLinks(home, "main", portable ? "guide/start.html" : "/guide/start.html");
    checkLinks(guide, "header", portable ? "../index.html" : "/", what);
    checkLinks(guide, "aside", what, portable ? "start.html" : "/guide/start.html", answer);
    checkLinks(guide, "footer", what, answer);
    checkLinks(guide, "article", what + "?from=start#intro", answer + "#answer",
      "#more", "?tab=2", "https://example.org/what.md#intro", answer + "?from=html",
      root + "media/icon.svg", portable ? "figure%201.svg" : "/guide/figure%201.svg");
    checkLinks(guide, "head", root + "favicon.ico");
    assert.ok(guide.includes("示例站"));
    assert.ok(guide.includes('data-href="/what"'));
    assert.ok(guide.includes("<code>[概述](/what)</code>"));
    const code = guide.match(/<pre\b[^>]*>(.*?)<\/pre>/s)?.[1];
    assert.ok(code?.replace(/<[^>]+>/g, "").replaceAll("&quot;", '"').includes('href="/what"'));

    await checkAssets(home, homeFile, dist, portable);
    await checkAssets(guide, guideFile, dist, portable);
    assert.equal(await readFile(join(dist, "media/icon.svg"), "utf8"), image);
    assert.equal(await readFile(join(dist, "guide/figure 1.svg"), "utf8"), image);
    for (const file of ["what.html", "faq/end.html", "favicon.ico"]) {
      assert.ok((await stat(join(dist, file))).size > 0);
    }
  });
}

test("静态站点支持子目录和无后缀链接", async t => {
  const { dir, dist } = await fixture(t, "  base: /manual/\n  cleanUrls: true\n");
  await build(dir, { mode: "static" });
  const guideFile = join(dist, "guide/start.html");
  const guide = await readFile(guideFile, "utf8");
  checkLinks(guide, "header", "/manual/", "/manual/what");
  checkLinks(guide, "article", "/manual/what?from=start#intro", "/manual/faq/end#answer",
    "/manual/media/icon.svg");
  await checkAssets(guide, guideFile, dist, false, "/manual/");
});

for (const mode of ["static", "portable"]) {
  test(mode + " 按 HTML 属性解析本地图片、响应式候选和带实体的链接", async t => {
    const { dir, dist } = await fixture(t);
    await writeFile(join(dir, "public/media/a&b.svg"), image);
    const requests = [];
    t.mock.method(globalThis, "fetch", async url => {
      requests.push(String(url));
      return new Response(null, { status: 404 });
    });
    const remote = "https://images.example.org/missing.svg?size=2&amp;color=red#logo";
    const data = "data:image/svg+xml,%3Csvg%2F%3E";
    await writeFile(join(dir, "guide/start.md"), [
      "<picture>",
      '<source srcset="/media/a&amp;b.svg 320w,./figure%201.svg 640w">',
      '<img src=/media/a&#x26;b.svg srcset="/media/icon.svg 1x,  /media/a&amp;b.svg?x=2&amp;y=3#logo 2x" ' +
        'data-src="/media/icon.svg" data-srcset="./figure%201.svg, /media/icon.svg 2x">',
      "</picture>",
      "",
      '<link rel="preload" as="image" imagesrcset="' + data + ' 1x, /media/a&amp;b.svg 2x, ' + remote + ' 3x">',
      "",
      '<a href="/what?title=&quot;x&quot;&amp;lang=zh#intro">详情</a>',
      "",
      '<svg><image xlink:href="/media/icon.svg#shape" /></svg>',
      "",
      '<!-- <img src="/in-comment.svg"> -->',
      "",
      '<script data-alt=">" src="/sample.js"><img src="/in-script.svg"></script>',
      "",
      '行内 <textarea><img src="/in-textarea.svg"></textarea> <img src="/media/icon.svg">',
      "",
      '`<img src="/code.svg">`',
    ].join("\n"));
    await build(dir, { mode, base: "/manual/" });

    const page = join(dist, "guide/start.html");
    const html = await readFile(page, "utf8");
    const portable = mode === "portable";
    const root = portable ? "../" : "/manual/";
    const local = root + "media/a%26b.svg";
    const icon = root + "media/icon.svg";
    const figure = (portable ? "./" : root + "guide/") + "figure%201.svg";
    assert.ok(html.includes('srcset="' + local + " 320w," + figure + ' 640w"'));
    assert.ok(html.includes('src="' + local + '" srcset="' + icon + " 1x,  " + local + '?x=2&amp;y=3#logo 2x"'));
    assert.ok(html.includes('data-src="' + icon + '" data-srcset="' + figure + ", " + icon + ' 2x"'));
    assert.ok(html.includes('imagesrcset="' + data + " 1x, " + local + " 2x, " + remote + ' 3x"'));
    assert.ok(html.includes('href="' + root + 'what.html?title=&quot;x&quot;&amp;lang=zh#intro"'));
    assert.ok(html.includes('xlink:href="' + icon + '#shape"'));
    assert.ok(html.includes('<!-- <img src="/in-comment.svg"> -->'));
    assert.ok(html.includes('src="' + root + 'sample.js"><img src="/in-script.svg"></script>'));
    assert.ok(html.includes('<textarea><img src="/in-textarea.svg"></textarea> <img src="' + icon + '">'));
    assert.ok(html.includes('<code>&lt;img src=&quot;/code.svg&quot;&gt;</code>'));
    assert.deepEqual(requests, portable ? ["https://images.example.org/missing.svg?size=2&color=red"] : []);
    const file = portable ? new URL(local, pathToFileURL(page)) : new URL(local.slice(root.length), pathToFileURL(dist + sep));
    assert.equal(await readFile(file, "utf8"), image);
  });
}

test("未传入模式时使用站点配置，显式选项可覆盖配置", async t => {
  const { dir, dist } = await fixture(t, "  mode: portable\n");
  const home = () => readFile(join(dist, "index.html"), "utf8");
  await build(dir);
  checkLinks(await home(), "main", "guide/start.html");
  await build(dir, { mode: "static" });
  checkLinks(await home(), "main", "/guide/start.html");
});

test("嵌套首页、相邻媒体、用户图标和公式字体在移动整个目录后仍可用", async t => {
  const { dir, dist } = await fixture(t);
  await writeFile(join(dir, "guide/index.md"), [
    "[当前目录](./) [回首页](/index.md) [中文](../中文.md#demo)",
    "", "![示例](./图.svg)", "", "$x^2$",
  ].join("\n"));
  await writeFile(join(dir, "中文.md"), "## 中文 {#demo}");
  await writeFile(join(dir, "guide/图.svg"), image);
  await writeFile(join(dir, "public/favicon.ico"), "custom icon");
  await build(dir, { mode: "portable" });
  const html = await readFile(join(dist, "guide/index.html"), "utf8");
  checkLinks(html, "article", "index.html", "../index.html", "../%E4%B8%AD%E6%96%87.html#demo", "%E5%9B%BE.svg");
  assert.equal(await readFile(join(dist, "guide/图.svg"), "utf8"), image);
  assert.equal(await readFile(join(dist, "favicon.ico"), "utf8"), "custom icon");
  const css = await readFile(join(dist, "assets/katex/katex.min.css"), "utf8");
  assert.ok(css.includes("data:font/woff2;base64,") && !css.includes("url(fonts/"));
  assert.ok(!html.includes("WebSocket"));
});

test("构建出错时原有站点保持可读，临时目录被回收", async t => {
  const { dir, dist } = await fixture(t);
  const home = join(dist, "index.html");
  await build(dir);
  const previous = await readFile(home, "utf8");
  await assert.rejects(build(dir, { mode: "wrong" }), /Invalid mode/);
  await assert.rejects(build(dir, { theme: { article() { throw new Error("theme failed"); } } }), /theme failed/);
  assert.equal(await readFile(home, "utf8"), previous);
  const entries = await readdir(join(dir, ".docupress"));
  assert.ok(!entries.some(name => name.startsWith(".build-")));
});
