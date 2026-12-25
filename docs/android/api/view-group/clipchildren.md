---
type: reference
native: "android.view.ViewGroup#setClipChildren"
---

# `ViewGroup`：`clipChildren` 属性

**`clipChildren`** 属性决定子视图超出容器边界的部分画不画。`true` 时超出的部分被裁掉。

## 值

一个布尔值。

- 可读：是。读回的是写进去的值。
- 可写：是。视图自由时就能写，放进页面之后生效。
- 默认值：`true`，超出的部分不画。
- 写的值照 `Boolean()` 转：`0` 是 `false`，`'false'` 是 `true`（非空字符串）。不会抛。

什么时候子视图会超出容器：

- 子视图的 [`layout`](../view/layout.md) 写了负的外边距，或者固定的宽高比容器大。
- 子视图用 [`translationX`](../view/translationx.md) 挪出去了，或者 [`scaleX`](../view/scalex.md)、[`scaleY`](../view/scaley.md) 放大了。

写成 `false` 之后，超出的部分画在容器外面。但这部分又落在容器的父视图里，父视图的 `clipChildren` 是 `true` 时会被父视图裁掉：要让它一直画到外面，路上每一层容器都写 `false`。

只管画，不管点：画在容器外面的部分点不到。

## 示例

```js
const card = new FrameLayout();
const badge = new View();
card.layout = { width: 120, height: 80 };
badge.layout = { width: 24, height: 24, gravity: ['end', 'top'], margin: { top: -8, end: -8 } };
badge.background = new ColorDrawable('#e53935');
card.addView(badge);
card.clipChildren = false;
console.log(card.clipChildren);
```

**效果**：控制台输出 `false`。`card` 放进页面后，红色的角标一半露在卡片右上角外面；`card` 的父视图也要写 `clipChildren = false`，露出去的部分才看得见。

## 对应的 Android API

`ViewGroup.setClipChildren(boolean)` 和 `getClipChildren()`。

## 参见

- [`clipToPadding`](cliptopadding.md)：子视图画不画进内边距
- [`View`：`clipToOutline`](../view/cliptooutline.md)：按轮廓（比如圆角）裁视图自己
