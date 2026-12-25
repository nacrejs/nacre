---
type: reference
native: "android.widget.TextView#setLineHeight"
---

# `TextView`：`lineHeight` 属性

**`lineHeight`** 属性是行高：相邻两行文字之间的距离，单位是 dp。文字每多一行，视图就高出一个行高。

## 值

数（0 或更大，可以是小数），或者 `null`。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`null`，用字体自己的行高。字体自己的行高随字号变化：在 Pixel 6（Android 17）上，30 dp 的字大约是 35 dp。
- 写了数之后，行高固定是这个数，和字号、字体无关：改了 [`textSize`](textsize.md) 或 [`typeface`](typeface.md)，行高还是写进去的数，不需要重写。
- 跟着 [`fontScaling`](fontscaling.md)：它是 `true`（默认）时，行高和字号一起跟着系统的字体大小放大；是 `false` 时行高是固定的 dp。
- 读回的是写进去的数，不随系统的字体大小变化。
- 写回 `null`，回到字体自己的行高。

### 写错时

- 不是有限的数（`'x'`、`NaN`）：抛 `TypeError`，比如 `lineHeight: expected a finite number, got "x"`。
- 负数：抛 `RangeError`，比如 `lineHeight: -1 is negative; expected 0 or more`。
- 抛了之后值不变。`undefined` 等于 `null`。

## 示例

```js
const body = new TextView();
body.text = '第一行\n第二行\n第三行';
body.textSize = 16;
body.lineHeight = 24;
body.textSize = 18;
console.log(body.lineHeight);
```

**结果**：控制台输出 `24`。放进页面后，三行文字的行与行之间都是 24 dp，改了字号也不变；三行比一行高出 48 dp。

```js
const note = new TextView();
note.text = '说明';
note.lineHeight = 30;
note.lineHeight = null;
console.log(note.lineHeight);
```

**结果**：控制台输出 `null`。`note` 回到字体自己的行高。

## 对应的 Android API

`TextView.setLineHeight(int unit, float lineHeight)` 和 `getLineHeight()`。`fontScaling` 是 `true` 时相当于用 `COMPLEX_UNIT_SP` 设，`false` 时用 `COMPLEX_UNIT_DIP`。Java 里 `setLineHeight` 按当时的字号换算成行距，改了字号之后行高跟着变；Nacre 里行高保持写进去的值。

## 参见

- [`textSize`](textsize.md)：字号
- [`firstBaselineToTopHeight`](firstbaselinetotopheight.md)、[`lastBaselineToBottomHeight`](lastbaselinetobottomheight.md)：第一行和最后一行到上下边的距离
- [`fontScaling`](fontscaling.md)：跟不跟着系统的字体大小
