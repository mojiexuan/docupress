export type BuildMode = "static" | "portable";

/**
 * 通用配置
 */
export interface YamlBase {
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
  content?: string;
  outlineHtml?: string;
  pagination?: {
    prev?: YamlArticleSidebarItem;
    next?: YamlArticleSidebarItem;
  };
}
