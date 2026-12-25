---
type: reference
native: "android.widget.ImageView#setAdjustViewBounds"
---

# `ImageView`：`adjustViewBounds` 属性

**`adjustViewBounds`** 属性表示视图的大小是否按图的宽高比调整。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`false`。
- `true`：排版时让视图的宽高比和图的一样。[`maxWidth`](maxwidth.md)、[`maxHeight`](maxheight.md) 只在这时起作用。一个方向是固定的 dp 或 `'matchParent'`、另一个方向是 `'wrapContent'` 时，`'wrapContent'` 的那个方向按图的比例算出来。
- `false`：视图的大小只由 [`layout`](../view/layout.md) 和图本来的大小决定，图按 [`scaleType`](scaletype.md) 放进视图。
- 写它不改变 [`scaleType`](scaletype.md)：读回的还是写进去的值。

在 Pixel 6（Android 17）上实测：一张 400 × 300 像素、[`density`](../bitmap/density.md) 是 160 的图，`adjustViewBounds` 是 `true`、`maxWidth` 是 50，宽高都是 `'wrapContent'` 时，视图排出来是 49.90 × 37.33 dp：宽是 50 dp 取整成整数像素的结果，高按图的 4:3 跟着宽变小。

### 写错时

不报错。值按真假值转成布尔：`1` 得到 `true`，`'false'` 也得到 `true`。

## 示例

```js
const banner = new ImageView();
banner.layout = { width: 'matchParent', height: 'wrapContent' };
banner.adjustViewBounds = true;
console.log(banner.adjustViewBounds);
```

**结果**：控制台输出 `true`。放进页面、写好 `drawable` 后，`banner` 撑满父视图的宽度，高度按图的宽高比算出来，整张图都看得到、没有留空。

## 对应的 Android API

`ImageView.setAdjustViewBounds(boolean)` 和 `getAdjustViewBounds()`。Java 的 `setAdjustViewBounds(true)` 会把 `scaleType` 改成 `FIT_CENTER`，JS 里不会。

## 参见

- [`maxWidth`](maxwidth.md)、[`maxHeight`](maxheight.md)：限制按比例调整出来的大小
- [`scaleType`](scaletype.md)：图怎么放进视图
- [显示图片](../../guides/images.md)
