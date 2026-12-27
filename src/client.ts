// 作为经典脚本加载，file:// 也无需模块请求或动态导入。
(() => {
  const root = document.documentElement;
  const switches = document.querySelectorAll<HTMLInputElement>(".mjx-theme-switch input");
  const markdown = document.querySelectorAll<HTMLElement>(".article-content.dp-markdown, .index-content-container.dp-markdown");
  function applyTheme(light: boolean) {
    root.dataset.theme = light ? "Light" : "Dark";
    for (const content of markdown) content.dataset.theme = light ? "light" : "dark";
    for (const toggle of switches) toggle.checked = light;
  }

  let saved: string | null = null;
  try {
    saved = localStorage.getItem("theme");
  } catch {
    // 部分浏览器禁止本地文件读写存储，仍允许切换当前页面。
  }
  applyTheme(saved ? saved === "Light" : matchMedia("(prefers-color-scheme: light)").matches);
  for (const toggle of switches) {
    toggle.addEventListener("change", () => {
      applyTheme(toggle.checked);
      try {
        localStorage.setItem("theme", root.dataset.theme!);
      } catch {
        // 存储被禁用时保持当前页面的选择。
      }
    });
  }

  // 展开一个菜单时收起其他菜单。主题切换和自定义表单不会关闭所在面板。
  let opened: { trigger: HTMLButtonElement; panel: HTMLElement } | undefined;
  function closeMenu() {
    if (!opened) return;
    opened.trigger.setAttribute("aria-expanded", "false");
    opened.panel.removeAttribute("data-open");
    opened = undefined;
  }
  document.addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    const trigger = event.target.closest<HTMLButtonElement>("button[data-dp-toggle]");
    if (!trigger) {
      if (event.target.closest("a[href]") || !opened?.panel.contains(event.target)) closeMenu();
      return;
    }
    const panel = document.getElementById(trigger.getAttribute("aria-controls") ?? "");
    const toggleOff = opened?.trigger === trigger;
    closeMenu();
    if (panel && !toggleOff) {
      trigger.setAttribute("aria-expanded", "true");
      panel.setAttribute("data-open", "");
      opened = { trigger, panel };
    }
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      opened?.trigger.focus();
      closeMenu();
      return;
    }
    if (!opened?.panel.classList.contains("mjx-submenu")) return;
    const links = Array.from(opened.panel.querySelectorAll<HTMLAnchorElement>("a[href]"));
    const current = links.findIndex(link => link === document.activeElement);
    const index = event.key === "ArrowDown" ? (current + 1) % links.length
      : event.key === "ArrowUp" ? (current < 1 ? links.length - 1 : current - 1)
      : event.key === "Home" ? 0 : event.key === "End" ? links.length - 1 : -1;
    if (links[index]) {
      event.preventDefault();
      links[index].focus();
    }
  });
  document.addEventListener("focusin", event => {
    if (opened && event.target instanceof Element && !opened.trigger.contains(event.target) &&
      !opened.panel.contains(event.target)) closeMenu();
  });

  // 长侧栏首次显示时将当前文章滚入视野，避免影响正文和锚点位置。
  const sidebar = document.querySelector<HTMLElement>(".article-container-aside");
  const active = sidebar?.querySelector('a[aria-current="page"]');
  if (sidebar && active && typeof ResizeObserver === "function") {
    const observer = new ResizeObserver(() => {
      if (!sidebar.clientHeight) return;
      const row = active.getBoundingClientRect();
      const box = sidebar.getBoundingClientRect();
      if (row.bottom > box.bottom || row.top < box.top) {
        sidebar.scrollTop += row.top - box.top + (row.height - box.height) / 2;
      }
      observer.disconnect();
    });
    observer.observe(sidebar);
  }

  async function copyMarkdown(text: string) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // file: 和部分浏览器可能只允许在用户点击时复制选区。
    }
    const focused = document.activeElement;
    const field = document.createElement("textarea");
    field.readOnly = true;
    field.value = text;
    field.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
    document.body.append(field);
    try {
      field.focus({ preventScroll: true });
      field.select();
      return document.activeElement === field && document.execCommand("copy");
    } finally {
      field.remove();
      if (focused instanceof HTMLElement) focused.focus({ preventScroll: true });
    }
  }

  // 在目录首次测量前复用原始标题，保留 Markdown 生成的锚点与行内格式。
  const article = document.querySelector(".article-content");
  const heading = article?.nextElementSibling;
  const source = heading?.querySelector<HTMLTemplateElement>(":scope > template[data-dp-markdown]");
  const button = heading?.querySelector<HTMLButtonElement>(":scope > button.article-copy-md");
  const label = button?.querySelector("span");
  if (article && heading && source && button && label) {
    let timer: number | undefined;
    let copying = false;
    const idle = label.textContent || "复制 MD";
    button.addEventListener("click", async () => {
      if (copying) return;
      copying = true;
      const copied = await copyMarkdown(source.content.textContent ?? "").catch(() => false);
      copying = false;
      window.clearTimeout(timer);
      label.textContent = copied ? button.dataset?.copied || "已复制" : button.dataset?.failed || "复制失败";
      timer = window.setTimeout(() => { label.textContent = idle; }, 1800);
    });
    const title = article.firstElementChild;
    if (title?.matches("h1")) heading.prepend(title);
    article.prepend(heading);
    heading.removeAttribute("hidden");
  }

  // 正文中的 [toc] 也使用相同的类名，只更新右侧目录。
  const outlineButton = document.querySelector(".article-container-menu-item:not(.menu)");
  const panel = document.getElementById(outlineButton?.getAttribute("aria-controls") ?? "dp-outline");
  const nav = panel?.querySelector<HTMLElement>(".article-outline-of-contents");
  if (!panel || !nav || !article || article.contains(panel)) return;
  const entries = Array.from(nav.querySelectorAll<HTMLAnchorElement>('.article-outline-link[href^="#"]'))
    .flatMap(link => {
      // 默认中文标题的 id 本身就是百分号编码，自定义 id 也可能是原文。
      const id = link.getAttribute("href")!.slice(1);
      let heading = document.getElementById(id);
      if (!heading) {
        try {
          heading = document.getElementById(decodeURIComponent(id));
        } catch {
          return [];
        }
      }
      return heading && article.contains(heading) ? [{ link, heading }] : [];
    });
  if (!entries.length) return;

  let visible = entries;
  let current: HTMLAnchorElement | undefined;
  let margin = 0;
  let pending = false;
  let measure = true;
  const update = () => {
    pending = false;
    const layoutChanged = measure;
    if (measure) {
      measure = false;
      // 折叠内容、移动端关闭的目录和主题隐藏的深层条目不参与定位。
      visible = entries.filter(({ link, heading }) => link.getClientRects().length && heading.getClientRects().length);
      if (visible.length) margin = parseFloat(getComputedStyle(visible[0].heading).scrollMarginTop) || 0;
    }
    if (!visible.length) {
      current?.removeAttribute("aria-current");
      current = undefined;
      return;
    }

    // 按标题的文档顺序二分查找，使用与浏览器锚点跳转相同的顶部留白。
    let lo = 0, hi = visible.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (visible[mid].heading.getBoundingClientRect().top <= margin + 1) lo = mid + 1;
      else hi = mid;
    }
    let next = visible[Math.max(0, lo - 1)].link;
    if (window.scrollY + window.innerHeight >= root.scrollHeight - 1) {
      // 页尾可能有多个无法滚到顶部的短章节。显式跳转优先，否则选末节。
      const target = location.hash && visible.find(item => item.link.hash === location.hash);
      if (target && target.heading.getBoundingClientRect().top >= margin - 1) next = target.link;
      else if (window.scrollY > 0) next = visible[visible.length - 1].link;
    }
    if (next === current && !layoutChanged) return;
    const row = next.getBoundingClientRect();
    const center = row.top + row.height / 2 - nav.getBoundingClientRect().top;
    const bounds = panel.getBoundingClientRect();
    if (current !== next) {
      current?.removeAttribute("aria-current");
      current = next;
      current.setAttribute("aria-current", "location");
    }
    nav.style.setProperty("--dp-outline-center", center + "px");
    // 只滚动长目录，避免 scrollIntoView 连带改变正文的位置。
    if (row.top < bounds.top || row.bottom > bounds.bottom) {
      panel.scrollTop += row.top - bounds.top + (row.height - bounds.height) / 2;
    }
  };
  const schedule = () => {
    if (!pending) requestAnimationFrame(update);
    pending = true;
  };
  const remeasure = () => {
    measure = true;
    schedule();
  };
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("hashchange", schedule);
  window.addEventListener("resize", remeasure);
  window.addEventListener("pageshow", remeasure);
  const observer = new ResizeObserver(remeasure);
  observer.observe(article);
  observer.observe(nav);
  schedule();
})();
