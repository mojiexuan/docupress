import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { runInNewContext } from "node:vm";
import { SAXParser } from "parse5-sax-parser";
import { defaultTheme, defineTheme, renderTheme, escapeHtml, build } from "../dist/esm/index.js";
import { renderMarkdown } from "../dist/esm/services/markdown.js";

function context(page) {
  return {
    page: { url: "/guide", ...page },
    mode: "static",
    resolveUrl: url => "/docs" + url,
    styles: ["/docs/assets/site.css"],
    scripts: [],
  };
}

const navigation = {
  menu: { label: "菜单" },
  sidebar: [{ name: "文档", items: [{ name: "指南", link: "/guide" }] }],
  outline: { label: "目录" },
  outlineHtml: '<nav><a href="#intro">介绍</a></nav>',
};

test("默认正文完整使用已安装引擎的样式，不重复定义代码和容器样式", async t => {
  const dir = await mkdtemp(join(tmpdir(), "docupress-default-"));
  t.after(() => rm(dir, { recursive: true, force: true, maxRetries: 3 }));
  await writeFile(join(dir, "article.md"), "# 测试\n\n正文");
  await build(dir);
  const dist = join(dir, ".docupress/dist");
  const html = await readFile(join(dist, "article.html"), "utf8");
  const href = html.match(/href="\/(assets\/markdown\.[a-f0-9]+\.css)"/)[1];
  const theme = await readFile(new URL(import.meta.resolve("markdown-it-docu-press/theme.css")), "utf8");
  const full = await readFile(new URL(import.meta.resolve("markdown-it-docu-press/full.css")), "utf8");
  const markdown = await readFile(join(dist, href), "utf8");
  assert.ok(markdown.startsWith(theme));
  assert.equal(markdown.slice(theme.length).trim(), full.replace(/^@import .*$/gm, "").trim());
  assert.doesNotMatch(markdown, /@import/);
  const layout = await readFile(new URL("../dist/theme/article.css", import.meta.url), "utf8");
  assert.doesNotMatch(layout, /\.shiki|\.custom-container|\.apidoc|\.article-content\s+(?:pre|code|p|table)\b/);
  for (const file of ["base", "home", "article"]) {
    const css = await readFile(new URL(`../dist/theme/${file}.css`, import.meta.url), "utf8");
    assert.doesNotMatch(css, /\.(?:markdown-alert|custom-container|dp-container|dp-code|dp-chat|dp-example)\b/);
    assert.doesNotMatch(css, /--dp-(?:marker|accent|tip|warning|danger|important|text|bg)\s*:/);
  }
});

test("桌面和移动导航复用子菜单配置，避开正文 ID 并过滤危险链接", () => {
  const html = renderTheme(context({
    title: "Guide",
    content: '<p id="dp-nav-0">text</p>',
    operates: [
      { name: "写作 & 示例", list: [
        { name: "<安全>", path: "/guide" },
        { name: "链接", link: "/start", blank: true },
        { name: "危险", link: "java\nscript:alert(1)" },
      ] },
      { name: "lang", list: [{ name: "English", path: "/en/", value: "en" }] },
    ],
  }));
  assert.match(html, /aria-label="写作 &amp; 示例" aria-expanded="false" aria-controls="dp-nav-0-1"/);
  assert.match(html, /<details class="mjx-subnav/);
  assert.equal(html.match(/href="\/docs\/guide" aria-current="page">&lt;安全&gt;/g)?.length, 2);
  assert.equal(html.match(/href="\/docs\/start" target="_blank" rel="noopener noreferrer"/g)?.length, 2);
  assert.equal(html.match(/hreflang="en"/g)?.length, 2);
  assert.doesNotMatch(html, /危险|javascript:/i);
  const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), m => m[1]);
  assert.equal(new Set(ids).size, ids.length);
});

test("主题开关同步更新站点框架和引擎正文，兼容禁用本地存储的页面", async () => {
  const script = await readFile(new URL("../dist/theme/client.js", import.meta.url), "utf8");
  let change;
  const toggle = { addEventListener(name, callback) { if (name === "change") change = callback; } };
  const content = { dataset: {} };
  const document = {
    documentElement: { dataset: {} },
    querySelectorAll: selector => selector.includes(".dp-markdown") ? [content] : [toggle],
    querySelector: () => null, getElementById: () => null, addEventListener() {},
  };
  runInNewContext(script, { document, matchMedia: () => ({ matches: false }) });
  assert.equal(document.documentElement.dataset.theme, "Dark");
  assert.equal(content.dataset.theme, "dark");
  toggle.checked = true;
  change();
  assert.equal(document.documentElement.dataset.theme, "Light");
  assert.equal(content.dataset.theme, "light");
});

