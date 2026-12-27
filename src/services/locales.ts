import { ui } from "../theme/i18n.js";
import type { PageData, YamlApp, YamlLocale } from "../types/site.js";
import { fileSidebar, type PageFile } from "../utils/file.utils.js";
import { encodePath, normalizeBase } from "./urls.js";

export type LocalizePage = (url: string, data: Record<string, unknown>) => PageData;

function localeList(app: YamlApp) {
  if (!Array.isArray(app.locales)) throw new Error("app.locales 应为语言列表");
  const paths = new Set<string>();
  const languages = new Set<string>();
  const entries = app.locales.map((locale: YamlLocale) => {
    if (!locale || typeof locale.lang !== "string" || !locale.lang.trim() ||
      typeof locale.label !== "string" || !locale.label.trim() ||
      typeof locale.path !== "string" || !locale.path.startsWith("/") || locale.path.startsWith("//")) {
      throw new Error("app.locales 需要 lang、label 及以 / 开头的 path");
    }
    const path = normalizeBase(locale.path);
    const lang = new Intl.Locale(locale.lang.trim()).toString();
    if (paths.has(path) || languages.has(lang)) throw new Error("app.locales 的 path 和 lang 不能重复");
    paths.add(path);
    languages.add(lang);
    return { ...locale, path, lang };
  });
  if (!paths.has("/")) {
    const lang = new Intl.Locale(app.lang ?? "zh-CN").toString();
    if (languages.has(lang)) throw new Error("请在 app.locales 中指定根目录 / 的语言");
    entries.unshift({ lang, label: new Intl.DisplayNames(lang, { type: "language" }).of(lang) ?? lang, path: "/" });
  }
  return entries;
}

/** 按源文件建立译文索引。不同的部署前缀、目录首页和便携路径仍由 createRoutes 统一处理。 */
export function createLocales(app: YamlApp, pages: PageFile[]): LocalizePage | undefined {
  if (!app.locales || (Array.isArray(app.locales) && !app.locales.length)) {
    if (app.autoSidebar && app.sidebar === undefined) app.sidebar = fileSidebar(pages, "/", app.lang);
    return;
  }
  const groups = localeList(app).map(({ path, label, ...options }) => ({
    path, label, options, config: { ...app, ...options } as YamlApp, articles: new Map<string, PageFile>(),
  }));
  const byPath = [...groups].sort((a, b) => b.path.length - a.path.length);
  const owners = new Map<string, typeof groups[number]>();
  for (const page of pages) {
    const locale = byPath.find(item => page.link.startsWith(item.path))!;
    if (page.link === locale.path + "index") page.link = locale.path;
    locale.articles.set(page.link.slice(locale.path.length), page);
    owners.set(page.link, locale);
  }

  // 只补全存在的导航目标。资源、外链和正文中的显式路径不受影响。
  function route(locale: typeof groups[number], value?: string) {
    if (locale.path === "/" || !value?.startsWith("/") || value.startsWith("//") || value.startsWith(locale.path)) return value;
    const [path] = value.split(/[?#]/, 1);
    let key = path.slice(1).replace(/\.(?:md|html)$/, "");
    try { key = decodeURIComponent(key); } catch { /* 保留文件名中的百分号 */ }
    if (key === "index") key = "";
    const target = locale.articles.get(key);
    return target ? encodePath(target.link) + value.slice(path.length) : value;
  }

  function navigation(locale: typeof groups[number], source: YamlApp) {
    const labels = ui(locale.options);
    const local = (link?: string) => route(locale, link);
    if (source.sidebar) {
      source.sidebar = source.sidebar.map(group => ({
        ...group, items: group.items?.map(item => ({ ...item, link: local(item.link) })),
      }));
    }
    if (source.operates) {
      source.operates = source.operates.map(item => item.name === "lang" ? item : {
        ...item,
        name: item.name === "首页" && item.link === "/" ? labels.home : item.name,
        link: local(item.link),
        list: item.list?.map(child => ({ ...child, link: local(child.link), path: local(child.path) })),
      });
    }
  }

  for (const locale of groups) {
    const { config, options, articles, path } = locale;
    if (options.lang !== app.lang) {
      config.menu = options.menu ?? { label: ui(config).menu };
      config.outline = options.outline ?? { label: ui(config).outline };
    }
    if (config.autoSidebar && config.sidebar === undefined) {
      config.sidebar = fileSidebar([...articles.values()], path, options.lang);
    }
    navigation(locale, config);
  }

  return (url, data) => {
    const locale = owners.get(url)!;
    const key = url.slice(locale.path.length);
    const page: PageData = { ...locale.config, ...data, url, localeRoot: locale.path };
    // 只对单页明确声明的导航做二次处理，避免按页复制全站侧栏。
    if (data.sidebar || data.operates) {
      const overrides: YamlApp = {};
      if (data.sidebar) overrides.sidebar = page.sidebar;
      if (data.operates) overrides.operates = page.operates;
      navigation(locale, overrides);
      Object.assign(page, overrides);
    }
    for (const list of ["actions", "features", "footer"] as const) {
      if (page[list]) page[list] = page[list].map(item => ({ ...item, link: route(locale, item.link) }));
    }
    page.languages = groups.flatMap(target => {
      const translation = target.articles.get(key);
      const destination = translation ?? target.articles.get("") ?? target.articles.values().next().value;
      if (!destination) return [];
      return [{
        lang: target.options.lang, label: target.label, link: encodePath(destination.link),
        current: target === locale, fallback: !translation,
      }];
    });
    return page;
  };
}
