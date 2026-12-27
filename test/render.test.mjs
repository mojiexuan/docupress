import assert from "node:assert/strict";
import { before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { loadConfig } from "../dist/esm/config/index.js";
import { parse, render } from "../dist/esm/services/index.js";
import { renderMarkdown } from "../dist/esm/services/markdown.js";

const docs = new URL("./docs/", import.meta.url);
const config = loadConfig(fileURLToPath(new URL(".docupress/.config.yaml", docs)));

async function page(name) {
  const input = fileURLToPath(new URL(name + ".md", docs));
  const data = await parse(input, name === "index" ? "/" : "/" + name, config);
  return { data, html: render(data) };
}

// 只报告未命中的模式，避免断言失败时打印整页内联样式和 SVG。
function contains(html, ...patterns) {
  for (const pattern of patterns) {
    assert.ok(pattern.test(html), "页面缺少 " + pattern);
  }
}

test("首页合并站点配置和页面信息，渲染入口、特性及页脚", async () => {
  const { data, html } = await page("index");
  assert.equal(data.url, "/");
  assert.equal(data.title, "DocuPress");
  contains(html,
    /<title>DocuPress<\/title>/,
    /<meta name="description" content="一款SEO友好的博客、文档站点生成器"/,
    /<a [^>]*href="\/started"[^>]*>快速开始<\/a>/,
    /<h2[^>]*>多场景适配<\/h2>/,
    /<footer[^>]*>.*用户协议及隐私政策.*<\/footer>/s,
  );
});

test("文章保留标题、当前侧栏、上下篇链接和页内导航", async () => {
  const { data, html } = await page("started");
  assert.equal(data.pagination.prev.link, "/what");
  assert.equal(data.pagination.next.link, "/publish-maven-central-repo");
  contains(html,
    /<article class="article-content dp-markdown">\s*<h1>快速开始<\/h1>/,
    /<a [^>]*article-container-sidebar-nav-item-text-active[^>]*href="\/started"/,
    /<a [^>]*footer-nav-item[^>]*href="\/what"/,
    /<a [^>]*footer-nav-item[^>]*href="\/publish-maven-central-repo"/,
    /class="article-outline-title">页面导航</,
    /<a [^>]*article-outline-link[^>]*>安装<\/a>/,
    /<a [^>]*header-anchor[^>]*>(?:<span[^>]*>)?安装(?:<\/span>)?<\/a>/,
    /<pre [^>]*class="shiki\b[^"]*"/,
    /fibonacci/,
  );
});

test("并发文章的容器、链接改写、正文目录和侧栏目录互相独立", async () => {
  const [first, second] = await Promise.all(["Alpha", "Beta"].map(title =>
    renderMarkdown([
      "[toc]", "", "::: details 自定义 标题", "## " + title, "",
      '[指南](guide.md) <img src="logo.svg">', "",
      "~~~ts{2}", "const a = 1;", "const b = 2;", "~~~", ":::",
    ].join("\n"), url => `/${title}/${url}`),
  ));
  contains(first.content, /<summary class="custom-container-title">自定义 标题<\/summary>/,
    /href="\/Alpha\/guide\.md"/, /src="\/Alpha\/logo\.svg"/,
    /class="article-outline-link" href="#alpha"/, /class="header-anchor" href="#alpha"/,
    /class="line highlighted"/, /<\/pre>(?:<\/div><\/div>)?\s*<\/details>/);
  if (first.content.includes('class="dp-code"')) {
    contains(first.content, /<div class="dp-code-body"><span class="dp-code-lang">ts<\/span><pre/);
  }
  contains(first.outline, /href="#alpha"/);
  contains(second.content, /href="#beta"/, /href="\/Beta\/guide\.md"/, /src="\/Beta\/logo\.svg"/);
  contains(second.outline, /href="#beta"/);
  assert.doesNotMatch(first.content + first.outline, /Beta/i);
  assert.doesNotMatch(second.content + second.outline, /Alpha/i);
});

