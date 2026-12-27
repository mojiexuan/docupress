import type { Token } from "markdown-it-docu-press";
import { createFullMarkdown } from "markdown-it-docu-press/full";
import { rewriteHtmlUrls, type ResolveUrl } from "./urls.js";

let engine: ReturnType<typeof createFullMarkdown> | undefined;

async function loadEngine() {
  try {
    return await createFullMarkdown({ markdown: { html: true } });
  } catch (error) {
    engine = undefined;
    if (error instanceof Error && "code" in error && error.code === "ERR_MODULE_NOT_FOUND") {
      throw new Error("DocuPress 完整渲染需要可选依赖，请在项目中运行 npm install --include=dev --include=optional。"
        + "全局安装请运行 npm install -g create-docu@2 --include=optional。\n"
        + error.message, { cause: error });
    }
    throw error;
  }
}

function rewriteUrls(tokens: Token[], resolveUrl: ResolveUrl) {
  let rawText: string | undefined;
  for (const token of tokens) {
    // Markdown 会把行内脚本等拆成多个 token，其中的标签字符串不是文档链接。
    if (rawText) {
      if (token.type === "html_inline" && /^<\/(\w+)\s*>/i.exec(token.content)?.[1].toLowerCase() === rawText) {
        rawText = undefined;
      }
      continue;
    }
    if (token.type === "link_open" || token.type === "image") {
      const attr = token.type === "image" ? "src" : "href";
      const url = token.attrGet(attr);
      if (typeof url === "string") token.attrSet(attr, resolveUrl(url));
    } else if (token.type === "html_inline" || token.type === "html_block") {
      token.content = rewriteHtmlUrls(token.content, resolveUrl);
      if (token.type === "html_inline") {
        rawText = /^<(script|style|textarea|title|iframe|xmp|noembed|noframes)(?=[\s/>])/i.exec(token.content)?.[1].toLowerCase();
      }
    }
    if (token.children) rewriteUrls(token.children, resolveUrl);
  }
}

export async function renderMarkdown(source: string, resolveUrl?: ResolveUrl, inspect?: (tokens: Token[]) => void) {
  // 站点由可信文档构建，允许在正文中直接嵌入 HTML。
  const md = await (engine ??= loadEngine());
  return md.renderPage(source, {
    transformTokens(tokens) {
      inspect?.(tokens);
      // 在高亮和图表渲染前，仅改写源文档中的本地 URL。
      if (!resolveUrl) return;
      rewriteUrls(tokens, url => {
        if (!url || /^(?:[?#]|\/\/|[a-z][a-z\d+.-]*:)/i.test(url)) return url;
        return resolveUrl(url);
      });
    },
  });
}