test("交付的文章样式保留行内公式、正文高度和 960px 起的固定侧栏布局", async () => {
  const css = await readFile(new URL("../dist/theme/article.css", import.meta.url), "utf8");
  assert.doesNotMatch(css, /\.katex-html[^{]*\{[^}]*display:\s*none/);
  const container = css.match(/\.article-container\s*\{([^}]+)\}/)[1];
  assert.doesNotMatch(container, /position:\s*(absolute|fixed)|\bheight:\s*[^;]*vh/);
  const tablet = css.split("(min-width: 960px)")[1].split("(min-width: 1200px)")[0];
  assert.match(tablet, /\.article-container-menu\s*\{[^}]*display:\s*none/);
  const aside = tablet.match(/\.article-container-aside\s*\{([^}]+)\}/)[1];
  assert.match(aside, /top:\s*var\(--jxt-header-height\)/);
  assert.match(aside, /bottom:\s*0/);
  assert.doesNotMatch(aside, /height:\s*100vh/);
});

test("首页和文章共用页头边距，正文限宽，中屏按需展开大纲", async () => {
  const css = name => readFile(new URL("../dist/theme/" + name + ".css", import.meta.url), "utf8");
  const [base, home, article] = await Promise.all(["base", "home", "article"].map(css));
  assert.match(base, /\.mjx-header\s*\{[^}]*padding-inline:\s*var\(--jxt-header-gutter\)/);
  assert.doesNotMatch(home + article, /\.mjx-header\s*\{[^}]*padding/);
  assert.match(home, /var\(--jxt-home-width\)/);
  assert.match(article, /max-width:\s*var\(--jxt-article-width\)/);
  const [compact, wide] = article.split("(min-width: 1200px)");
  assert.match(compact, /\.article-outline-content\[data-open\]\s*\{[^}]*display:\s*block/);
  assert.match(wide, /\.article-outline-content\s*\{[^}]*position:\s*fixed/);
});

test("禁用、无内容或替换为空的导航不留下空面板和无效按钮", async () => {
  const disabled = renderTheme(context({ ...navigation, operates: [], outline: { label: "" } }));
  assert.doesNotMatch(disabled, /dp-more|mjx-header-operate|dp-outline|article-outline-content/);
  assert.match(disabled, /aria-controls="dp-sidebar"/);

  const { outline } = await renderMarkdown("没有标题的文章");
  const empty = renderTheme(context({ ...navigation, sidebar: [], outlineHtml: outline }));
  assert.doesNotMatch(empty, /<menu\b|data-dp-toggle|article-container-aside|article-outline-content/);
  const replaced = renderTheme(context(navigation), { sidebar: () => "", outline: () => "" });
  assert.doesNotMatch(replaced, /<menu\b|data-dp-toggle/);

  const onlyOutline = renderTheme(context({ ...navigation, menu: { label: " " } }));
  assert.doesNotMatch(onlyOutline, /aria-controls="dp-sidebar"/);
  assert.match(onlyOutline, /aria-controls="dp-outline"/);
});

