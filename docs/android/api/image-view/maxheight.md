---
type: reference
native: "android.widget.ImageView#setMaxHeight"
---

# `ImageView`：`maxHeight` 属性

**`maxHeight`** 属性是 [`adjustViewBounds`](adjustviewbounds.md) 按图的比例调整视图大小时，视图最多能有多高，单位是 [dp](../units.md)。

## 值

数，0 或更大，可以是小数；或者 `null`。

- 可读：是。读回的是写进去的 dp 数。
- 可写：是。视图自由时也能写。
- 默认值：`null`，不限高度。
- 只在 `adjustViewBounds` 是 `true` 时起作用。是 `false` 时写了也不影响排版。
- 高度被它限住时，宽度按图的宽高比跟着变小。
- 交给系统时按四舍五入换成整数像素，不是 0 的值至少是 1 像素。见[单位](../units.md#小数)。

### 写错时

- 不是有限的数（`'abc'`、`NaN`）：抛 `TypeError`，比如 `maxHeight: expected a finite number, got "abc"`。
- 负数：抛 `RangeError`，比如 `maxHeight: expected a number not less than 0, got -1`。
- 抛了之后值不变。字符串里的数照常转换：`'50'` 得到 50。`undefined` 等于 `null`。

## 示例

```js
const poster = new ImageView();
poster.layout = { width: 'wrapContent', height: 'wrapContent' };
poster.adjustViewBounds = true;
poster.maxHeight = 200;
poster.maxHeight = null;
console.log(poster.maxHeight);
```

**结果**：控制台输出 `null`。写 `null` 去掉了高度的限制。

## 对应的 Android API

`ImageView.setMaxHeight(int)` 和 `getMaxHeight()`。Java 的单位是像素，这里是 dp；Java 用 `Integer.MAX_VALUE` 表示不限，这里是 `null`。

## 参见

- [`maxWidth`](maxwidth.md)：限制宽度
- [`adjustViewBounds`](adjustviewbounds.md)：按图的比例调整视图大小
