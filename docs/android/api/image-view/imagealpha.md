---
type: reference
native: "android.widget.ImageView#setImageAlpha"
---

# `ImageView`：`imageAlpha` 属性

**`imageAlpha`** 属性是 `ImageView` 里那张图的不透明度。它只作用于 [`drawable`](drawable.md)，不影响视图的背景。

## 值

数，0 到 1，可以是小数。0 是完全透明，1 是完全不透明。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`1`。
- 视图的 [`alpha`](../view/alpha.md) 让整个视图（背景和图）一起变透明；`imageAlpha` 只让图变透明，背景不变。
- 同一个动图用在好几个 `ImageView` 上时，每个 `ImageView` 的 `imageAlpha` 各管各的。

### 写错时

- 不是有限的数（`'x'`、`NaN`）：抛 `TypeError`，比如 `imageAlpha: expected a finite number, got "x"`。
- 不在 0 到 1 之间：抛 `RangeError`，比如 `imageAlpha: expected a number between 0 and 1, got 128`。
- 抛了之后值不变。

## 示例

```js
const watermark = new ImageView();
watermark.imageAlpha = 0.3;
console.log(watermark.imageAlpha);
```

**结果**：控制台输出 `0.3`。放进页面、写好 `drawable` 后，图只有 30% 的不透明度，后面的内容透得过来。

## 对应的 Android API

`ImageView.setImageAlpha(int)` 和 `getImageAlpha()`。Java 的范围是 0 到 255，这里是 0 到 1：Java 的 `setImageAlpha(128)` 写成 `imageAlpha = 0.5`。

## 参见

- [`colorFilter`](colorfilter.md)：给图上色
- [`View`：`alpha`](../view/alpha.md)：整个视图的不透明度
- [`Drawable`：`alpha`](../drawable/alpha.md)：`Drawable` 自己的不透明度
