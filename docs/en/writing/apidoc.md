---
title: API documentation
description: Generate API cards with headers, parameters, request bodies and highlighted examples of successful and failed responses.
---

Wrap each endpoint in `@apiStart` and `@apiEnd`. DocuPress renders field tables and example code blocks. Opening the page sends no requests to the documented API.

## Your first endpoint {#apidoc}

Use one directive per line. Copy the contents into an article, including the opening and closing markers. Leave the surrounding Markdown fence out of your file.

```markdown
@apiStart
@apiName Get user
@apiMethod GET
@apiPath /api/users/{id}
@apiVersion 1.0
@apiDescription Look up public profile details by user ID.
@apiParam {number} [id=1] <required> User ID
@apiHeader {string} [Authorization] Bearer Token
@apiSuccess {number} [id] User ID
@apiSuccess {string} [name] Username
@apiSuccessExample {json}
{
  "id": 1,
  "name": "Sam"
}
@apiError {number} [code] Error code
@apiError {string} [message] Error message
@apiErrorExample {json}
{
  "code": 1,
  "message": "User not found"
}
@apiEnd
```

@apiStart
@apiName Get user
@apiMethod GET
@apiPath /api/users/{id}
@apiVersion 1.0
@apiDescription Look up public profile details by user ID.
@apiParam {number} [id=1] <required> User ID
@apiHeader {string} [Authorization] Bearer Token
@apiSuccess {number} [id] User ID
@apiSuccess {string} [name] Username
@apiSuccessExample {json}
{
  "id": 1,
  "name": "Sam"
}
@apiError {number} [code] Error code
@apiError {string} [message] Error message
@apiErrorExample {json}
{
  "code": 1,
  "message": "User not found"
}
@apiEnd

## Request bodies and required fields {#body}

The lookup endpoint takes an ID in its path. The login endpoint below uses `@apiBody` for two required fields, `username` and `password`. Only describe the fields. Keep actual passwords and tokens out of examples.

```markdown
@apiStart
@apiName Sign in
@apiMethod POST
@apiPath /api/login
@apiVersion 1.0
@apiDescription Check credentials and return the session lifetime.
@apiHeader {string} [Content-Type=application/json] Request body format
@apiBody {string} [username] <required> Username
@apiBody {string} [password] <required> Password
@apiSuccess {number} [expiresIn] Lifetime in seconds
@apiSuccessExample {json}
{ "expiresIn": 3600 }
@apiEnd
```

@apiStart
@apiName Sign in
@apiMethod POST
@apiPath /api/login
@apiVersion 1.0
@apiDescription Check credentials and return the session lifetime.
@apiHeader {string} [Content-Type=application/json] Request body format
@apiBody {string} [username] <required> Username
@apiBody {string} [password] <required> Password
@apiSuccess {number} [expiresIn] Lifetime in seconds
@apiSuccessExample {json}
{ "expiresIn": 3600 }
@apiEnd

## Field syntax {#fields}

Read `@apiParam {number} [id=1] <required> User ID` from left to right.

| Part | Meaning | If omitted |
| --- | --- | --- |
| `@apiParam` | Adds a row to the parameter table | Plain lines add no field |
| `{number}` | Data type, for example `{string}` | The parser skips the row |
| `[id=1]` | A field named `id` with default `1` | Use `[id]` without a default. Missing brackets skip the row. |
| `<required>` | Marks the field as required | The field is optional |
| User ID | Field description | Blank description |

Repeat a directive for additional fields. Defaults and required flags appear separately. The renderer documents these values without validating business rules.

## Directive reference {#directives}

| Directive | Effect |
| --- | --- |
| `@apiStart` and `@apiEnd` | Begin and end a card, each on its own line |
| `@apiName` | Endpoint name |
| `@apiVersion` | Version next to the name, which must also be present |
| `@apiMethod` | HTTP method, converted to uppercase |
| `@apiPath` | Request path, including placeholders such as `{id}` |
| `@apiDescription` | Endpoint description |
| `@apiHeader` | Request headers |
| `@apiParam` | Path or query parameters |
| `@apiBody` | Request body fields |
| `@apiSuccess` | Success response fields |
| `@apiSuccessExample` | Example success response |
| `@apiError` | Error response fields |
| `@apiErrorExample` | Example error response |

Supported methods are `GET`, `POST`, `PUT`, `DELETE`, `PATCH`, `OPTIONS`, `HEAD`, `CONNECT`, `TRACE` and `ALL`. Missing or unknown methods display as `ALL`. Empty tables are omitted.

## Response examples {#examples}

Add a language in braces after `@apiSuccessExample` or `@apiErrorExample`. Start the payload on the next line. It ends at the next `@api` directive or closing marker. Each card keeps one success and one error example.

The following endpoint returns plain text. Leaving the language out also gives plain text and preserves angle brackets.

```markdown
@apiStart
@apiName Health check
@apiMethod GET
@apiPath /health
@apiSuccessExample {text}
OK
@apiErrorExample
Service <worker> unavailable
@apiEnd
```

@apiStart
@apiName Health check
@apiMethod GET
@apiPath /health
@apiSuccessExample {text}
OK
@apiErrorExample
Service <worker> unavailable
@apiEnd

::: tip When highlighting is missing
API examples use Highlight.js, which falls back to plain text for unknown languages. For line highlights or comparisons use [Shiki code blocks](/en/writing/code).
:::

If the page displays the directives literally, check that `@apiEnd` occupies its own line and that the card sits outside a code fence.
