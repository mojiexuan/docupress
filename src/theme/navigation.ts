import type { ThemeContext } from "./index.js";
import { controlIds, escapeHtml, href, image, resolve, urlAttribute } from "./html.js";
import { cloudIcon, githubIcon, langIcon, moreIcons } from "./icons.js";
import { ui } from "./i18n.js";

function themeSwitch(id: string, label: string) {
  return `<label class="mjx-theme-switch" for="${id}">
    <input checked id="${id}" type="checkbox" aria-label="${label}">
    <span class="mjx-theme-slider">
      <span class="mjx-theme-star mjx-theme-star_1"></span>
      <span class="mjx-theme-star mjx-theme-star_2"></span>
      <span class="mjx-theme-star mjx-theme-star_3"></span>
      ${cloudIcon}
    </span>
  </label>`;
}

export function header(context: ThemeContext): string {
  const { page } = context;
  const labels = ui(page);
  const operations = (page.operates ?? []).filter(item => String(item.name ?? "").trim());
  if (page.languages && page.languages.length > 1 && !operations.some(item => item.name === "lang")) {
    operations.push({ name: "lang" });
  }
  const controlId = controlIds(context);
  const moreId = controlId("dp-more");
  const firstSwitch = operations.findIndex(item => item.name === "theme");
  function actions(mobile: boolean) {
    return operations.map((item, index) => {
      let classes = mobile ? "mjx-header-operate-more-menu-container-item" : "mjx-header-operate";
      const language = item.name === "lang";
      const entries = language && page.languages?.length
        ? page.languages.map(entry => ({
          name: entry.label, value: entry.lang, link: entry.link, current: entry.current, blank: false,
        }))
        : (item.list ?? []).map(entry => ({
          name: entry.name, value: entry.value, link: entry.link || entry.path, blank: entry.blank,
          current: language ? Boolean(entry.value && entry.value === page.lang) :
            Boolean(entry.link || entry.path) && resolve(context, entry.link || entry.path) === resolve(context, page.url),
        }));
      const children = entries.map(entry => {
        const target = href(context, entry.link, entry.blank);
        if (!target || !entry.name?.trim()) return "";
        const lang = language && entry.value ? ` lang="${escapeHtml(entry.value)}" hreflang="${escapeHtml(entry.value)}"` : "";
        return `<a${target}${lang}${entry.current ? ' aria-current="page"' : ""}>${escapeHtml(entry.name)}</a>`;
      }).join("");
      if (children) {
        const title = language ? langIcon + (mobile ? labels.language : "") : escapeHtml(item.name);
        const name = language ? labels.language : escapeHtml(item.name);
        const id = controlId("dp-nav-" + index);
        const links = `<div class="mjx-submenu" id="${id}">${children}</div>`;
        if (mobile) {
          return `<details class="mjx-subnav mjx-header-operate-more-menu-container-group">
            <summary class="${classes}">${title}</summary>${links}
          </details>`;
        }
        return `<div class="mjx-subnav">
          <button class="${classes}" type="button" aria-label="${name}" aria-expanded="false" aria-controls="${id}" data-dp-toggle>${title}</button>${links}
        </div>`;
      }
      let label = escapeHtml(item.name);
      let aria = "";
      switch (item.name) {
        case "theme": {
          const id = "theme-switch" + (mobile ? "-mobile" : "") + (index === firstSwitch ? "" : "-" + index);
          if (mobile) classes += " theme";
          label = (mobile ? labels.light : "") + themeSwitch(controlId(id), labels.light);
          break;
        }
        case "lang":
          label = langIcon;
          aria = ' aria-label="' + labels.language + '"';
          break;
        case "github":
          label = githubIcon;
          aria = ' aria-label="GitHub"';
          break;
      }
      const link = `<a class="${classes}"${aria}${href(context, item.link, item.blank)}>${label}</a>`;
      return mobile ? `<div class="mjx-header-operate-more-menu-container-group">${link}</div>` : link;
    }).join("");
  }

  return `<header class="mjx-header">
    <a class="mjx-header-left"${href(context, page.localeRoot ?? "/")}>
      <img${image(context, page.favicon)} alt="logo" width="27" height="27">
      <span>${escapeHtml(page.name)}</span>
    </a>
    ${operations.length ? `<div class="mjx-header-right">
      <div class="mjx-header-operate-container">${actions(false)}</div>
      <div class="mjx-header-operate-more">
        <button class="mjx-header-operate" type="button" aria-label="${labels.more}" aria-expanded="false" aria-controls="${moreId}" data-dp-toggle>
          ${moreIcons}
        </button>
        <div id="${moreId}" class="mjx-header-operate-more-menu">
          <div class="mjx-header-operate-more-menu-container">${actions(true)}</div>
        </div>
      </div>
    </div>` : ""}
  </header>`;
}

export function sidebar(context: ThemeContext): string {
  const current = resolve(context, context.page.url);
  const groups = (context.page.sidebar ?? []).map(group => {
    const links = group.items?.filter(item => String(item.name ?? "").trim()).map(item => {
      const url = resolve(context, item.link);
      const active = url && url === current;
      const classes = "article-container-sidebar-nav-item-text" +
        (active ? " article-container-sidebar-nav-item-text-active" : "");
      const aria = active ? ' aria-current="page"' : "";
      return `<li><a class="${classes}"${urlAttribute("href", url)}${aria}>${escapeHtml(item.name)}</a></li>`;
    }).join("");
    if (!links) return "";
    return `<section class="article-container-sidebar-section">
      <h2 class="article-container-aside-nav-title-text">${escapeHtml(group.name)}</h2>
      <ul class="article-container-sidebar-nav-list">${links}</ul>
    </section>`;
  }).join("");
  return groups ? `<aside class="article-container-aside" id="dp-sidebar"><nav>${groups}</nav></aside>` : "";
}

export function pagination(context: ThemeContext): string {
  const { pagination } = context.page;
  if (!pagination) return "";
  const pager = (direction: "prev" | "next") => {
    const item = pagination[direction];
    const next = direction === "next";
    const classes = "article-container-footer-nav-item" + (next ? " article-container-footer-nav-item-next" : "");
    const link = item ? `<a class="${classes}"${href(context, item.link)} rel="${direction}">
        <span class="article-container-footer-nav-item-text">${next ? ui(context.page).next : ui(context.page).prev}</span>
        <span class="article-container-footer-nav-item-title">${escapeHtml(item.name)}</span>
      </a>` : "";
    return `<div class="article-container-footer-nav-pager">${link}</div>`;
  };
  return `<nav class="article-container-footer-nav">${pager("prev")}${pager("next")}</nav>`;
}
