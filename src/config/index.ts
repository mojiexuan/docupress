import { readFileSync, existsSync } from "node:fs";
import { parse } from "yaml";
import type { Config } from "../types/site.js";
import { getNowDate } from "../utils/time.utils.js";

// 默认配置
const defaultConfig: Config = {
  app: {
    name: "DocuPress",
    lang: "zh-CN",
    favicon: "/favicon.ico",
    description: "一个SEO友好的博客、文档及知识库管理工具",
    slogan: "代码󠇗笔󠆐墨󠅱 心若󠇗星󠆅河󠅼 创意󠇘通󠆭灵󠆙",
    keywords:
      "DocuPress、Markdown、静态站点、博客、文档、SEO、知识库",
    author: "陈佳宝, mail@chenjiabao.com",
    host: "0.0.0.0",
    port: 3000,
    public: "/public",
    docs: "/docs",
    operates: [
      {
        name: "首页",
        link: "/",
      },
      {
        name: "lang",
        list: [
          {
            name: "中文",
            value: "zh-CN",
          },
          {
            name: "English",
            value: "en-US",
          },
        ],
      },
      {
        name: "theme",
      },
      {
        name: "github",
        link: "https://github.com/mojiexuan/docupress",
        blank: true,
      },
    ],
    menu: {
      label: "菜单",
    },
    outline: {
      label: "页面导航",
    },
    mode: "static",
    base: "/",
    cleanUrls: false,
  },
};

/** 每个站点独立读取配置，删除配置文件后恢复默认值。 */
export function loadConfig(configPath?: string): Config {
  const site = configPath && existsSync(configPath)
    ? parse(readFileSync(configPath, "utf8")) as Partial<Config> | null
    : undefined;
  const app = { ...defaultConfig.app, time: getNowDate(), ...site?.app };
  return { app };
}
