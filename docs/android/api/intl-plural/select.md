---
type: reference
---

# `Intl.PluralRules`：`select()` 方法

**`select()`** 方法根据这个对象的地区和位数选项，返回给定数字对应的复数词形类别字符串。

## 语法

```
select(number)
```

### 参数

**`number`**

数，或者能按 `Number(value)` 转成数的值。`NaN`、`Infinity` 和 `-Infinity` 返回 `'other'`。

### 返回值

以下字符串之一：`'zero'`、`'one'`、`'two'`、`'few'`、`'many'` 或 `'other'`。

### 异常

**`TypeError`**

在不是 `Intl.PluralRules` 的值上调用：`Intl.PluralRules.prototype.select called on a value that is not an Intl.PluralRules`。

## 示例

```js
const pr = new Intl.PluralRules('ru-RU');
console.log(pr.select(1), pr.select(2), pr.select(5));
```

**结果**：控制台输出 `one few many`。

## 参见

- [`selectRange()`](selectrange.md)
- [`resolvedOptions()`](resolvedoptions.md)
