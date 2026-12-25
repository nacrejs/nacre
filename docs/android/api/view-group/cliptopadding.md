---
type: reference
native: "android.view.ViewGroup#setClipToPadding"
---

# `ViewGroup`：`clipToPadding` 属性

**`clipToPadding`** 属性决定子视图画不画进容器的内边距。`true` 时子视图只画在内边距里面的区域，伸进内边距的部分被裁掉。

## 值

一个布尔值。

- 可读：是。读回的是写进去的值。
- 可写：是。视图自由时就能写，放进页面之后生效。
- 默认值：`true`。
- 写的值照 `Boolean()` 转：`0` 是 `false`，`'false'` 是 `true`（非空字符串）。不会抛。

子视图平常排在内边距里面，只有超出去的时候（负的外边距、平移、放大）才会伸进内边距，这时这个属性才看得出来。写成 `false`，伸进内边距的部分照画，到容器的边界为止；到边界之外归 [`clipChildren`](clipchildren.md) 管。

它最常用在能滚动的视图上：内容在内边距里排好，滚动时滑进内边距、一直滑到边上。那种用法写在 [`ScrollView`](../scroll-view.md) 的 `clipToPadding` 上，它和这一个是分开的属性。

## 示例

```js
const frame = new FrameLayout();
frame.paddingTop = 16;
frame.paddingStart = 16;
frame.clipToPadding = false;
const photo = new View();
photo.layout = { width: 80, height: 80, margin: { top: -16, start: -16 } };
frame.addView(photo);
console.log(frame.clipToPadding);
```

**效果**：控制台输出 `false`。`frame` 放进页面后，`photo` 往左上伸进内边距，贴着 `frame` 的左上角，整块都画出来。写 `true` 时伸进内边距的那一条被裁掉。

## 对应的 Android API

`ViewGroup.setClipToPadding(boolean)` 和 `getClipToPadding()`。

## 参见

- [`clipChildren`](clipchildren.md)：子视图画不画到容器外面
- [`View`：`paddingTop`](../view/paddingtop.md)：内边距
