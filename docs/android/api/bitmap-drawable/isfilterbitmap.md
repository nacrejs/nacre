---
type: reference
native: "android.graphics.drawable.BitmapDrawable#setFilterBitmap"
---

# `BitmapDrawable`：`isFilterBitmap` 属性

**`isFilterBitmap`** 属性表示图被放大或缩小画时，是否在相邻像素之间插值。

## 值

布尔值。

- 可读：是。
- 可写：是。
- 默认值：`true`。
- `true`：插值，缩放后的图更平滑。照片这类图用它。
- `false`：不插值，每个屏幕像素取最近的那个图上的像素。像素画放大后边缘保持清楚，能看到一个个方块。
- 只在图画出来的大小和图本来的大小不一样时才有区别。

### 写错时

不报错。值按真假值转成布尔：`0` 得到 `false`，`'false'` 得到 `true`。

## 示例

```js
const sprite = await AImageDecoder.decodeBitmap('images/sprite.png');
const d = new BitmapDrawable(sprite);
d.isFilterBitmap = false;

const view = new ImageView();
view.layout = { width: 128, height: 128 };
view.drawable = d;
```

**效果**：`view` 放进页面后，像素画放大到 128 × 128 dp，每个像素是一个边缘清楚的方块。

## 对应的 Android API

`BitmapDrawable.setFilterBitmap(boolean)` 和 `isFilterBitmap()`。

## 参见

- [`Bitmap.createScaledBitmap()`](../bitmap/createscaledbitmap.md)：缩放成新图时的 `filter`
- [`BitmapDrawable`](../bitmap-drawable.md)
