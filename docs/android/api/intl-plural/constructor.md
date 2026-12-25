---
type: reference
---

# `Intl.PluralRules()` 构造函数

**`Intl.PluralRules()`** 构造函数按给的地区和选项建一个复数规则对象。

## 语法

```
new Intl.PluralRules()
new Intl.PluralRules(locales)
new Intl.PluralRules(locales, options)
```

### 参数

**`locales`**

可选。地区标签字符串，或地区标签数组，不传或 `undefined` 时用系统首选语言。

**`options`**

可选配置对象：

- **`localeMatcher`**：`'best fit'`（默认）或 `'lookup'`。
- **`type`**：`'cardinal'`（基数，默认）或 `'ordinal'`（序数）。
- **`notation`**：`'standard'`（默认）。写 `'scientific'`、`'engineering'`、`'compact'` 时抛 `RangeError`。
- **`minimumIntegerDigits`**：`1` 到 `21`，默认 `1`。
- **`minimumFractionDigits`**：`0` 到 `100`，未设有效数字时默认 `0`。
- **`maximumFractionDigits`**：`0` 到 `100`，未设有效数字时默认 `Math.max(minimumFractionDigits, 3)`。
- **`minimumSignificantDigits`**、**`maximumSignificantDigits`**：`1` 到 `21`。

### 返回值

新建的 `Intl.PluralRules`。

### 异常

**`TypeError`**

- 不用 `new` 当函数调用：`Constructor Intl.PluralRules requires 'new'`。
- `options` 写 `null`：`options must be an object, got null`。

**`RangeError`**

- 地区标签非法或选项取值超出范围。
- 用到当前运行时不支持的选项，例如非 `'standard'` 的 `notation`、非 `1` 的 `roundingIncrement`、非 `'halfExpand'` 的 `roundingMode`、非 `'auto'` 的 `roundingPriority` 或 `trailingZeroDisplay`。

## 示例

```js
const pr = new Intl.PluralRules('en-US', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 2,
});
console.log(pr.select(1), pr.select(2));
```

**结果**：控制台输出 `other other`（因为保留了至少一位小数 `1.0` 在英语基数下属于 `other`）。

## 参见

- [`Intl.PluralRules`](../intl-plural.md)
- [`resolvedOptions()`](resolvedoptions.md)
