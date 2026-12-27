---
title: 图表、公式与时序图
description: 用 ECharts 生成桌面和移动端 SVG 图表，用 KaTeX 排版数学公式，并了解 PlantUML 时序图的联网与离线显示方式。
---

需要比较数据时用 [ECharts](#echarts)，写数学推导时用 [KaTeX](#math)，描述消息的发送顺序时用 [PlantUML](#uml)。每个示例都可以直接放在 Markdown 正文中。

## ECharts 图表 {#echarts}

把 ECharts 的 `option` 对象放在 `@chartStart` 与 `@chartEnd` 之间，两个标记各占一行。下面的饼图使用五组模拟访问量。修改 `data` 中的数值并重新构建，就能看到各来源的占比变化。

```markdown
@chartStart
{
  backgroundColor: '#fff',
  title: {
    text: 'Referer of a Website',
    subtext: 'Fake Data',
    left: 'center'
  },
  tooltip: { trigger: 'item' },
  legend: { orient: 'vertical', left: 'left', top: 60 },
  series: [{
    name: 'Access From',
    type: 'pie',
    radius: '50%',
    center: ['50%', '58%'],
    data: [
      { name: 'Search Engine', value: 1048 },
      { name: 'Direct', value: 735 },
      { name: 'Email', value: 580 },
      { name: 'Union Ads', value: 484 },
      { name: 'Video Ads', value: 300 },
    ],
    emphasis: {
      itemStyle: {
        shadowBlur: 10,
        shadowOffsetX: 0,
        shadowColor: 'rgba(0, 0, 0, 0.5)'
      }
    }
  }]
}
@chartEnd
```

@chartStart
{
  backgroundColor: '#fff',
  title: {
    text: 'Referer of a Website',
    subtext: 'Fake Data',
    left: 'center'
  },
  tooltip: { trigger: 'item' },
  legend: { orient: 'vertical', left: 'left', top: 60 },
  series: [{
    name: 'Access From',
    type: 'pie',
    radius: '50%',
    center: ['50%', '58%'],
    data: [
      { name: 'Search Engine', value: 1048 },
      { name: 'Direct', value: 735 },
      { name: 'Email', value: 580 },
      { name: 'Union Ads', value: 484 },
      { name: 'Video Ads', value: 300 },
    ],
    emphasis: {
      itemStyle: {
        shadowBlur: 10,
        shadowOffsetX: 0,
        shadowColor: 'rgba(0, 0, 0, 0.5)'
      }
    }
  }]
}
@chartEnd

DocuPress 在构建时为每张图生成两份 SVG，尺寸分别是 800 × 500 和 500 × 800。支持容器查询的浏览器根据图表所在栏的宽度选择 SVG，窄栏展示竖版图表。示例指定了白色背景，方便在深色模式下阅读图中的深色文字。这里保留了 `tooltip` 和 `emphasis` 配置，方便对照 ECharts 示例。生成的页面没有运行 ECharts 实例，悬停时不会弹出提示框。重要信息应直接写进图表标签或正文。

### 在图中标出数值 {#labels}

想让读者在打印或离线阅读时也能看到具体数据，可以打开 `label.show`。下面把前三个来源改成柱状图，在柱顶显示访问量，并用 `color` 指定颜色。

```markdown
@chartStart
{
  backgroundColor: '#fff',
  title: { text: '访问量前三的来源', left: 'center' },
  color: ['#087F86'],
  grid: { left: 64, right: 28, top: 78, bottom: 48 },
  xAxis: { type: 'category', data: ['搜索引擎', '直接访问', '邮件'] },
  yAxis: { type: 'value', max: 1200 },
  series: [{
    type: 'bar',
    barMaxWidth: 82,
    data: [1048, 735, 580],
    label: { show: true, position: 'top', fontSize: 16 }
  }]
}
@chartEnd
```

@chartStart
{
  backgroundColor: '#fff',
  title: { text: '访问量前三的来源', left: 'center' },
  color: ['#087F86'],
  grid: { left: 64, right: 28, top: 78, bottom: 48 },
  xAxis: { type: 'category', data: ['搜索引擎', '直接访问', '邮件'] },
  yAxis: { type: 'value', max: 1200 },
  series: [{
    type: 'bar',
    barMaxWidth: 82,
    data: [1048, 735, 580],
    label: { show: true, position: 'top', fontSize: 16 }
  }]
}
@chartEnd

配置使用 JSON5，允许单引号、未加引号的普通键名和末尾逗号。从 [Apache ECharts 示例库](https://echarts.apache.org/examples/zh/index.html) 复制配置时，只保留对象本身，去掉 `option =`、变量引用和 JavaScript 函数。配置无法解析或缺少结束标记时，页面会显示源文本，方便排查。

## KaTeX 公式 {#math}

### 行内公式

在数学表达式两端各放一个 `$`，分隔符紧贴公式内容。下面的两段公式都留在正文行内。

```markdown
欧拉恒等式是 $e^{i\pi}+1=0$。二维实平面记作 $\mathbb{R}^2$。
```

欧拉恒等式是 $e^{i\pi}+1=0$。二维实平面记作 $\mathbb{R}^2$。

### 独立公式

上下各用一行 `$$` 包住公式。长推导可以用 `aligned` 分行，`&` 标出对齐位置，`\\` 表示换行。下面计算函数 $f(\omega)=y^\omega/\omega$ 的 $r$ 阶导数，假设 $y>0$、$\omega\ne0$，且 $r$ 为正整数。

```markdown
$$
\begin{aligned}
f(\omega) &= \frac{y^\omega}{\omega} \\
a_i &= \frac{(-1)^i r!\,(\log y)^{r-i}}
             {(r-i)!\,\omega^i} \\
\frac{\partial^r f}{\partial \omega^r}
  &= f(\omega)\left[
     (\log y)^r + \sum_{i=1}^{r} a_i
     \right]
\end{aligned}
$$
```

$$
\begin{aligned}
f(\omega) &= \frac{y^\omega}{\omega} \\
a_i &= \frac{(-1)^i r!\,(\log y)^{r-i}}
             {(r-i)!\,\omega^i} \\
\frac{\partial^r f}{\partial \omega^r}
  &= f(\omega)\left[
     (\log y)^r + \sum_{i=1}^{r} a_i
     \right]
\end{aligned}
$$

公式的样式和字体随站点一起生成。便携模式把所需的 WOFF2 字体嵌入样式表，直接从磁盘打开页面时也能使用。更多命令可查阅 [KaTeX 支持的功能](https://katex.org/docs/supported.html) 和[符号索引](https://katex.org/docs/support_table.html)。

## PlantUML 时序图 {#uml}

把消息写在 `@startuml` 和 `@enduml` 两行之间。箭头从发送者指向接收者，冒号后是消息内容。下面由 Bob 向 Alice 发送一条问候。

```markdown
@startuml
Bob -> Alice : hello
@enduml
```

@startuml
Bob -> Alice : hello
@enduml

### 图片何时需要联网

- **静态站点**会生成指向 PlantUML 服务的图片地址。读者打开文章时，浏览器会向该服务请求 SVG。
- **便携模式**会在构建时尝试下载图片。下载成功后使用本地文件，失败时保留外链并输出警告。断网前请检查构建日志和图表显示效果。

::: warning 不要在图里写入机密信息
PlantUML 图片地址包含压缩编码后的图表源码。若流程涉及内部系统、令牌或客户信息，请先在本地导出 SVG，再按[普通图片](/markdown#标题图片)的方式引用。
:::
