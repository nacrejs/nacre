---
type: reference
---

# `Intl.PluralRules`：`resolvedOptions()` 方法

**`resolvedOptions()`** 方法返回这个对象实际使用的地区、规则类型、位数设置以及 `pluralCategories` 数组，默认值已填好。

## 语法

```
resolvedOptions()
```

### 参数

无。

### 返回值

一个新的普通对象，改它不影响原有对象。成员包含 `locale`、`type`、`notation`、`minimumIntegerDigits`、小数位数或有效数字的两项、`pluralCategories`、`roundingIncrement`、`roundingMode`、`roundingPriority`、`trailingZeroDisplay`。

### 异常

**`TypeError`**

在不是 `Intl.PluralRules` 的值上调用：`Intl.PluralRules.prototype.resolvedOptions called on a value that is not an Intl.PluralRules`。

## 示例

```js
const pr = new Intl.PluralRules('ar-EG');
const resolved = pr.resolvedOptions();
console.log(resolved.locale, resolved.type, JSON.stringify(resolved.pluralCategories));
```

**结果**：控制台输出 `ar-EG cardinal ["zero","one","two","few","many","other"]`。

## 参见

- [构造函数](constructor.md)
- [`Intl.PluralRules`](../intl-plural.md)