test("CommonJS 入口使用同一套页面模板和 Markdown 扩展", async () => {
  const require = createRequire(import.meta.url);
  const cjs = require("../dist/cjs/services/index.cjs");
  const input = fileURLToPath(new URL("what.md", docs));
  const page = await cjs.parse(input, "/what", config);
  contains(cjs.render(page), /<h1>什么是DocuPress？<\/h1>/,
    /class="markdown-alert-title">提示</, /class="custom-container custom-container-details"/);
});

test("CommonJS 与 ESM 使用相同的 ECharts 配色，并允许文章指定颜色", async () => {
  const require = createRequire(import.meta.url);
  const cjs = require("../dist/cjs/services/markdown.cjs");
  const chart = (color = "") => [
    "@chartStart",
    `{ ${color} series: [{ type: 'pie', data: [1, 2] }] }`,
    "@chartEnd",
  ].join("\n");
  for (const render of [renderMarkdown, cjs.renderMarkdown]) {
    contains((await render(chart())).content, /#5470c6/, /#91cc75/);
    contains((await render(chart("color: ['#123456'],"))).content, /#123456/);
  }
});

test("保留 HTML、缩写、自动链接、换行和纯文本邮箱", async () => {
  const { content } = await renderMarkdown(
    "*[HTML]: 超文本标记语言\n\nHTML <kbd>Enter</kbd>\nhttps://example.org\nuser@example.org",
  );
  contains(content, /<abbr title="超文本标记语言">HTML<\/abbr>/,
    /<kbd>Enter<\/kbd><br \/>/, /href="https:\/\/example.org"/);
  assert.doesNotMatch(content, /mailto:/);
});

describe("Markdown 扩展示例", () => {
  let data, html, content;
  before(async () => {
    ({ data, html } = await page("markdown"));
    content = data.content;
  });

  test("页面元数据覆盖站点默认值，末页只保留上一篇", () => {
    assert.equal(data.pagination.prev.link, "/publish-maven-central-repo");
    assert.equal(data.pagination.next, undefined);
    contains(html,
      /<meta name="description" content="DocuPress支持的Markdown扩展语法"/,
      /<meta name="revised" content="2026-02-19"/,
      /<h1>Markdown扩展<\/h1>/,
    );
  });

  test("ApiDoc 渲染参数表、必填标记和两个高亮的 JSON 示例", () => {
    const api = content.match(/<section class="apidoc apidoc-get">.*?<\/section>/s)?.[0];
    assert.ok(api, "缺少获取用户接口");
    contains(api,
      />GET</, />\/api\/users\/\{id\}</,
      /<table class="apidoc-table-content">/,
      /<td>number<\/td>\s*<td class="yes">是<\/td>\s*<td>用户ID<\/td>/,
      /<td>Authorization<\/td>/, /<td>password<\/td>/,
      /<td>用户名<\/td>/, /<td>错误信息<\/td>/,
    );
    const examples = api.match(/<pre class="hljs">.*?<\/pre>/gs) ?? [];
    assert.equal(examples.length, 2);
    contains(examples[0], /class="hljs-attr"/, /张三/);
    contains(examples[1], /class="hljs-attr"/, /用户不存在/);
  });

  test("ECharts 在桌面和移动布局下都输出带数据的 SVG", () => {
    for (const layout of ["chart-pc", "chart-mobile"]) {
      const chart = content.match(new RegExp('<div class="[^"]*' + layout + '[^"]*">\\s*(<svg\\b.*?</svg>)', "s"));
      assert.ok(chart, "缺少图表 " + layout);
      contains(chart[1], /<path\b/, /Search Engine/, /#5470c6/);
    }
  });

  test("Shiki 保留代码行高亮、差异和聚焦标记", () => {
    contains(content,
      /class="line highlighted\b/, /class="line diff add"/,
      /class="line diff remove"/, /class="line focused"/,
    );
  });

  test("自定义容器沿用主题样式，内部仍解析 Markdown", () => {
    for (const type of ["info", "tip", "warning", "danger", "details"]) {
      assert.ok(content.includes('class="custom-container custom-container-' + type + '"'), type);
    }
    contains(content,
      /<summary class="custom-container-title">详情<\/summary>/,
      /<em>内部支持Markdown<\/em>/,
      /class="markdown-alert-title">提示</,
    );
  });

  test("保留行内及块级公式、图片标题、懒加载和尺寸", () => {
    contains(content,
      /class="katex"/, /class="katex-display"/,
      /<figcaption[^>]*>DocuPress<\/figcaption>/,
      /<img [^>]*loading="lazy"/,
      /<img (?=[^>]*width="100")(?=[^>]*height="150")/,
      /<img (?=[^>]*width="100")(?=[^>]*height="100")/,
    );
  });

  test("保留扩展行内语法、属性锚点、列表和脚注", () => {
    contains(content,
      /<h2 [^>]*id="grammar"/, /<ins>十分<\/ins>/, /<mark>十分强大<\/mark>/,
      /H<sub>2<\/sub>O/, /19<sup>th<\/sup>/, /🎉 💯/,
      /<ruby\b/, /class="spoiler"/, /<dl>/, /<dt>术语 1<\/dt>/,
      /<img [^>]*plantuml\.com\/plantuml\/svg\//,
      /<input [^>]*type="checkbox"/, /class="footnote-backref"/,
    );
  });
});

test("正文目录和侧栏复用自定义锚点、重复标题与中文标题的实际 ID", async () => {
  const { content, outline } = await renderMarkdown([
    "[toc]", "", "## 属性锚点 {#grammar}", "", "### 使用方法", "",
    "::: tip", "## 使用方法", ":::",
    "", "### 使用方法 {#grammar}", "", '$<toc{"level":[3]}>', "", "[toc]",
  ].join("\n"));
  const slug = encodeURIComponent("使用方法");
  const ids = ["grammar", slug, slug + "-1", "grammar-1"];
  const links = html => Array.from(html.matchAll(/href="#([^"]*)"/g), match => match[1]);
  const menus = content.match(/<nav\b.*?<\/nav>/gs);
  assert.deepEqual(Array.from(content.matchAll(/<h\d [^>]*id="([^"]+)"/g), match => match[1]), ids);
  assert.deepEqual(links(content.replace(/<nav\b.*?<\/nav>/gs, "")), ids);
  assert.deepEqual(links(outline), ids);
  assert.deepEqual(menus.map(links), [ids, [slug, "grammar-1"], ids]);
});

test("仅转换本地 Markdown 链接、图片和原始 HTML，保留跳转、外链和代码示例", async () => {
  const source = [
    '[文档](../guide.md?x=1&y=2#grammar "安装")',
    "[参考][ref] [跳转](#grammar) [查询](?q=test)",
    "[网站](https://example.org/page.md) [网站](//example.org) [邮件](mailto:test@example.org)",
    "", "::: tip", "![图示](./images/guide.png)", ":::",
    "", '文字 <a href="/raw.md#section">原文</a>',
    "", '<div><img src="/logo.svg" alt="Logo"></div>',
    "", "`[示例](code.md)`", "", "~~~text", '<a href="/code.md">code</a>', "~~~",
    "", "[ref]: /reference.md",
  ].join("\n");
  const targets = new Map([
    ["../guide.md?x=1&y=2#grammar", "../guide.html?x=1&y=2#grammar"],
    ["/reference.md", "../reference.html"],
    ["./images/guide.png", "../assets/guide.png"],
    ["/raw.md#section", "../raw.html#section"],
    ["/logo.svg", "../logo.svg"],
  ]);
  const calls = [];
  const { content } = await renderMarkdown(source, url => {
    calls.push(url);
    return targets.get(url) ?? url;
  });
  assert.deepEqual(calls.sort(), [...targets.keys()].sort());
  contains(content,
    /href="\.\.\/guide\.html\?x=1&amp;y=2#grammar" title="安装"/,
    /href="\.\.\/reference\.html"/, /src="\.\.\/assets\/guide\.png"[^>]*loading="lazy"/,
    /href="\.\.\/raw\.html#section"/, /src="\.\.\/logo\.svg"/,
    /href="#grammar"/, /href="\?q=test"/, /href="https:\/\/example.org\/page.md"/,
    /href="\/\/example.org"/, /href="mailto:test@example.org"/, /<code>\[示例\]\(code.md\)<\/code>/,
  );
  contains((await renderMarkdown("[文档](../guide.md#grammar)")).content, /href="\.\.\/guide\.md#grammar"/);
});
