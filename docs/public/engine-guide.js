/* global document, ResizeObserver, window */
(() => {
  // 跟随脚本地址，兼容站点子路径和离线 HTML。
  const styles = document.createElement("link");
  styles.rel = "stylesheet";
  styles.href = new URL("engine-guide.css", document.currentScript.src).href;
  document.head.append(styles);

  // 仅滚动侧栏，保留默认目录结构和正文位置。
  const sidebar = document.querySelector(".article-container-aside");
  const active = sidebar?.querySelector('a[aria-current="page"]');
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
    const button = document.createElement("button");
    button.type = "button";
    button.className = "engine-copy";
    button.setAttribute("aria-live", "polite");
    button.textContent = "复制";
    pre.before(button);
    let timer;
    button.addEventListener("click", async () => {
      button.textContent = await copy(code).catch(() => "请手动复制");
      window.clearTimeout(timer);
      timer = window.setTimeout(() => { button.textContent = "复制"; }, 1800);
    });
  }
})();