test("保留同名正文锚点，所有按钮和主题开关都指向各自唯一的控件", async () => {
  const ids = ["dp-outline", "dp-outline-1", "dp-sidebar", "dp-more", "theme-switch", "theme-switch-mobile"];
  const { content, outline } = await renderMarkdown(ids.map(id => "## " + id).join("\n\n"));
  const page = context({
    ...navigation, content: content + "<p id='dp&#45;more-1'>保留</p>", outlineHtml: outline,
    operates: [{ name: "theme" }, { name: "theme" }],
  });
  const html = renderTheme(page);
  const tags = [];
  const parser = new SAXParser();
  parser.on("startTag", ({ tagName, attrs }) => {
    tags.push({ tagName, ...Object.fromEntries(attrs.map(({ name, value }) => [name, value])) });
  });
  parser.end(html);
  const withId = tags.filter(tag => tag.id);
  const byId = new Map(withId.map(tag => [tag.id, tag]));
  assert.equal(byId.size, withId.length);
  assert.deepEqual(tags.filter(tag => tag.tagName === "h2" && tag.id).map(tag => tag.id), ids);
  assert.deepEqual(tags.filter(tag => tag.class === "article-outline-link").map(tag => tag.href), ids.map(id => "#" + id));
  const buttons = tags.filter(tag => "data-dp-toggle" in tag);
  assert.deepEqual(buttons.map(tag => byId.get(tag["aria-controls"])?.class),
    ["mjx-header-operate-more-menu", "article-container-aside", "article-outline-content"]);
  const labels = tags.filter(tag => tag.class === "mjx-theme-switch");
  assert.equal(labels.length, 4);
  assert.deepEqual(labels.map(tag => tag.for), tags.filter(tag => tag.type === "checkbox").map(tag => tag.id));
  assert.equal(renderTheme(page), html);

  const custom = renderTheme(page, { sidebar: () => "<aside id='dp-sidebar'>自定义</aside>" });
  const target = custom.match(/<aside id="([^"]+)">自定义/)[1];
  assert.notEqual(target, "dp-sidebar");
  assert.ok(custom.includes('aria-controls="' + target + '"'));
  assert.ok(custom.includes(content));
});

test("复制 MD 沿用正文标题和锚点，模板中的原文不会生成标签或改写链接", async () => {
  const markdown = [
    "# **指南** {#intro}", "", "[继续](next.md?x=1&y=2)", "",
    "`</template><img id='intro' src=\"https://example.org/sample.svg\">`", "",
  ].join("\r\n");
  const { content, outline } = await renderMarkdown(markdown, url => "/docs/" + url);
  for (const title of [undefined, "指南"]) {
    const html = renderTheme(context({ ...navigation, title, content, outlineHtml: outline, markdown }));
    assert.ok(html.includes(content));
    assert.equal(html.match(/<h1\b/g).length, 1);
    assert.match(html, /class="article-outline-link" href="#intro"/);
    assert.match(html, /href="\/docs\/next\.md\?x=1&amp;y=2"/);
    assert.match(html, /<div class="article-heading dp-heading" hidden>\s*<button type="button" class="article-copy-md"/);
    assert.match(html, /<span>复制 MD<\/span>/);

    // 逐字核对浏览器解码实体后的纯文本，包括行尾、反引号与关闭标签。
    const template = html.match(/<template data-dp-markdown>([^<]*)<\/template>/);
    assert.ok(template);
    let text = "";
    const parser = new SAXParser();
    parser.on("text", token => { text += token.text; });
    parser.end(template[0]);
    assert.equal(text, markdown);
  }
  for (const page of [{ url: "/", markdown }, { title: "无源码" }, { markdown: "  \n" }]) {
    assert.doesNotMatch(renderTheme(context(page)), /article-copy-md|data-dp-markdown/);
  }
});

test("无目录时可复制 Markdown，剪贴板受限时回退到只读选区并恢复焦点", async () => {
  const script = await readFile(new URL("../dist/theme/client.js", import.meta.url), "utf8");
  const text = "# 标题\n\n**正文**\n";
  const label = { textContent: "复制 MD" };
  let click, reset, copied, selected, field;
  class HTMLElement {
    focus() { document.activeElement = this; }
  }
  const button = Object.assign(new HTMLElement(), {
    querySelector: () => label,
    addEventListener(name, listener) { if (name === "click") click = listener; },
  });
  const title = { matches: tag => tag === "h1" };
  const heading = {
    hidden: true,
    querySelector: selector => selector.includes("template") ? { content: { textContent: text } } : button,
    prepend(node) { this.title = node; },
    removeAttribute(name) { delete this[name]; },
  };
  const article = {
    firstElementChild: title, nextElementSibling: heading,
    prepend(node) { this.firstElementChild = node; },
  };
  const document = {
    documentElement: { dataset: {} }, activeElement: button,
    querySelectorAll: () => [], querySelector: selector => selector === ".article-content" ? article : null,
    getElementById: () => null, addEventListener() {},
    createElement: () => Object.assign(new HTMLElement(), {
      style: {}, select() { selected = this.value; }, remove() { field = undefined; },
    }),
    body: { append(node) { field = node; } },
    execCommand(name) { return name === "copy" && field.readOnly && selected === text; },
  };
  const navigator = { clipboard: { async writeText(value) { copied = value; } } };
  const window = { clearTimeout() {}, setTimeout(fn) { reset = fn; } };
  runInNewContext(script, { document, window, navigator, HTMLElement, matchMedia: () => ({ matches: true }) });
  assert.equal(article.firstElementChild, heading);
  assert.equal(heading.title, title);
  assert.ok(!heading.hidden);
  await click();
  assert.equal(copied, text);
  assert.equal(selected, undefined);
  assert.equal(label.textContent, "已复制");
  reset();
  assert.equal(label.textContent, "复制 MD");

  navigator.clipboard.writeText = async () => { throw new Error("拒绝访问"); };
  await click();
  assert.equal(selected, text);
  assert.equal(field, undefined);
  assert.equal(document.activeElement, button);
  assert.equal(label.textContent, "已复制");
  delete navigator.clipboard;
  document.execCommand = () => { throw new Error("禁止复制"); };
  await click();
  assert.equal(field, undefined);
  assert.equal(document.activeElement, button);
  assert.equal(label.textContent, "复制失败");
  reset();
  assert.equal(label.textContent, "复制 MD");
});

