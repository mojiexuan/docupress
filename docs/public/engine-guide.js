/* global document, ResizeObserver, window */
(() => {
  // 引擎文档优先显示自己的目录，建站部分仍可在同一侧栏展开。
  const sidebar = document.querySelector(".article-container-aside");
  const nav = sidebar?.querySelector("nav");
  const first = nav?.querySelector('a[href$="markdown-it-docu-press.html"]')?.closest("section");
  if (first && first.parentElement === nav) {
    const guide = document.createElement("details");
    const label = document.createElement("summary");
    label.textContent = "DocuPress 建站指南";
    guide.append(label);
    while (nav.firstElementChild !== first) guide.append(nav.firstElementChild);
    nav.append(guide);
    sidebar.classList.add("engine-rail");

    const active = nav.querySelector('a[aria-current="page"]');
    if (active && typeof ResizeObserver === "function") {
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
  }

  async function copy(code) {
    const text = code.textContent.replace(/\n$/, "");
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return "已复制";
      } catch {
        // file: 或受限的浏览器可能只允许通过用户选区复制。
      }
    }
    const selection = window.getSelection();
    if (!selection) return "请手动复制";
    selection.selectAllChildren(code);
    if (document.execCommand?.("copy")) {
      selection.removeAllRanges();
      return "已复制";
    }
    return "已选中，请复制";
  }

  for (const pre of document.querySelectorAll(".article-content pre.shiki")) {
    const code = pre.querySelector("code");
    if (!code) continue;
    const wrapper = document.createElement("div");
    wrapper.className = "engine-code";
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-live", "polite");
    button.textContent = "复制";
    pre.before(wrapper);
    wrapper.append(pre, button);
    let timer;
    button.addEventListener("click", async () => {
      button.textContent = await copy(code).catch(() => "请手动复制");
      window.clearTimeout(timer);
      timer = window.setTimeout(() => { button.textContent = "复制"; }, 1800);
    });
  }
})();
