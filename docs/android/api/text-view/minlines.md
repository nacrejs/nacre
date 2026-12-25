---
type: reference
native: "android.widget.TextView#setMinLines"
---

# `TextView`：`minLines` 属性

**`minLines`** 属性是视图至少占几行文字的高度。文字的行数比它少时，视图照样有这么多行高。

## 值

整数，0 或更大。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`0`，高度只按文字实际的行数算。
- 小数向零取整。字符串里的数照常转换。`null` 得到 0。
- 它只影响视图的高度，不改文字。[`lineCount`](linecount.md) 读到的还是文字实际排出的行数：一行字写 `minLines = 2`，`lineCount` 是 `1`。

### 写错时

- 不是有限的数（`'abc'`、`NaN`、`undefined`）：抛 `TypeError`，比如 `minLines: expected a finite number, got "abc"`。
- 负数：抛 `RangeError`，比如 `minLines: -1 is negative; expected 0 or more`。
- 抛了之后值不变。

## 示例

```js
const desc = new TextView();
desc.text = '简介';
desc.minLines = 2;
desc.maxLines = 2;
desc.ellipsize = 'end';
console.log(desc.minLines, desc.maxLines);
```

**结果**：控制台输出 `2 2`。放进页面后，`desc` 不管文字多长都正好占两行的高度，列表里一排卡片的高度一致。

## 对应的 Android API

`TextView.setMinLines(int)` 和 `getMinLines()`。Java 的 `setLines(n)` 写成 `minLines` 和 `maxLines` 都是 `n`。

## 参见

- [`maxLines`](maxlines.md)：最多显示几行
- [`lineCount`](linecount.md)：实际排出了几行