test("目录指示条跟随阅读位置，支持面板重名、编码标题、隐藏层级和页尾锚点", async () => {
  // 运行实际交付的经典脚本，只模拟视口、标题与目录行的几何信息。
  const script = await readFile(new URL("../dist/theme/client.js", import.meta.url), "utf8");
  const events = {};
  const viewport = {
    innerHeight: 500, scrollY: 0,
    addEventListener(name, handler) { events[name] = handler; },
  };
  const location = { hash: "" };
  let frame, center, lineHeight = 29;
  const ids = ["%E5%AE%89%E8%A3%85", "dp-outline", "hidden", "build", "end"];
  const headings = new Map(ids.map((id, i) => [id, {
    getClientRects: () => [{}],
    getBoundingClientRect: () => ({ top: [180, 420, 620, 1100, 1260][i] - viewport.scrollY }),
  }]));
  const links = ids.map((id, i) => ({
    hash: "#" + id,
    getAttribute(name) { return name === "href" ? this.hash : this[name]; },
    setAttribute(name, value) { this[name] = value; },
    removeAttribute(name) { delete this[name]; },
    getClientRects: () => i === 2 ? [] : [{}],
    getBoundingClientRect() {
      const top = 120 + (i > 2 ? i - 1 : i) * lineHeight;
      return { top, bottom: top + lineHeight, height: lineHeight };
    },
  }));
  const nav = {
    querySelectorAll: () => links,
    getBoundingClientRect: () => ({ top: 120 }),
    style: { setProperty(name, value) { if (name === "--dp-outline-center") center = value; } },
  };
  const panel = {
    querySelector: () => nav,
    getBoundingClientRect: () => ({ top: 72, bottom: 500, height: 428 }),
  };
  const document = {
    documentElement: { dataset: {}, scrollHeight: 1500 },
    querySelectorAll: () => [],
    querySelector: selector => selector === ".article-container-aside" ? null :
      selector === ".article-content" ? { contains: el => el !== panel } :
      { getAttribute: name => name === "aria-controls" ? "dp-outline-1" : null },
    getElementById: id => id === "dp-outline-1" ? panel : headings.get(id),
    addEventListener() {},
  };
  runInNewContext(script, {
    window: viewport, document, location, matchMedia: () => ({ matches: true }),
    getComputedStyle: () => ({ scrollMarginTop: "88px" }),
    ResizeObserver: class { observe() {} },
    requestAnimationFrame(callback) { frame = callback; },
  });

  function check(event, y, expected, position) {
    viewport.scrollY = y;
    events[event]();
    frame();
    assert.deepEqual(links.filter(a => a["aria-current"] === "location").map(a => a.hash), [expected]);
    assert.equal(center, position + "px");
  }
  check("scroll", 0, "#" + ids[0], 14.5);
  check("scroll", 332, "#dp-outline", 43.5);
  check("scroll", 630, "#dp-outline", 43.5);
  check("scroll", 1000, "#end", 101.5);
  location.hash = "#build";
  check("hashchange", 1000, "#build", 72.5);
  lineHeight = 32;
  check("resize", 1000, "#build", 80);
  check("scroll", 0, "#" + ids[0], 16);
});

