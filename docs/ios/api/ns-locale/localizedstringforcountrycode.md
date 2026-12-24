---
type: reference
native: "-[NSLocale localizedStringForCountryCode:]"
---

# `NSLocale`：`localizedStringForCountryCode()` 方法

**`localizedStringForCountryCode()`** 方法用这个地区的语言说出一个国家或地区代码的名字。

## 语法

```
localizedStringForCountryCode(countryCode)
```

## 参数

**`countryCode`**

国家或地区代码，字符串。照字符串转换：数会转成字符串，`null` 和 `undefined` 当空串。

## 返回值

字符串：这个代码的名字，用这个地区的语言写。认不出这个代码时返回 `null`（例如 `'INVALID_CTRY'` 实测返回 `null`）；标准的 ISO 未知地区代码 `'ZZ'` 返回本地化标签（例如在 `zh-Hans-CN` 下返回 `'未知地区'`）。

## 异常

无。

## 示例

```js
console.log(new NSLocale('en_US').localizedStringForCountryCode('JP'));
```

**结果**：输出 `Japan`。

## 对应的 iOS API

`-[NSLocale localizedStringForCountryCode:]`。

## 参见

- [`NSLocale`](../ns-locale.md)
- [`regionCode`](regioncode.md)
