import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { WebSocket } from "ws";

const cli = fileURLToPath(new URL("../dist/esm/cli.js", import.meta.url));
const host = "127.0.0.1";

async function withServer(t, command, run, { config = "", files = {}, portable = false } = {}) {
  const dir = await mkdtemp(join(tmpdir(), "docupress-cli-"));
  t.after(() => rm(dir, { recursive: true, force: true, maxRetries: 3 }));
  await mkdir(join(dir, ".docupress"));
  await writeFile(join(dir, "index.md"), "---\ntitle: 首页\nactions:\n  - { name: 阅读, link: /guide }\n---");
  await writeFile(join(dir, "guide.md"), "修改前的正文");
  for (const [name, content] of Object.entries(files)) {
    const path = join(dir, name);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, content);
  }

  // 先让系统分配临时端口，避免占用开发者的默认端口。
  const probe = createServer();
  probe.listen(0, host);
  await once(probe, "listening");
  const { port } = probe.address();
  await new Promise(resolve => probe.close(resolve));
  await writeFile(join(dir, ".docupress/.config.yaml"), "app:\n  host: " + host + "\n  port: " + port + "\n" + config);
  if (command === "preview") {
    await promisify(execFile)(process.execPath, [cli, "build", dir, ...(portable ? ["--mode", "portable"] : [])],
      { timeout: 20000, windowsHide: true });
  }

  const child = spawn(process.execPath, [cli, command, dir], { windowsHide: true });
  const closed = new Promise(resolve => child.once("close", resolve));
  let logs = "";
  let timeout;
  try {
    await new Promise((resolve, reject) => {
      child.once("error", reject);
      child.once("close", () => reject(new Error(command + " 提前退出\n" + logs)));
      child.stderr.on("data", chunk => { logs += chunk; });
      child.stdout.on("data", chunk => {
        logs += chunk;
        if (logs.includes("server running at http://localhost:" + port)) resolve();
      });
      timeout = setTimeout(() => reject(new Error(command + " 启动超时\n" + logs)), 15000);
    });
    const origin = "http://" + host + ":" + port;
    async function get(path, status = 200) {
      const response = await fetch(origin + path, { signal: AbortSignal.timeout(5000) });
      assert.equal(response.status, status, path);
      return response.text();
    }
    await run({ dir, get, origin });
  } finally {
    clearTimeout(timeout);
    child.kill();
    await closed;
  }
}

test("CLI 预览直接提供已构建的便携站点", async t => {
  await withServer(t, "preview", async ({ get }) => {
    assert.match(await get("/"), /href="(?:\.\/)?guide\.html"/);
    assert.ok((await get("/guide.html")).includes("修改前的正文"));
  }, { portable: true });
});

for (const command of ["preview", "dev"]) {
  test(command + " 支持中文部署前缀和编码路径，找不到页面时返回 404", async t => {
    const base = "/手册/";
    await withServer(t, command, async ({ get, origin }) => {
      assert.match(await get(base), /首页/);
      assert.match(await get(base + "guide.html"), /修改前的正文/);
      assert.match(await get(base + "guide"), /修改前的正文/);
      assert.match(await get(base + "guide/"), /子目录首页/);
      assert.match(await get(base + "C%2B%2B.html?tab=1"), /加号文章/);
      assert.match(await get(base + "C++"), /加号文章/);
      assert.match(await get(base + "C%23.html"), /井号文章/);
      const doc = await fetch(origin + base + "C%23.md");
      assert.match(doc.headers.get("content-type"), /text\/markdown; charset=utf-8/i);
      assert.match(await doc.text(), /井号文章/);
      assert.ok((await get(base + "llms.txt")).includes("C%23.md"));
      assert.match(await get(base + "guide/中文%20示例"), /中文和空格/);
      assert.equal(await get(base + "a%26b.txt?v=2"), "公共资源");
      assert.equal(await get(base + "%2520.txt"), "字面百分号");
      assert.equal(await get(base + ".well-known/test.txt"), "已知地址");
      for (const path of ["missing", "没有此页.html", "C%252B%252B.html", "missing.svg", "%2Ehidden"]) {
        assert.doesNotMatch(await get(base + path, 404), /首页/);
      }
      await get(base + "broken%ZZ", 400);
    }, {
      config: "  base: " + base + "\n  cleanUrls: true\n",
      files: {
        "guide/index.md": "子目录首页",
        "C++.md": "加号文章",
        "C#.md": "井号文章",
        "guide/中文 示例.md": "中文和空格",
        "public/a&b.txt": "公共资源",
        "public/%20.txt": "字面百分号",
        "public/.well-known/test.txt": "已知地址",
        "public/.hidden": "隐藏资源",
      },
    });
  });
}

test("开发服务按需刷新文章，支持配置、主题和公共资源热更新", async t => {
  await withServer(t, "dev", async ({ dir, get, origin }) => {
    assert.ok((await get("/guide.html")).includes("修改前的正文"));
    const home = join(dir, ".docupress/dist/index.html");
    const before = await stat(home);
    const socket = new WebSocket(origin.replace("http:", "ws:"));
    try {
      await once(socket, "open", { signal: AbortSignal.timeout(5000) });
      const [[message]] = await Promise.all([
        once(socket, "message", { signal: AbortSignal.timeout(10000) }),
        writeFile(join(dir, "guide.md"), "修改后的正文"),
      ]);
      assert.equal(JSON.parse(message.toString()).type, "reload");
      assert.ok((await get("/guide.html")).includes("修改后的正文"));
      assert.equal((await stat(home)).mtimeMs, before.mtimeMs);
      assert.ok((await get("/guide.md")).includes("修改后的正文"));
      assert.ok((await get("/llms.txt")).includes("修改后的正文"));

      async function update(path, text) {
        const next = once(socket, "message", { signal: AbortSignal.timeout(10000) });
        await writeFile(join(dir, path), text);
        const [event] = await next;
        assert.equal(JSON.parse(event.toString()).type, "reload");
      }
      await update("guide.md", "---\nnoindex: true\n---\n仅可浏览");
      await get("/guide.md", 404);
      assert.doesNotMatch(await get("/llms.txt"), /guide\.md/);
      assert.match(await get("/guide.html"), /name="robots" content="noindex"/);
      await update(".docupress/.config.yaml", "app:\n  name: 更新站点\n");
      assert.ok((await get("/")).includes("<title>更新站点</title>"));
      await update(".docupress/theme.css", "body { color: teal; }");
      assert.match(await get("/guide.html"), /href="\/assets\/custom\.[^"]+\.css"/);
      await mkdir(join(dir, "public"));
      await update("public/hello.txt", "hello");
      assert.equal(await get("/hello.txt"), "hello");
      await update(".docupress/.config.yaml", "app:\n  base: /" + encodeURIComponent("手册") + "/\n");
      assert.equal(await get("/手册/hello.txt"), "hello");
    } finally {
      socket.terminate();
    }
  });
});
