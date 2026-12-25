---
type: reference
---

# `Intl.PluralRules.supportedLocalesOf()` 静态方法

**`Intl.PluralRules.supportedLocalesOf()`** 静态方法从给的地区里挑出系统有数据的。

## 语法

```
Intl.PluralRules.supportedLocalesOf(locales)
Intl.PluralRules.supportedLocalesOf(locales, options)
```

### 参数

**`locales`**

地区标签，或者地区标签的数组。规则同[构造函数](constructor.md)。

**`options`**

可选，包含 `localeMatcher`（`'best fit'` 或 `'lookup'`）。

### 返回值

字符串数组，是规范写法的地区标签。系统没有数据的地区不在里面。

### 异常

同[构造函数](constructor.md#异常)里关于 `locales` 和 `localeMatcher` 的几条。

## 示例

```js
console.log(JSON.stringify(Intl.PluralRules.supportedLocalesOf(['zh-CN', 'xx', 'en-us'])));
```

**结果**：控制台输出 `["zh-CN","en-US"]`。

## 参见

- [`Intl.PluralRules`](../intl-plural.md)
- [`Intl.NumberFormat.supportedLocalesOf()`](../intl/supportedlocalesof.md)
