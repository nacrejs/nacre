---
type: reference
native: "android.view.View#setClipToOutline"
---

# `View`：`clipToOutline` 属性

**`clipToOutline`** 属性表示视图画的内容是否裁到它的轮廓（[`outlineProvider`](outlineprovider.md)）以内。背景是圆角矩形时，打开它就能让图片、子视图也有圆角。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`false`，内容照常画，超出轮廓的部分也画。
- `true`：超出轮廓的部分不画。轮廓是 `'none'` 时不裁。

### 写错时

不报错。值按真假值转换：`0` 得到 `false`；字符串 `'false'` 不是空串，得到 `true`。

## 示例

```js
const card = new LinearLayout();
const bg = new GradientDrawable();
bg.color = '#ffffff';
bg.cornerRadius = 16;
card.background = bg;
card.clipToOutline = true;
const cover = new ImageView();
card.addView(cover);
console.log(card.clipToOutline);
```

**结果**：控制台输出 `true`。放进页面后，`cover` 的图片在卡片的四个角也跟着圆角被裁掉。

## 对应的 Android API

`View.setClipToOutline(boolean)` 和 `getClipToOutline()`。

## 参见

- [`outlineProvider`](outlineprovider.md)：轮廓从哪来
- [`GradientDrawable`：`cornerRadius`](../gradient-drawable/cornerradius.md)：圆角
