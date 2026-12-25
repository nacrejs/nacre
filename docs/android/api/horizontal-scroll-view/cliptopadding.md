---
type: reference
native: "android.view.ViewGroup#setClipToPadding"
---

# `HorizontalScrollView`：`clipToPadding` 属性

**`clipToPadding`** 属性决定内容滚进 `HorizontalScrollView` 的内边距时，要不要裁掉。

内边距是视图的边和它的内容之间留的空白，见 [`paddingStart`](../view/paddingstart.md)。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`true`：内容只画在内边距以内，滚到内边距里的部分看不见。
- 写入时按 `Boolean()` 转换。
- 是 `false` 时，内容滚进内边距里也画出来。

## 示例

```js
const strip = new HorizontalScrollView();
strip.paddingStart = 16;
strip.paddingEnd = 16;
strip.clipToPadding = false;
```

**效果**：`strip` 放进页面后，内容一开始离左边 16 dp；往左滚时，内容一直画到 `strip` 的左边，不在内边距那里被切掉。

## 对应的 Android API

`ViewGroup.setClipToPadding(boolean)` 和 `getClipToPadding()`。Java 的 `HorizontalScrollView` 是 `ViewGroup`，这一项从 `ViewGroup` 继承；JS 的 `HorizontalScrollView` 不是 `ViewGroup`，这一项单独定义在它上面。

## 参见

- [`clipChildren`](clipchildren.md)
- [`ScrollView.clipToPadding`](../scroll-view/cliptopadding.md)