test("主题可复用默认布局和文章组件，局部覆盖不影响其他页面", () => {
  const ctx = context({ ...navigation, title: "指南", content: "<p>正文</p>" });
  const original = renderTheme(ctx);
  const custom = defineTheme({
    header: ({ page }) => "<header>" + escapeHtml(page.title) + "</header>",
    article: (context, theme) => "<section>" + defaultTheme.article(context, theme) + "</section>",
    sidebar: () => "<aside>自定义目录</aside>",
  });
  const html = renderTheme(ctx, custom);
  assert.match(html, /<header>指南<\/header>/);
  assert.match(html, /<section><div class="article-container">\s*<aside>自定义目录<\/aside>/);
  assert.match(html, /<h1>指南<\/h1>\s*<p>正文<\/p>/);
  assert.ok(!html.includes("article-container-aside"));
  assert.ok(!html.includes('aria-controls="dp-sidebar"'));
  assert.ok(original.includes("article-container-aside"));
  assert.equal(renderTheme(ctx), original);
  const home = renderTheme(context({ url: "/" }), { home: () => "<h1>起点</h1>" });
  assert.match(home, /<main class="mjx-main"><h1>起点<\/h1><\/main>/);
});

test("页面变量与链接属性经过转义，正文和大纲保留已渲染的 HTML", () => {
  assert.equal(escapeHtml("<'&\">"), "&lt;&#39;&amp;&quot;&gt;");
  const html = renderTheme(context({
    name: "A & B",
    title: "<图文>",
    description: '" onload="bad',
    operates: [
      { name: "A & B", link: "/a?b=1&c=2", blank: true },
      { name: "不安全链接", link: "JaVa\nScript:alert(1)" },
    ],
    content: "<p>保留 <em>强调</em></p>",
    outline: { label: "目录" },
    outlineHtml: '<nav><a href="#a">第一节</a></nav>',
  }));
  assert.match(html, /<title>&lt;图文&gt; · A &amp; B<\/title>/);
  assert.match(html, /<h1>&lt;图文&gt;<\/h1>/);
  assert.ok(html.includes('content="&quot; onload=&quot;bad"'));
  assert.ok(html.includes('href="/docs/a?b=1&amp;c=2"'));
  assert.ok(html.includes('href="/docs/assets/site.css"'));
  assert.ok(!html.includes("alert(1)"));
  assert.ok(html.includes("<p>保留 <em>强调</em></p>"));
  assert.ok(html.includes('<nav><a href="#a">第一节</a></nav>'));
});

test("便携构建同时加载主题组件、站点样式文件和程序传入的样式", async t => {
  const dir = await mkdtemp(join(tmpdir(), "docupress-theme-"));
  t.after(() => rm(dir, { recursive: true, force: true, maxRetries: 3 }));
  const config = join(dir, ".docupress");
  await mkdir(config);
  await writeFile(join(dir, "index.md"), "---\ntitle: 自定义 & 主题\n---\n\n首页正文");
  await writeFile(join(config, "theme.css"), ".brand { --from-file: 1; }");

  await build(dir, {
    mode: "portable",
    theme: defineTheme({
      header: ({ mode, page }) => '<header class="brand">' + mode + " · " + escapeHtml(page.title) + "</header>",
    }),
    css: ".brand { --from-options: 2; }",
  });

  const page = join(config, "dist", "index.html");
  const html = await readFile(page, "utf8");
  assert.match(html, /class="index-content-container dp-markdown"><p>首页正文<\/p>/);
  assert.ok(html.includes('<header class="brand">portable · 自定义 &amp; 主题</header>'));
  assert.ok(!html.includes("--from-file") && !html.includes("--from-options"));

  // 仅读取页面实际引用的外部样式，未引用的构建产物不能使本测试通过。
  const styles = [];
  for (const [, href] of html.matchAll(/<link\b[^>]*\bhref="([^"]+\.css)(?:[?#][^"]*)?"/g)) {
    assert.match(href, /^(?:\.\/)?assets\//);
    styles.push(await readFile(new URL(href, pathToFileURL(page)), "utf8"));
  }
  const css = styles.join("\n");
  assert.ok(css.includes(".dp-markdown"));
  assert.ok(css.indexOf("--dp-heading") >= 0 && css.indexOf("--dp-heading") < css.indexOf("--from-file"));
  assert.ok(/--from-file:\s*1/.test(css), "缺少 .docupress/theme.css");
  assert.ok(/--from-options:\s*2/.test(css), "缺少 build 的 css 选项");
});
