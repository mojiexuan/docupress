#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { scaffold } from "./scaffold.js";
import { getErrorMessage } from "./utils/error.utils.js";

async function projectDirectory() {
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await prompt.question("项目目录 (my-docs) ");
    return answer.trim() || "my-docs";
  } finally {
    prompt.close();
  }
}

function install(cwd: string) {
  // npm create 提供的 npm-cli.js 路径无需经过 shell，项目目录只用作 cwd。
  const cli = [process.env.npm_execpath, join(dirname(process.execPath), "node_modules/npm/bin/npm-cli.js")]
    .find(path => path && /[/\\]npm-cli\.js$/i.test(path) && existsSync(path));
  const args = ["install", "--include=dev", "--include=optional"];
  const result = cli
    ? spawnSync(process.execPath, [cli, ...args], { cwd, stdio: "inherit" })
    : spawnSync("npm install --include=dev --include=optional", { cwd, stdio: "inherit", shell: true });
  if (result.error || result.status !== 0) {
    throw new Error("项目文件已保留。请进入 " + cwd + " 后运行 npm install --include=dev --include=optional 重试。");
  }
}

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { help: { type: "boolean", short: "h" } },
  });
  if (values.help) {
    console.log("npm create docu@latest [项目目录]");
    return;
  }
  if (positionals.length > 1) throw new Error("请只指定一个项目目录，带空格的路径请用引号括起。");
  const directory = positionals[0] ?? await projectDirectory();
  const target = scaffold(directory);
  console.log("正在安装 DocuPress…");
  install(target);
  console.log("已创建项目 " + target);
  console.log("将 Markdown 文件放进 docs/ 后，在项目目录运行 npm run build。");
  console.log("静态站点将生成到 docs/.docupress/dist/。需要双击打开时运行 npm run build:portable。");
}

main().catch(error => {
  console.error(getErrorMessage(error));
  process.exitCode = 1;
});
