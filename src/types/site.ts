export type BuildMode = "static" | "portable";

/**
 * 通用配置
 */
export interface YamlBase {
  /** 页面主要语言，例如 zh-CN。 */
  lang?: string;
  /** 未设置时按语言判断文字方向。 */
  dir?: "ltr" | "rtl";
  /** 保留 HTML 和复制功能，要求搜索引擎不要索引，跳过自动生成的公开索引和 Markdown。 */
  noindex?: boolean;
  // 标题
  name?: string;
  // 图标
  favicon?: string;
  // 描述
  description?: string;
  // 口号
  slogan?: string;
  // 关键字
  keywords?: string;
  // 作者
  author?: string;
  // 时间，页面更新时间
  time?: string;
}

/**
 * 应用级配置
 */
export interface YamlApp extends YamlBase {
  /** 各语言版本的文档根目录。目录相同、文件名相同的文章相互对应。 */
  locales?: YamlLocale[];
  /** 公开站点的源地址，例如 https://docs.example.com。部署子目录使用 base。 */
  siteUrl?: string;
  /** 静态模式默认生成面向阅读工具的 llms.txt 和每页 Markdown。 */
  geo?: boolean;
  // 主机
  host?: string;
  // 端口
  port?: number;
  // 公共静态文件目录
  public?: string;
  // 文档，md文件放置目录
  docs?: string;
  /** 站点部署前缀，例如 /docs/，便携模式忽略。 */
  base?: string;
  mode?: BuildMode;
  /** 静态托管服务支持隐藏 .html 后缀时使用。 */
  cleanUrls?: boolean;
  // 右上角操作
  operates?: YamlAppOperations[];
  // 菜单配置
  menu?: YamlAppMenu;
  // 大纲配置
  outline?: YamlAppOutline;
  // 侧边菜单栏
  sidebar?: YamlArticleSidebar[];
  /** 站点未指定 sidebar 时，按 Markdown 文件和所在目录生成导航。 */
  autoSidebar?: boolean;
}
export interface Config {
  app: YamlApp;
}

/** 可按语言覆盖站点文案和导航。path 不包含部署前缀。 */
export interface YamlLocale extends YamlBase {
  lang: string;
  label: string;
  path: string;
  operates?: YamlAppOperations[];
  menu?: YamlAppMenu;
  outline?: YamlAppOutline;
  sidebar?: YamlArticleSidebar[];
  autoSidebar?: boolean;
}

export interface PageLanguage {
  lang: string;
  label: string;
  /** 源页面链接，由主题的 resolveUrl 解析为发布地址。 */
  link: string;
  current: boolean;
  /** 当前语言缺少对应译文，切换后访问该语言首页。 */
  fallback?: boolean;
}

/**
 * 右上角操作
 */
export interface YamlAppOperations {
  // 名称
  name?: string;
  // 链接
  link?: string;
  // 是否新窗口打开
  blank?: boolean;
  // 子菜单
  list?: YamlAppOperationItem[];
}

/**
 * 右上角操作的子菜单
 */
export interface YamlAppOperationItem {
  // 名称
  name?: string;
  // 值
  value?: string;
  path?: string;
  link?: string;
  blank?: boolean;
}

/**
 * 菜单配置
 */
export interface YamlAppMenu {
  // 标签名
  label?: string;
}

/**
 * 大纲配置
 */
export interface YamlAppOutline {
  // 标签名
  label?: string;
}

/**
 * 首页
 */
export interface YamlIndex extends YamlBase {
  // 首页动作
  actions?: YamlIndexAction[];
  // 首页特性
  features?: YamlIndexFeature[];
  // 首页页脚
  footer?: YamlIndexFooter[];
}

/**
 * 首页动作
 */
export interface YamlIndexAction {
  // 名称
  name?: string;
  // 链接
  link?: string;
  // 是否新窗口打开
  blank?: boolean;
}

/**
 * 首页特性
 */
export interface YamlIndexFeature {
  /** 可选的整张卡片链接，支持站点路由及外部地址。 */
  link?: string;
  blank?: boolean;
  // emoji
  icon?: string;
  // 名称
  name?: string;
  // 描述
  details?: string;
}

/**
 * 首页页脚
 */
export interface YamlIndexFooter {
  // 名称
  name?: string;
  // 链接
  link?: string;
  // 图标
  image?: string;
  icon?: string;
}

/**
 * 文章页
 */
export interface YamlArticle extends YamlBase {
  // 标题
  title?: string;
  // 侧边菜单栏
  sidebar?: YamlArticleSidebar[];
}

/**
 * 侧边菜单栏
 */
export interface YamlArticleSidebar {
  // 名称
  name?: string;
  // 子菜单
  items?: YamlArticleSidebarItem[];
}

/**
 * 子菜单
 */
export interface YamlArticleSidebarItem {
  // 名称
  name?: string;
  // 链接
  link?: string;
}

/**
 * 最终数据集
 */
export interface YamlData extends YamlApp, YamlIndex, YamlArticle {}

export interface PageData extends YamlData {
  /** 统一使用源页面路由，首页为 /，不带部署前缀。 */
  url: string;
  /** 所属语言的文档根路径，例如 /en/。 */
  localeRoot?: string;
  languages?: PageLanguage[];
  /** 包含标题的正文 Markdown，不含 YAML。文本插入 HTML 前必须转义。 */
  markdown?: string;
  /** 本页标题，尚未拼接站点名。 */
  documentTitle?: string;
  /** 仅来自文章显式声明的有效更新时间。 */
  modified?: string;
  canonicalUrl?: string;
  markdownUrl?: string;
  llmsUrl?: string;
  content?: string;
  outlineHtml?: string;
  pagination?: {
    prev?: YamlArticleSidebarItem;
    next?: YamlArticleSidebarItem;
  };
}
