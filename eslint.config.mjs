import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import json from "@eslint/json";
import markdown from "@eslint/markdown";
import css from "@eslint/css";
import { defineConfig } from "eslint/config";

export default defineConfig([
  { ignores: ["dist/**", "test/docs/.docupress/dist/**", "docs/.docupress/{dist,cache,preview}/**", "docs/public/playground.js"] },
  { files: ["**/*.{js,mjs,cjs,ts}"], plugins: { js }, extends: ["js/recommended"] },
  { files: ["**/*.{js,mjs,cjs,ts}"], ignores: ["src/client.ts", "docs/.docupress/playground.js"], languageOptions: { globals: globals.node } },
  { files: ["src/client.ts", "docs/.docupress/playground.js"], languageOptions: { globals: globals.browser } },
  tseslint.configs.recommended,
  { files: ["**/*.json"], plugins: { json }, language: "json/json", extends: ["json/recommended"] },
  { files: ["**/*.jsonc"], plugins: { json }, language: "json/jsonc", extends: ["json/recommended"] },
  { files: ["**/*.json5"], plugins: { json }, language: "json/json5", extends: ["json/recommended"] },
  { files: ["**/*.md"], plugins: { markdown }, language: "markdown/gfm", extends: ["markdown/recommended"] },
  {
    // 这些教程直接渲染扩展语法。GFM 检查器会把 [!tip]、[TOC]、接口参数和图表数组当成链接。
    files: ["docs/{markdown,what,writing/apidoc,writing/diagrams}.md"],
    rules: { "markdown/no-missing-label-refs": "off" },
  },
  {
    files: ["**/*.css"],
    plugins: { css },
    language: "css/css",
    extends: ["css/recommended"],
    rules: {
      // 构建时合并样式表，变量可能来自其他文件或高亮器的行内样式。
      "css/no-invalid-properties": ["error", { allowUnknownVariables: true }],
      "css/use-baseline": ["error", {
        allowProperties: ["scrollbar-color"],
        allowPropertyValues: { "background-clip": ["text"] },
      }],
    },
  },
  {
    files: ["src/views/css/{article,code}.css"],
    // 文章主题需要覆盖图表和语法高亮生成的行内样式。
    rules: { "css/no-important": "off" },
  },
]);
