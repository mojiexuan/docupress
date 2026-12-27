---
title: Charts, math and diagrams
description: Render responsive ECharts SVGs, typeset math with KaTeX and distribute PlantUML sequence diagrams online or offline.
---

Use [ECharts](#echarts) for comparisons, [KaTeX](#math) for math and [PlantUML](#uml) for sequences of messages. Paste the examples directly into the Markdown body.

## ECharts {#echarts}

Place the ECharts `option` object between `@chartStart` and `@chartEnd` on separate lines. This pie chart compares five sample traffic sources. Change the values in `data` and rebuild to see the new proportions.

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

DocuPress builds two SVGs per chart, 800 × 500 and 500 × 800. Browsers with container queries select the portrait version in narrow columns. A white background keeps dark labels legible in dark mode. The example retains `tooltip` and `emphasis` for comparison with ECharts examples. The static page runs no ECharts instance, so hover tooltips are unavailable. Include essential information in labels or the text.

### Label exact values {#labels}

Set `label.show` to display figures offline and in print. This bar chart shows the top three sources, places counts above the bars and sets their fill with `color`.

```markdown
@chartStart
{
  backgroundColor: '#fff',
  title: { text: 'Top three traffic sources', left: 'center' },
  color: ['#087F86'],
  grid: { left: 64, right: 28, top: 78, bottom: 48 },
  xAxis: { type: 'category', data: ['Search', 'Direct', 'Email'] },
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
  title: { text: 'Top three traffic sources', left: 'center' },
  color: ['#087F86'],
  grid: { left: 64, right: 28, top: 78, bottom: 48 },
  xAxis: { type: 'category', data: ['Search', 'Direct', 'Email'] },
  yAxis: { type: 'value', max: 1200 },
  series: [{
    type: 'bar',
    barMaxWidth: 82,
    data: [1048, 735, 580],
    label: { show: true, position: 'top', fontSize: 16 }
  }]
}
@chartEnd

The configuration uses JSON5, which supports single quotes, unquoted identifier keys and trailing commas. From the [Apache ECharts gallery](https://echarts.apache.org/examples/en/index.html), copy just the object. Remove `option =`, variable references and functions. A parse failure or missing end marker leaves the source visible for troubleshooting.

## KaTeX equations {#math}

### Inline math

Enclose an expression in single dollar signs with no space inside the delimiters. Both formulas stay in the line of text.

```markdown
Euler's identity is $e^{i\pi}+1=0$. The real plane is denoted by $\mathbb{R}^2$.
```

Euler's identity is $e^{i\pi}+1=0$. The real plane is denoted by $\mathbb{R}^2$.

### Display math

Put `$$` on separate lines around the equation. In `aligned`, use `&` to mark the alignment position and `\\` to start a new line. Below we compute the $r$th derivative of $f(\omega)=y^\omega/\omega$ for $y>0$, $\omega\ne0$ and positive integer $r$.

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

The site includes the styles and fonts. Portable mode embeds WOFF2 fonts in the stylesheet for local reading. See [KaTeX supported functions](https://katex.org/docs/supported.html) and the [symbol index](https://katex.org/docs/support_table.html).

## PlantUML sequence diagrams {#uml}

Put the messages between `@startuml` and `@enduml`. Draw an arrow from sender to recipient and write the message after the colon. Here Bob greets Alice.

```markdown
@startuml
Bob -> Alice : hello
@enduml
```

@startuml
Bob -> Alice : hello
@enduml

### When the image needs a connection

- **Static builds** link to the PlantUML service. The reader's browser requests an SVG when opening the article.
- **Portable builds** try to download the image during the build. Success gives a local file. Failure keeps the original link and prints a warning. Check the logs and the rendered diagram before disconnecting.

::: warning Keep sensitive information out of diagrams
The image URL includes compressed, encoded source. For internal systems, tokens or customer information, generate the SVG locally and reference it as a [regular image](/en/markdown#images).
:::
