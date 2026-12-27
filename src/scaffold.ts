import { cpSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const { name, version, engines } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

function projectName(directory: string) {
  const slug = basename(directory).toLowerCase().replace(/[^a-z0-9]+/g, "-")
    .slice(0, 214).replace(/^-+|-+$/g, "");
  return !slug || slug === name ? "docupress-site" : slug;
}

/** 只创建文件。已经存在的项目绝不清空或合并。 */
export function scaffold(directory: string) {
  if (!directory.trim()) throw new Error("请指定项目目录。");
  const target = resolve(directory);
  const stat = lstatSync(target, { throwIfNoEntry: false });
  if (stat && (!stat.isDirectory() || readdirSync(target).length)) {
    throw new Error("请使用空目录，未改动已有文件 " + target);
  }
  const manifest = {
    name: projectName(target),
    private: true,
    version: "1.0.0",
    type: "module",
    engines,
    scripts: {
      dev: "docupress dev docs",
      start: "docupress dev docs",
      build: "docupress build docs",
      "build:portable": "docupress build docs --mode portable",
      preview: "docupress preview docs",
    },
    devDependencies: { [name]: "^" + version },
  };
  mkdirSync(target, { recursive: true });
  const template = join(root, "template");
  for (const name of readdirSync(template)) {
    cpSync(join(template, name), join(target, name), { recursive: true, force: false, errorOnExist: true });
  }
  writeFileSync(join(target, "package.json"), JSON.stringify(manifest, null, 2) + "\n", { flag: "wx" });
  writeFileSync(join(target, ".gitignore"),
    "node_modules/\ndocs/.docupress/dist/\ndocs/.docupress/cache/\ndocs/.docupress/.build-*/\n", { flag: "wx" });
  return target;
}
