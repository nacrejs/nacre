---
type: reference
native: "-[NSLocale localizedStringForScriptCode:]"
---

# `NSLocale`：`localizedStringForScriptCode()` 方法

**`localizedStringForScriptCode()`** 方法用这个地区的语言说出一个文字代码的名字。

## 语法

```
localizedStringForScriptCode(scriptCode)
```

## 参数

**`scriptCode`**

文字代码，字符串。照字符串转换：数会转成字符串，`null` 和 `undefined` 当空串。

## 返回值

字符串：这个代码的名字，用这个地区的语言写。认不出这个代码时返回 `null`（例如 `'INVALID_SCRIPT'` 实测返回 `null`）；标准的 ISO 未知文字代码 `'Zzzz'` 返回本地化标签（例如在 `zh-Hans-CN` 下返回 `'未知文字'`）。

## 异常

无。

## 示例

```js
console.log(new NSLocale('en_US').localizedStringForScriptCode('Hant'));
```

**结果**：输出 `Traditional Han`。`'Hans'` 给 `Simplified Han`。

## 对应的 iOS API

`-[NSLocale localizedStringForScriptCode:]`。

## 参见

- [`NSLocale`](../ns-locale.md)
- [`scriptCode`](scriptcode.md)
