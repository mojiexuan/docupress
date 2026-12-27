import assert from "node:assert/strict";
import { test } from "node:test";
import { SAXParser } from "parse5-sax-parser";
import { renderTheme } from "../dist/esm/index.js";

function render(page, mode = "static", theme) {
  return renderTheme({
    page: { url: "/guide", ...page },
    mode, resolveUrl: url => "/docs" + url, styles: [], scripts: [],
  }, theme);
}

function schema(html) {
  const scripts = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)];
  assert.equal(scripts.length, 1);
  return JSON.parse(scripts[0][1]);
}

const links = {
  canonicalUrl: "https://example.org/docs/guide.html",
  markdownUrl: "https://example.org/docs/guide.md",
  llmsUrl: "https://example.org/docs/llms.txt",
};

test("文章使用解析后的标题和最终部署地址，分享摘要与结构化数据一致", () => {
  const html = render({
    ...links, name: "A & B", documentTitle: "使用指南", description: "安装 & 部署",
    lang: "en-US", modified: "2026-02-19", content: "<h1>使用指南</h1>",
  });
  assert.match(html, /<html lang="en-US"/);
  assert.match(html, /<title>使用指南 · A &amp; B<\/title>/);
  assert.equal(html.match(/<h1>/g).length, 1);
  assert.ok(html.includes(`<link rel="canonical" href="${links.canonicalUrl}">`));
  assert.ok(html.includes(`<link rel="alternate" type="text/markdown" href="${links.markdownUrl}">`));
  assert.ok(html.includes(`<link rel="describedby" type="text/plain" href="${links.llmsUrl}">`));
  assert.ok(html.includes(`<meta property="og:url" content="${links.canonicalUrl}">`));
  assert.match(html, /property="og:type" content="article"/);
  assert.match(html, /property="og:locale" content="en_US"/);
  assert.match(html, /property="article:modified_time" content="2026-02-19"/);
  assert.match(html, /name="twitter:card" content="summary"/);
  assert.match(html, /name="twitter:title" content="使用指南 · A &amp; B"/);
  assert.match(html, /property="og:description" content="安装 &amp; 部署"/);
  assert.match(html, /name="twitter:description" content="安装 &amp; 部署"/);
  assert.deepEqual(schema(html), {
    "@context": "https://schema.org", "@type": "TechArticle", headline: "使用指南",
    isPartOf: { "@type": "WebSite", name: "A & B" }, description: "安装 & 部署",
    inLanguage: "en-US", url: links.canonicalUrl, dateModified: "2026-02-19",
  });
});

test("首页优先使用站名，无域名可用站点路径，构建时间不会成为修改日期", () => {
  const html = render({
    url: "/", name: "手册", title: "首页", time: "2026-01-01",
    markdownUrl: "/docs/index.md", llmsUrl: "/docs/llms.txt",
  });
  assert.match(html, /<title>手册<\/title>/);
  assert.match(html, /property="og:type" content="website"/);
  assert.match(html, /type="text\/markdown" href="\/docs\/index.md"/);
  assert.match(html, /type="text\/plain" href="\/docs\/llms.txt"/);
  assert.doesNotMatch(html, /canonical|og:url|modified_time/);
  assert.deepEqual(schema(html), {
    "@context": "https://schema.org", "@type": "WebSite", name: "手册", inLanguage: "zh-CN",
  });
  for (const page of [{ title: "手册" }, { name: "手册" }, { name: "手册", title: "手册" }]) {
    assert.match(render(page), /<title>手册<\/title>/);
  }
});

test("禁止收录和便携页不发布线上地址，自定义 head 仍可完全替换默认内容", () => {
  const excluded = render({ ...links, noindex: true });
  assert.match(excluded, /name="robots" content="noindex"/);
  for (const html of [excluded, render(links, "portable")]) {
    assert.doesNotMatch(html, /canonical|alternate|describedby|og:url|example\.org/);
  }
  const custom = render({ ...links, lang: "fr" }, "static", { head: () => "<title>自定义</title>" });
  assert.match(custom, /<html lang="fr"/);
  assert.match(custom, /<head>\s*<title>自定义<\/title>\s*<\/head>/);
});

test("元数据不会闭合 script 或注入标签和属性，JSON 保留原文", () => {
  const payload = '"</ScRiPt><script src="bad"></script><img onerror="bad"> & 中文';
  const html = render({
    documentTitle: payload, description: payload, lang: 'en" onload="bad',
    canonicalUrl: "javascript:bad", markdownUrl: "data:text/plain,bad", llmsUrl: "//bad",
  });
  const tags = [];
  const parser = new SAXParser();
  parser.on("startTag", ({ tagName, attrs }) => {
    tags.push(tagName);
    assert.ok(!attrs.some(({ name }) => name.startsWith("on")));
  });
  parser.end(html.split("<body>")[0]);
  assert.equal(tags.filter(tag => tag === "script").length, 1);
  assert.ok(!tags.includes("img"));
  assert.doesNotMatch(html, /canonical|alternate|describedby|og:url/);
  assert.equal(schema(html).headline, payload);
  assert.equal(schema(html).description, payload);
});
