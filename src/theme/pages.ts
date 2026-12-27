import type { Theme, ThemeContext } from "./index.js";
import { controlIds, escapeHtml, href, image, menuPanel } from "./html.js";
import { arrowIcon, menuIcon } from "./icons.js";
import { ui } from "./i18n.js";

export function home(context: ThemeContext): string {
  const { page } = context;
  const actions = (page.actions ?? []).map(item =>
    `<div class="index-actions-container-action">
      <a class="index-actions-container-action-link"${href(context, item.link, item.blank)}>${escapeHtml(item.name)}</a>
    </div>`,
  );
  const features = (page.features ?? []).map(item => {
    const link = href(context, item.link, item.blank);
    const tag = link ? "a" : "div";
    return `<${tag} class="index-features-container-item-container"${link}>
      <article class="index-features-container-item">
        ${item.icon ? `<div class="index-features-container-item-icon">${escapeHtml(item.icon)}</div>` : ""}
        <h2 class="index-features-container-item-name">${escapeHtml(item.name)}</h2>
        <p class="index-features-container-item-details">${escapeHtml(item.details)}</p>
      </article>
    </${tag}>`;
  });
  return `<div class="index-main">
    <div class="index-container">
      <div class="index-container-main">
        <h1 class="index-heading">
          <span class="index-heading-title">${escapeHtml(page.title)}</span>
          <span>${escapeHtml(page.description)}</span>
        </h1>
        <p class="index-tagline">${escapeHtml(page.slogan)}</p>
        <div class="index-actions-container">${actions.join("")}</div>
      </div>
      <div class="index-container-img-container">
        <img class="index-container-img-container-image"${image(context, page.favicon)} alt="">
      </div>
    </div>
    <div class="index-features-container">${features.join("")}</div>
    ${page.content ? `<div class="index-content-container dp-markdown">${page.content}</div>` : ""}
  </div>`;
}

export function footer(context: ThemeContext): string {
  const { footer } = context.page;
  if (!footer?.length) return "";
  const links = footer.map(item => {
    const path = item.icon ?? item.image;
    const name = escapeHtml(item.name);
    const icon = path ? `<img${image(context, path)} alt="${name}" width="14" height="14">` : "";
    return `<a${href(context, item.link, true)}>${icon}${name}</a>`;
  });
  return `<footer class="mjx-footer">${links.join("")}</footer>`;
}

export function outline({ page }: ThemeContext): string {
  // 无标题页面仍会收到渲染引擎生成的空 nav。
  const html = page.outlineHtml?.trim();
  const label = escapeHtml(page.outline?.label).trim();
  if (!label || !html || /^<nav\b[^>]*>\s*<\/nav>$/i.test(html)) return "";
  return `<div class="article-outline-content" id="dp-outline">
    <div class="article-outline-title">${label}</div>
    ${page.outlineHtml}
  </div>`;
}

export function article(context: ThemeContext, theme: Theme): string {
  const { page } = context;
  const labels = ui(page);
  const controlId = controlIds(context);
  const sidebar = menuPanel(theme.sidebar(context, theme), "dp-sidebar", controlId);
  const outline = menuPanel(theme.outline(context, theme), "dp-outline", controlId);
  const menuLabel = escapeHtml(page.menu?.label).trim();
  const outlineLabel = escapeHtml(page.outline?.label).trim();
  const menuButton = sidebar.id && menuLabel ?
    `<button type="button" class="article-container-menu-item menu" aria-expanded="false" aria-controls="${sidebar.id}" data-dp-toggle>
      <span class="article-container-menu-item-icon left">${menuIcon}</span>
      <span class="article-container-menu-item-text">${menuLabel}</span>
    </button>` : "";
  const outlineButton = outline.id && outlineLabel ?
    `<button type="button" class="article-container-menu-item" aria-expanded="false" aria-controls="${outline.id}" data-dp-toggle>
      <span class="article-container-menu-item-text">${outlineLabel}</span>
      <span class="article-container-menu-item-icon right">${arrowIcon}</span>
    </button>` : "";
  const content = page.content ?? "";
  const title = page.title && !/^\s*<h1(?:\s|>)/i.test(content) ? `<h1>${escapeHtml(page.title)}</h1>` : "";
  const copyMarkdown = page.markdown?.trim() ?
    `<div class="article-heading dp-heading" hidden>
      <button type="button" class="article-copy-md" title="${labels.copyTitle}" aria-live="polite"
        data-copied="${labels.copied}" data-failed="${labels.failed}">
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
          <rect x="8" y="8" width="13" height="13" rx="2.5"></rect>
          <path d="M16 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2"></path>
        </svg>
        <span>${labels.copy}</span>
      </button>
      <template data-dp-markdown>${escapeHtml(page.markdown).replaceAll("\r", "&#13;")}</template>
    </div>` : "";
  return `<div class="article-container">
    ${sidebar.html}
    ${menuButton || outlineButton ? `<menu class="article-container-menu">${menuButton}${outlineButton}</menu>` : ""}
    <article class="article-content dp-markdown">
      ${title}
      ${content}
    </article>
    ${copyMarkdown}
    ${outline.html}
    <footer class="article-container-footer">
      <div class="article-container-footer-info">
        <p></p>
        ${page.time ? `<p class="article-container-footer-info-time">${labels.lastUpdated} <time>${escapeHtml(page.time)}</time></p>` : ""}
      </div>
      ${theme.pagination(context, theme)}
    </footer>
  </div>`;
}
