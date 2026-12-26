---
type: reference
native: NSHTTPCookie
---

# `NSHTTPCookie`

**`NSHTTPCookie`** 表示一条原生 HTTP cookie，用于和 [`WKHTTPCookieStore`](wk-http-cookie-store.md) 配合读写。

**继承关系**：`EventTarget` → `NSObject` → `NSHTTPCookie`

## 构造函数

```js
new NSHTTPCookie(properties)
```

`properties` 为对象（`NSHTTPCookieProperties`）：

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `name` | 是 | cookie 名字 |
| `value` | 是 | cookie 值 |
| `domain` | 否 | 生效域名（未给 `originURL` 时应提供 `domain` 与 `path`） |
| `path` | 否 | 生效路径，如 `'/'` |
| `originURL` | 否 | 来源地址（字符串或 [`URL`](url.md)） |
| `secure` | 否 | 布尔值，是否仅限 HTTPS 发送 |
| `expiresDate` | 否 | 过期时间（`Date`） |
| `sameSitePolicy` | 否 | `'strict'` 或 `'lax'` |

缺少必需属性或属性格式无效（导致系统无法构造 cookie）时抛 `TypeError`。

## 实例属性

以下属性均为只读：

| 属性 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `string` | cookie 名字 |
| `value` | `string` | cookie 值 |
| `domain` | `string` | 域名 |
| `path` | `string` | 路径 |
| `isSessionOnly` | `boolean` | 是否仅在本次会话内有效 |
| `isSecure` | `boolean` | 是否仅在 HTTPS 请求里发送 |
| `isHTTPOnly` | `boolean` | 是否对网页里的 `document.cookie` 隐藏 |
| `expiresDate` | `Date \| null` | 过期时间；会话 cookie 为 `null` |
| `sameSitePolicy` | `'strict' \| 'lax' \| null` | SameSite 策略 |

## 示例

```js
const cookie = new NSHTTPCookie({
  name: 'sid',
  value: 'xyz',
  domain: 'example.com',
  path: '/',
  secure: true,
  expiresDate: new Date(Date.now() + 86400_000),
  sameSitePolicy: 'lax',
});
```

## 对应的 iOS API

`Foundation.NSHTTPCookie`。

## 参见

- [`WKHTTPCookieStore`](wk-http-cookie-store.md)
- [管理网页的登录状态](../guides/web-login.md)
