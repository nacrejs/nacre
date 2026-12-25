---
type: reference
native: "android.widget.TextView#setIncludeFontPadding"
---

# `TextView`：`includeFontPadding` 属性

**`includeFontPadding`** 属性表示是否在第一行上面和最后一行下面留出字体的额外空间。额外空间是字体给超出常规高度的字形预留的位置，比如带重音符号的大写字母、某些语言里上下伸得很长的字。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`true`。
- `true`：留出额外空间，给伸出常规高度的字形留位置。文字的上下各多出一点空白。
- `false`：不留。文字上下的空白更少，视图更矮。
- 写了 [`firstBaselineToTopHeight`](firstbaselinetotopheight.md) 或 [`lastBaselineToBottomHeight`](lastbaselinetobottomheight.md) 时，基线到边的距离还是写进去的数，不受这一项影响。

### 写错时

不报错。值按真假值转换：`1` 得到 `true`，`''` 得到 `false`。

## 示例

```js
const tag = new TextView();
tag.text = 'NEW';
tag.textSize = 12;
tag.includeFontPadding = false;
console.log(tag.includeFontPadding);
```

**结果**：控制台输出 `false`。放进页面后，`tag` 的上下没有字体的额外空间，视图比默认时矮。

## 对应的 Android API

`TextView.setIncludeFontPadding(boolean)` 和 `getIncludeFontPadding()`。

## 参见

- [`firstBaselineToTopHeight`](firstbaselinetotopheight.md)：直接定第一行基线的位置
- [`lineHeight`](lineheight.md)：行高
