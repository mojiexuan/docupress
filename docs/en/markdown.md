---
title: Markdown extensions
description: Compare DocuPress Markdown source with the rendered alerts, custom IDs, image sizes, definitions, inline formatting, tables of contents and footnotes.
---

Paste an example into a `.md` file, save it and [rebuild the site](/en/started#build). Each example pairs the source with the result rendered on this very page.

In your own application, use [`createFullMarkdown()`](/en/engine/full) to render these extensions. The standalone engine disables raw HTML by default. Your application handles front matter and internal paths.

## Find an example by task

| What you want to show | Example |
| --- | --- |
| Request parameters and response samples | [ApiDoc reference](/en/writing/apidoc){#apidoc} |
| Pie charts, legends and colors | [ECharts](/en/writing/diagrams#echarts){#echarts} |
| Inline math, fractions and sums | [KaTeX](/en/writing/diagrams#math){#公式} |
| Messages between two participants | [PlantUML sequence diagrams](/en/writing/diagrams#uml){#uml} |
| Specific lines or words | [Highlight lines](/en/writing/code#lines){#在代码块中实现行高亮} |
| Problems on a particular line | [Errors and warnings](/en/writing/code#alerts){#高亮“错误”和“警告”} |
| Changes between two versions | [Code diffs](/en/writing/code#diff){#代码块中的颜色差异} |
| The key steps in a snippet | [Code focus](/en/writing/code#focus){#代码块中聚焦} |

## Page metadata {#gray-matter}

Put YAML front matter at the start of the file, between two lines of `---`. The example below supplies this page's title and description. The theme displays the `title` at the top so you can begin the body with a second-level heading.

```yaml
---
title: Markdown extensions
description: Compare DocuPress Markdown source with the rendered alerts, custom IDs, image sizes, definitions, inline formatting, tables of contents and footnotes.
---
```

If your article already starts with `# A heading`, you can omit `title`. Choose **Copy MD** next to the title to copy the heading and Markdown body. DocuPress removes the front matter and keeps YAML examples in the article. See [YAML configuration](/en/yaml) for sidebar options, update dates and home page content.

## Attributes and anchors {#grammar}

Add a space and `{#id}` to the end of a heading to give it a stable address. This section uses `{#grammar}`, so [`#grammar`](#grammar) will keep working even if the heading changes.

```markdown
### Install dependencies {#install}

[Jump to the installation step](#install) · [Open Getting started in a new tab](/en/started){target="_blank" title="Open Getting started"}
```

### Install dependencies {#install}

[Jump to the installation step](#install) · [Open Getting started in a new tab](/en/started){target="_blank" title="Open Getting started"}

You can combine `.class` and `#id`. This example gives bold text a `status` class and a tooltip. Style `.status` in `.docupress/theme.css`.

```markdown
**Released**{.status title="Available in this version"}
```

**Released**{.status title="Available in this version"}

When several headings share an ID, DocuPress adds `-1`, `-2` and so on to later occurrences. Both the inline table of contents and the page outline use the resulting IDs.

## Links, line breaks and HTML

Internal links can start at the site root or use a path relative to the current article. DocuPress rewrites them at build time and preserves query strings and fragments.

```markdown
[Getting started](/en/started) · [Image sizes on this page](#sizes)
Press <kbd>Ctrl</kbd> + <kbd>S</kbd> to save.
Visit https://doc.chenjiabao.com or email team@example.org.
```

[Getting started](/en/started) · [Image sizes on this page](#sizes)
Press <kbd>Ctrl</kbd> + <kbd>S</kbd> to save.
Visit https://doc.chenjiabao.com or email team@example.org.

A single newline creates a line break. A blank line starts a paragraph. Plain URLs become links, while bare email addresses stay as text. Only build documents from trusted sources because raw HTML becomes part of the page.

## Abbreviations

Declare a term with `*[ABBR]: Full name`. Whenever that abbreviation appears as a separate word, it becomes an `<abbr>` element with a `title`. Hover over either abbreviation below to see its full name.

```markdown
*[HTML]: HyperText Markup Language
*[W3C]: World Wide Web Consortium

HTML describes the structure of a web page. The W3C develops standards for the web.
```

*[HTML]: HyperText Markup Language
*[W3C]: World Wide Web Consortium

HTML describes the structure of a web page. The W3C develops standards for the web.

## GitHub-style alerts

Place the marker on the first line of a blockquote. Start each following line with `>`. The five markers distinguish notes, important information, tips, warnings and cautions.

```markdown
> [!note]
> Feel free to change the example file names.

> [!important]
> Put page metadata at the top of the file.

> [!tip]
> Use a fixed anchor when sharing a link to a section.

> [!warning]
> Update the sidebar after moving a file.

> [!caution]
> The build replaces the previous output directory. Keep source files elsewhere.
```

> [!note]
> Feel free to change the example file names.

> [!important]
> Put page metadata at the top of the file.

> [!tip]
> Use a fixed anchor when sharing a link to a section.

> [!warning]
> Update the sidebar after moving a file.

> [!caution]
> The build replaces the previous output directory. Keep source files elsewhere.

## Custom containers

Enclose the content in a pair of `:::` lines. To set a custom heading, write it after the type on the first line. It can include spaces. Omit it to use the default heading.

```markdown
::: info
The sample project contains two articles.
:::

::: tip
Click the link next to a heading to jump to that section.
:::

::: warning
Check all image paths before publishing.
:::

::: danger
Keep credentials out of public directories.
:::

::: details Show the build command
Run `docupress build docs`.
:::

::: warning Check your Markdown
*Containers support Markdown*, including [internal links](/en/started).
:::
```

::: info
The sample project contains two articles.
:::

::: tip
Click the link next to a heading to jump to that section.
:::

::: warning
Check all image paths before publishing.
:::

::: danger
Keep credentials out of public directories.
:::

::: details Show the build command
Run `docupress build docs`.
:::

::: warning Check your Markdown
*Containers support Markdown*, including [internal links](/en/started).
:::

### Nested containers

Add an extra colon to the outer container so you can see where each level ends. Expand the checklist below to find a tip and a task list inside.

```markdown
:::: details Prepublication checklist
::: tip
Open the home page locally and follow each article link.
:::

- [x] Review article titles
- [ ] Check the layout on a phone
::::
```

:::: details Prepublication checklist
::: tip
Open the home page locally and follow each article link.
:::

- [x] Review article titles
- [ ] Check the layout on a phone
::::

## Definition lists

### Definitions with paragraphs

Give each term its own line, then begin its definition with `: `. Indent additional paragraphs and nested lists by four spaces to keep them within the definition. Terms can include inline formatting.

```markdown
Term 1

: This is the first definition.

Term 2 with *inline formatting*

: This is the second definition.

    This paragraph still belongs to Term 2.

    - First point
    - Second point

Term 3

: This definition starts on one line
and continues on the next.

    You can add a paragraph after a blank line.
```

Term 1

: This is the first definition.

Term 2 with *inline formatting*

: This is the second definition.

    This paragraph still belongs to Term 2.

    - First point
    - Second point

Term 3

: This definition starts on one line
and continues on the next.

    You can add a paragraph after a blank line.

### Compact definitions

Omit the blank line between a term and its definition for a compact list. Use several consecutive lines starting with `: ` to give a term multiple definitions.

```markdown
Source file
: A Markdown file that an author edits.

Output files
: HTML pages that DocuPress builds.
: Images, styles and scripts that DocuPress copies or generates.
```

Source file
: A Markdown file that an author edits.

Output files
: HTML pages that DocuPress builds.
: Images, styles and scripts that DocuPress copies or generates.

## Captioned images {#images}

Place an image in its own paragraph. The text in double quotes becomes the caption. Wrap the image in a link to open another page when readers select it. These examples use the built-in `/favicon.ico` so you can try them without adding files.

```markdown
![DocuPress logo =96x](/favicon.ico "DocuPress")

[![Getting started =96x](/favicon.ico "Choose the logo to read Getting started")](/en/started)
```

![DocuPress logo =96x](/favicon.ico "DocuPress")

[![Getting started =96x](/favicon.ico "Choose the logo to read Getting started")](/en/started)

Markdown images include `loading="lazy"` so the browser can defer loading images outside the viewport. Prefer local files for offline use.

## Image sizes {#sizes}

### Equals sign

Leave a space after the alt text and add `=widthxheight` in pixels. Leave out one value to set just the width or height.

```markdown
![Width and height =100x150](/favicon.ico) ![Width only =100x](/favicon.ico "100 pixels wide") ![Height only =x150](/favicon.ico)
```

![Width and height =100x150](/favicon.ico) ![Width only =100x](/favicon.ico "100 pixels wide") ![Height only =x150](/favicon.ico)

### Vertical bar

For Obsidian-style dimensions, append `|widthxheight` directly to the alt text. A zero leaves that dimension unspecified.

```markdown
![Width and height|100x100](/favicon.ico) ![Width only|100x0](/favicon.ico) ![Height only|0x150](/favicon.ico)
```

![Width and height|100x100](/favicon.ico) ![Width only|100x0](/favicon.ico) ![Height only|0x150](/favicon.ico)

## Inserted text

Wrap new text in pairs of plus signs to produce `<ins>`.

```markdown
This update ++adds offline reading++.
```

This update ++adds offline reading++.

## Highlighting

Surround important words with pairs of equals signs to produce `<mark>`.

```markdown
Copy the ==entire output directory== when you share your site.
```

Copy the ==entire output directory== when you share your site.

## Ruby annotations

Inside braces, use a colon to separate the base text from its pronunciation. Separate the readings for consecutive Chinese characters with vertical bars, in character order.

```markdown
{中国:zhōng|guó}
```

{中国:zhōng|guó}

## Spoilers

Put `!!` on either side of an answer. The default theme reveals the text on hover. The answer remains in the page HTML, so use this for quizzes and spoilers only.

```markdown
What is the chemical formula for water? The answer is !!H~2~O!!.
```

What is the chemical formula for water? The answer is !!H~2~O!!.

## Subscript and superscript

Use tildes for subscripts and carets for superscripts.

```markdown
Water is H~2~O. You can abbreviate nineteenth as 19^th^.
```

Water is H~2~O. You can abbreviate nineteenth as 19^th^.

## Task lists

Start a list item with `[ ]` for a pending task or `[x]` for a completed one. Completed tasks use the theme accent for the checkbox and gray text with a strikethrough. The checkboxes are read-only. Edit the Markdown to update progress.

```markdown
- [x] Write the quick start
- [ ] Check the code examples
```

- [x] Write the quick start
- [ ] Check the code examples

## Emoji 🎉

Put colons around an emoji name. See the [emoji cheat sheet](https://github.com/ikatyang/emoji-cheat-sheet) for more names.

```markdown
:tada: :100:
```

:tada: :100:

## Table of contents

Put `[TOC]` or `[toc]` on its own line. The table follows the heading hierarchy. Expand this example to try the links.

```markdown
::: details Show all headings on this page
[TOC]
:::
```

::: details Show all headings on this page
[TOC]
:::

To show only third-level headings, pass a `level` array to this table. The page outline on the right stays the same.

```markdown
$<toc{"level":[3]}>
```

$<toc{"level":[3]}>

## Footnotes

Insert `[^id]` in the text and define the note in its own paragraph. Indent each additional paragraph by four spaces. If you reference one note several times, the footnote includes a return link for each occurrence.

```markdown
This sentence has a short footnote.[^1]
The second note contains two paragraphs.[^2]
This note[^source] appears twice in the same line.[^source]

[^1]: Here is some extra information.
[^2]: The first paragraph summarizes the result.

    The second paragraph explains the reasoning.
[^source]: Follow a return arrow to go back to the matching reference.
```

This sentence has a short footnote.[^1]
The second note contains two paragraphs.[^2]
This note[^source] appears twice in the same line.[^source]

[^1]: Here is some extra information.
[^2]: The first paragraph summarizes the result.

    The second paragraph explains the reasoning.
[^source]: Follow a return arrow to go back to the matching reference.
