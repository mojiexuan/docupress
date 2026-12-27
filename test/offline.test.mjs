import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, sep } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { build } from "../dist/esm/index.js";

const poster = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);
const svg = size => '<svg xmlns="http://www.w3.org/2000/svg"><title>' + size + '</title>' +
  '<circle id="first" r="4"/><circle id="second" r="2"/></svg>';

async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), "docupress-offline-"));
  t.after(() => rm(dir, { recursive: true, force: true, maxRetries: 3 }));
  const requests = [];
  const server = createServer((req, res) => {
    requests.push(req.url);
    const url = new URL(req.url, "http://127.0.0.1");
    if (url.pathname === "/missing.svg") return res.writeHead(404).end();
    if (url.pathname === "/login.svg") return res.writeHead(200, { "Content-Type": "text/html" }).end("<html>登录</html>");
    if (url.pathname === "/disconnect.svg") return req.socket.destroy();
    if (url.pathname === "/poster.png") return res.writeHead(200, { "Content-Type": "image/png" }).end(poster);
    res.writeHead(200, { "Content-Type": "image/svg+xml; charset=utf-8" });
    res.end(svg(url.searchParams.get("size") ?? "diagram"));
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise(resolve => server.close(resolve)));
  return {
    dir, dist: join(dir, ".docupress", "dist"), requests,
    origin: "http://127.0.0.1:" + server.address().port,
  };
}

function attr(html, tag, name) {
  const element = html.match(new RegExp("<" + tag + "\\b[^>]*>"))?.[0];
  const value = element?.match(new RegExp("\\s" + name + "=[\"']([^\"']+)[\"']"))?.[1];
  assert.ok(value, "缺少 " + tag + " 的 " + name + " 属性");
  return value;
}

async function article(file) {
  const html = await readFile(file, "utf8");
  const body = html.match(/<article\b.*?<\/article>/s);
  assert.ok(body, "未找到文章正文 " + file);
  return body[0];
}

test("便携构建跨页复用外部图片，保留查询语义和 SVG 片段", async t => {
  const { dir, dist, origin, requests } = await fixture(t);
  const sprite = origin + "/sprite.svg?size=1&theme=dark";
  const escaped = sprite.replace("&", "&amp;");
  await mkdir(join(dir, "guide/deep"), { recursive: true });
  await writeFile(join(dir, "intro.md"), "![图标](" + sprite + "#first)");
  await writeFile(join(dir, "guide/deep/start.md"), [
    "<picture>",
    '<source srcset="' + escaped + '#first 1x, ' + origin + '/sprite.svg?size=2 2x">',
    '<img src="' + escaped + '#second" srcset="' + origin + '/sprite.svg?size=3 320w, ' + origin + '/plantuml/svg/abc 640w">',
    "</picture>",
    "",
    '<video poster="' + origin + '/poster.png"></video>',
    "",
    "[查看原图](" + origin + "/link.svg)",
    "",
    "```text",
    '<img src="' + origin + '/example.svg">',
    "```",
  ].join("\n"));
  await build(dir, { mode: "portable" });
  assert.deepEqual(requests.sort(), [
    "/sprite.svg?size=1&theme=dark", "/sprite.svg?size=2", "/sprite.svg?size=3", "/plantuml/svg/abc", "/poster.png",
  ].sort());

  // 按浏览器 file: URL 规则解析，核对实际落盘内容，不依赖具体的文件命名算法。
  async function check(file, src, expected, hash = "") {
    assert.doesNotMatch(src, /^([a-z]+:|[\\/])/i);
    const url = new URL(src, pathToFileURL(file));
    assert.ok(url.href.startsWith(pathToFileURL(dist + sep).href));
    assert.equal(url.hash, hash);
    assert.deepEqual(await readFile(url), Buffer.from(expected));
    return url.pathname;
  }
  const intro = join(dist, "intro.html");
  const start = join(dist, "guide/deep/start.html");
  const first = await check(intro, attr(await article(intro), "img", "src"), svg("1"), "#first");
  const html = await article(start);
  assert.equal(await check(start, attr(html, "img", "src"), svg("1"), "#second"), first);
  await check(start, attr(html, "video", "poster"), poster);
  const candidates = tag => attr(html, tag, "srcset").split(",").map(s => s.trim().split(/\s+/));
  const source = candidates("source");
  const image = candidates("img");
  assert.deepEqual(source.map(item => item[1]), ["1x", "2x"]);
  assert.deepEqual(image.map(item => item[1]), ["320w", "640w"]);
  assert.equal(await check(start, source[0][0], svg("1"), "#first"), first);
  await check(start, source[1][0], svg("2"));
  await check(start, image[0][0], svg("3"));
  assert.match(await check(start, image[1][0], svg("diagram")), /\.svg$/);
  assert.ok(html.includes('href="' + origin + '/link.svg"'));
  assert.ok(html.match(/<pre\b.*?<\/pre>/s)?.[0].includes(origin + "/example.svg"));
});

