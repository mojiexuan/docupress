---
title: 接口文档
description: 用 ApiDoc 指令生成接口卡片，展示请求头、参数、请求体、成功和错误响应，并为 JSON 示例添加语法高亮。
---

在 Markdown 正文中用 `@apiStart` 和 `@apiEnd` 包住一个接口。DocuPress 会把字段整理成表格，把示例格式化成代码块。读者打开文档时，页面只展示这些内容，不会向接口发送请求。

## 第一个接口 {#apidoc}

每条指令占一行。复制下面的内容到文章中，保留首尾标记，不要把它们放进代码围栏。

```markdown
@apiStart
@apiName 获取用户
@apiMethod GET
@apiPath /api/users/{id}
@apiVersion 1.0
@apiDescription 按用户 ID 查询公开资料。
@apiParam {number} [id=1] <required> 用户 ID
@apiHeader {string} [Authorization] Bearer Token
@apiSuccess {number} [id] 用户 ID
@apiSuccess {string} [name] 用户名
@apiSuccessExample {json}
{
  "id": 1,
  "name": "张三"
}
@apiError {number} [code] 错误码
@apiError {string} [message] 错误信息
@apiErrorExample {json}
{
  "code": 1,
  "message": "用户不存在"
}
@apiEnd
```

@apiStart
@apiName 获取用户
@apiMethod GET
@apiPath /api/users/{id}
@apiVersion 1.0
@apiDescription 按用户 ID 查询公开资料。
@apiParam {number} [id=1] <required> 用户 ID
@apiHeader {string} [Authorization] Bearer Token
@apiSuccess {number} [id] 用户 ID
@apiSuccess {string} [name] 用户名
@apiSuccessExample {json}
{
  "id": 1,
  "name": "张三"
}
@apiError {number} [code] 错误码
@apiError {string} [message] 错误信息
@apiErrorExample {json}
{
  "code": 1,
  "message": "用户不存在"
}
@apiEnd

## 请求体与必填字段 {#body}

查询接口把用户 ID 写在路径中。登录接口则用 `@apiBody` 列出请求体里的 `username` 和 `password`，两个字段都需要填写。示例只描述字段，不需要提供真实的密码或令牌。

```markdown
@apiStart
@apiName 用户登录
@apiMethod POST
@apiPath /api/login
@apiVersion 1.0
@apiDescription 校验用户名和密码，返回会话的有效时长。
@apiHeader {string} [Content-Type=application/json] 请求体格式
@apiBody {string} [username] <required> 用户名
@apiBody {string} [password] <required> 密码
@apiSuccess {number} [expiresIn] 有效时长，单位为秒
@apiSuccessExample {json}
{ "expiresIn": 3600 }
@apiEnd
```

@apiStart
@apiName 用户登录
@apiMethod POST
@apiPath /api/login
@apiVersion 1.0
@apiDescription 校验用户名和密码，返回会话的有效时长。
@apiHeader {string} [Content-Type=application/json] 请求体格式
@apiBody {string} [username] <required> 用户名
@apiBody {string} [password] <required> 密码
@apiSuccess {number} [expiresIn] 有效时长，单位为秒
@apiSuccessExample {json}
{ "expiresIn": 3600 }
@apiEnd

## 字段写法 {#fields}

以 `@apiParam {number} [id=1] <required> 用户 ID` 为例，按下面的顺序填写。

| 部分 | 含义 | 省略时的结果 |
| --- | --- | --- |
| `@apiParam` | 选择请求参数表 | 没有指令的普通行不会生成字段 |
| `{number}` | 字段的数据类型，也可以写 `{string}` 等 | 缺少类型时跳过这一行 |
| `[id=1]` | 字段名为 `id`，默认值为 `1` | 不指定默认值时写 `[id]`，缺少方括号时跳过这一行 |
| `<required>` | 在“是否必填”一列显示“是” | 显示“否” |
| 用户 ID | 字段说明 | 说明列留空 |

一个字段占一行。要添加第二个字段，重复写相同的指令即可。默认值和必填标记分别控制两列的展示，DocuPress 不校验业务数据。

## 指令速查 {#directives}

| 指令 | 在卡片中的位置与作用 |
| --- | --- |
| `@apiStart`、`@apiEnd` | 分别独占一行，标记一张卡片的起点和终点 |
| `@apiName` | 顶部的接口名称 |
| `@apiVersion` | 名称旁的版本标记，需要同时写出接口名称 |
| `@apiMethod` | 请求方法，自动转为大写 |
| `@apiPath` | 请求路径，保留 `{id}` 这类占位符 |
| `@apiDescription` | 接口说明 |
| `@apiHeader` | 请求头表 |
| `@apiParam` | 路径参数或查询参数表 |
| `@apiBody` | 请求体表 |
| `@apiSuccess` | 成功响应字段表 |
| `@apiSuccessExample` | 成功响应示例 |
| `@apiError` | 失败响应字段表 |
| `@apiErrorExample` | 失败响应示例 |

请求方法支持 `GET`、`POST`、`PUT`、`DELETE`、`PATCH`、`OPTIONS`、`HEAD`、`CONNECT`、`TRACE` 和 `ALL`。没有填写或无法识别时显示 `ALL`。没有字段的表格会自动省略。

## 响应示例 {#examples}

在 `@apiSuccessExample` 或 `@apiErrorExample` 后用花括号写语言名称，从下一行开始写内容。遇到下一条 `@api` 指令或结束标记时，示例结束。成功和失败各保留一个示例。

下面的接口返回纯文本，两种结果直接相邻。省略语言时按普通文本展示，示例中的尖括号也会原样显示。

```markdown
@apiStart
@apiName 健康检查
@apiMethod GET
@apiPath /health
@apiSuccessExample {text}
OK
@apiErrorExample
Service <worker> unavailable
@apiEnd
```

@apiStart
@apiName 健康检查
@apiMethod GET
@apiPath /health
@apiSuccessExample {text}
OK
@apiErrorExample
Service <worker> unavailable
@apiEnd

::: tip 代码没有着色时
接口响应示例由 Highlight.js 处理。未识别的语言按纯文本展示。要在文章里演示逐行修改或标记重点，请使用支持 Shiki 的[普通代码块](/writing/code)。
:::

如果页面显示了整段指令，请检查 `@apiEnd` 是否独占一行，以及示例外层是否还有代码围栏。
