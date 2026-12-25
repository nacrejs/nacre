---
type: reference
---

# `Intl.PluralRules`：`selectRange()` 方法

**`selectRange()`** 方法在标准里用来判断一个数字范围的复数类别。在这里调用时抛 `TypeError`。

## 语法

```
selectRange(start, end)
```

### 参数

标准规定的范围起止值。这里不读参数，直接抛。

### 返回值

没有。总是抛异常。

### 异常

**`TypeError`**

- 在 `Intl.PluralRules` 上调用：`Intl.PluralRules.prototype.selectRange is not supported by this runtime`。
- 在非 `Intl.PluralRules` 上调用：`Intl.PluralRules.prototype.selectRange called on a value that is not an Intl.PluralRules`。

## 示例

```js
try {
  new Intl.PluralRules('en-US').selectRange(1, 5);
} catch (err) {
  console.log(String(err));
}
```

**结果**：输出 `TypeError: Intl.PluralRules.prototype.selectRange is not supported by this runtime`。

## 参见

- [`select()`](select.md)