test("再次构建从本地缓存恢复图片，无需重新访问图片服务", async t => {
  const { dir, dist, origin, requests } = await fixture(t);
  await writeFile(join(dir, "intro.md"), "![图表](" + origin + "/plantuml/svg/abc)");
  await build(dir, { mode: "portable" });
  await rm(dist, { recursive: true });
  await build(dir, { mode: "portable" });
  assert.deepEqual(requests, ["/plantuml/svg/abc"]);
  const page = join(dist, "intro.html");
  const src = attr(await article(page), "img", "src");
  assert.equal(await readFile(new URL(src, pathToFileURL(page)), "utf8"), svg("diagram"));
});

test("真正的 PlantUML 渲染结果和主题中的远程图标都转为相对路径", async t => {
  const { dir, dist } = await fixture(t);
  const urls = [];
  t.mock.method(globalThis, "fetch", async input => {
    const url = new URL(input);
    urls.push(url);
    return new Response(svg("offline"), { headers: { "Content-Type": "image/svg+xml" } });
  });
  await mkdir(join(dir, ".docupress"));
  await writeFile(join(dir, ".docupress/.config.yaml"), "app:\n  mode: portable\n  favicon: //cdn.example.org/icon.svg\n");
  await writeFile(join(dir, "guide.md"), [
    "@startuml", "Bob -> Alice : hello", "@enduml", "",
    '<script>const sample = \'<img src="https://invalid.example.org/test">\'</script>',
  ].join("\n"));
  await build(dir);
  const html = await readFile(join(dist, "guide.html"), "utf8");
  assert.equal(urls.length, 2);
  assert.ok(urls.some(url => url.href === "https://cdn.example.org/icon.svg"));
  assert.ok(urls.some(url => url.pathname.startsWith("/plantuml/svg/")));
  assert.ok(!html.includes("cdn.example.org") && !html.includes("plantuml.com"));
  assert.ok(html.includes("https://invalid.example.org/test"));
  const diagram = attr(await article(join(dist, "guide.html")), "img", "src");
  assert.match(diagram, /^\.\/assets\/images\/.+\.svg$/);
  assert.equal(await readFile(join(dist, diagram), "utf8"), svg("offline"));
});

test("默认静态构建保留远端图片地址且不发请求", async t => {
  const { dir, dist, origin, requests } = await fixture(t);
  const url = origin + "/sprite.svg?size=2#first";
  await writeFile(join(dir, "intro.md"), "![远端图片](" + url + ")");
  await build(dir);
  assert.equal(attr(await article(join(dist, "intro.html")), "img", "src"), url);
  assert.deepEqual(requests, []);
});

for (const [name, path] of [
  ["HTTP 404", "/missing.svg"],
  ["HTML 登录页", "/login.svg"],
  ["连接中断", "/disconnect.svg"],
]) {
  test("便携构建遇到" + name + "时保留原图地址、查询参数和片段", async t => {
    const { dir, dist, origin, requests } = await fixture(t);
    const request = path + "?size=2&theme=dark";
    const url = origin + request + "#first";
    await writeFile(join(dir, "intro.md"), "![原图说明](" + url + ")");
    await build(dir, { mode: "portable" });
    assert.ok(requests.includes(request), "应尝试下载原图");
    const html = await article(join(dist, "intro.html"));
    assert.equal(attr(html, "img", "src").replaceAll("&amp;", "&"), url);
    assert.equal(attr(html, "img", "alt"), "原图说明");
    assert.ok(!(await readdir(join(dist, "assets"))).includes("missing-image.svg"));
  });
}

test("便携构建只保留失败的外链，同页其余图片和 srcset 候选仍可离线打开", async t => {
  const { dir, dist, origin } = await fixture(t);
  const missing = origin + "/missing.svg?size=1#first";
  const valid = origin + "/sprite.svg?size=2#second";
  await writeFile(join(dir, "intro.md"), [
    '<picture><source srcset="' + missing + ' 1x, ' + valid + ' 2x">',
    '<img alt="备用图" src="' + missing + '"></picture>',
    "",
    "![可用图片](" + valid + ")",
  ].join("\n"));
  await build(dir, { mode: "portable" });
  const page = join(dist, "intro.html");
  const html = await article(page);
  const images = html.match(/<img\b[^>]*>/g);
  assert.equal(images.length, 2);
  assert.equal(attr(images[0], "img", "src"), missing);
  const local = attr(images[1], "img", "src");
  assert.doesNotMatch(local, /^([a-z]+:|[\\/])/i);
  assert.equal(attr(html, "source", "srcset"), missing + " 1x, " + local + " 2x");
  const url = new URL(local, pathToFileURL(page));
  assert.equal(url.hash, "#second");
  assert.equal(await readFile(url, "utf8"), svg("2"));
  assert.equal((await readdir(join(dist, "assets/images"))).length, 1);
});
