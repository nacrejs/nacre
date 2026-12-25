---
type: reference
native: "android.widget.TextView#setMarqueeRepeatLimit"
---

# `TextView`：`marqueeRepeatLimit` 属性

**`marqueeRepeatLimit`** 属性是跑马灯滚几遍。跑马灯是 [`ellipsize`](ellipsize.md) 写成 `'marquee'` 时，一行放不下的文字在视图里横着滚动显示。

## 值

整数（0 或更大），或者 `Infinity`。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`3`。
- `Infinity`：一直滚，不停。
- 小数向零取整：写 `'2.7'` 读回 `2`。字符串里的数照常转换，`'Infinity'` 得到 `Infinity`。
- 只在 `ellipsize` 是 `'marquee'` 时起作用。

### 写错时

- 不是有限的数，也不是 `Infinity`（`'abc'`、`NaN`、`-Infinity`、`undefined`）：抛 `TypeError`，比如 `marqueeRepeatLimit: expected a finite number, got NaN`。
- 负数：抛 `RangeError`，比如 `marqueeRepeatLimit: expected a number not less than 0 or Infinity, got -1`。一直滚写 `Infinity`，不写 `-1`。
- 抛了之后值不变。

## 示例

```js
const ticker = new TextView();
ticker.text = '快讯：今天的收盘价已经更新，点这里查看各个品种的涨跌和成交量';
ticker.maxLines = 1;
ticker.ellipsize = 'marquee';
ticker.marqueeRepeatLimit = Infinity;
console.log(ticker.marqueeRepeatLimit);
```

**结果**：控制台输出 `Infinity`。跑马灯滚起来之后一直滚，不停。

## 对应的 Android API

`TextView.setMarqueeRepeatLimit(int)` 和 `getMarqueeRepeatLimit()`。Java 的 `-1`（一直滚）写成 `Infinity`。

## 参见

- [`ellipsize`](ellipsize.md)：写成 `'marquee'` 打开跑马灯
- [`maxLines`](maxlines.md)：最多显示几行
