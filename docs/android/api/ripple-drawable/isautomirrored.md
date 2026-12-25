---
type: reference
native: "android.graphics.drawable.LayerDrawable#setAutoMirrored"
---

# `RippleDrawable`：`isAutoMirrored` 属性

**`isAutoMirrored`** 属性表示用着它的视图从右往左排时，是否把这个 [`RippleDrawable`](../ripple-drawable.md) 左右翻过来画。

## 值

布尔值。

- 可读：是。
- 可写：是。随时能写，和 `RippleDrawable` 有没有用在视图上无关。
- 默认值：`false`。
- `true`：视图的 [`layoutDirection`](../view/layoutdirection.md) 算出来是从右往左时（写了 `'rtl'`，或者跟着从右往左写的系统语言），左右翻过来画；从左往右时照原样画。
- `false`：不管方向，都照原样画。
- 只有 JS 自己会改它，所以没有变化事件。

### 写错时

不报错。值按真假值转成布尔：`0` 得到 `false`，`'false'` 得到 `true`。

## 示例

```js
const ripple = new RippleDrawable('#00000020');
ripple.isAutoMirrored = true;
console.log(ripple.isAutoMirrored);
```

**结果**：控制台输出 `true`。

## 对应的 Android API

`RippleDrawable` 从 `LayerDrawable` 继承的 `setAutoMirrored(boolean)` 和 `isAutoMirrored()`。

## 参见

- [`View`：`layoutDirection`](../view/layoutdirection.md)：视图按哪个方向排版
- [`BitmapDrawable`：`isAutoMirrored`](../bitmap-drawable/isautomirrored.md)
