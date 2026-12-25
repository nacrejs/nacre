---
type: reference
native: "android.widget.TextView#setLastBaselineToBottomHeight"
---

# `TextView`：`lastBaselineToBottomHeight` 属性

**`lastBaselineToBottomHeight`** 属性是最后一行文字的基线到视图底边的距离，单位是 dp。基线是一行文字排列时所依的那条水平线：`a`、`x` 这类字母的底部落在它上面，`g`、`y` 的下半部分伸到它下面。

写了这个属性，最后一行文字离视图底边多远就固定下来，不随字号和字体变化。设计稿按基线标注间距时用它。

## 值

数（0 或更大，可以是小数），或者 `null`。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`null`，不设。最后一行下面留多少由 [`paddingBottom`](../view/paddingbottom.md) 和字体决定。
- 写了数之后，它盖过 `paddingBottom`：不管先写哪一个，只要它不是 `null`，最后一行的基线就在离底边这么远的地方，`paddingBottom` 不影响位置。`paddingBottom` 读回的还是写进去的数；这一项写回 `null` 之后，`paddingBottom` 重新生效。
- 改了 [`textSize`](textsize.md) 或 [`typeface`](typeface.md)，距离还是写进去的数，不需要重写。
- 跟着 [`fontScaling`](fontscaling.md)：它是 `true`（默认）时，距离和字号一起跟着系统的字体大小放大；是 `false` 时是固定的 dp。
- 读回的是写进去的数。换成屏幕像素时取整，排出来的距离和写的数可能差不到 1 像素。
- 写的距离比字体在基线以下本来就要占的高度还小时，底部的内边距是 0，基线落在字体本身决定的位置，离底边比写的数远。

### 写错时

- 不是有限的数（`'x'`、`NaN`）：抛 `TypeError`，比如 `lastBaselineToBottomHeight: expected a finite number, got "x"`。
- 负数：抛 `RangeError`，比如 `lastBaselineToBottomHeight: -1 is negative; expected 0 or more`。
- 抛了之后值不变。`undefined` 等于 `null`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const caption = new TextView();
  caption.text = '说明文字';
  caption.lastBaselineToBottomHeight = 40;
  caption.addEventListener('layoutchange', () => {
    const frame = caption.frame;
    const baseline = caption.baseline;
    if (frame === null || baseline === null) return;
    console.log(frame.height - baseline);
  });
  root.addView(caption);
  e.activity.contentView = root;
});
```

**结果**：排版之后，控制台输出一个约等于 `40` 的数：视图的高度减去基线到顶边的距离，就是这一行的基线到底边的距离。

```js
const footer = new TextView();
footer.text = '版权所有';
footer.paddingBottom = 4;
footer.lastBaselineToBottomHeight = 20;
footer.lastBaselineToBottomHeight = null;
console.log(footer.paddingBottom);
```

**结果**：控制台输出 `4`。`lastBaselineToBottomHeight` 写回 `null` 之后，底部按 `paddingBottom` 的 4 dp 留空。

## 对应的 Android API

`TextView.setLastBaselineToBottomHeight(int)` 和 `getLastBaselineToBottomHeight()`。Java 收像素，JS 是 dp。Java 是靠改底部的内边距实现的，后写的 `setPadding()` 会覆盖它，改了字号也要重设；Nacre 里只要它不是 `null` 就以它为准，和先后无关，改了字号也保持。

## 参见

- [`firstBaselineToTopHeight`](firstbaselinetotopheight.md)：第一行的基线到顶边的距离
- [`baseline`](baseline.md)：排版后第一行基线的实际位置
- [`lineHeight`](lineheight.md)：行与行之间的距离
