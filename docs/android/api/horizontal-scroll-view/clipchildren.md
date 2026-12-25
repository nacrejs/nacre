---
type: reference
native: "android.view.ViewGroup#setClipChildren"
---

# `HorizontalScrollView`：`clipChildren` 属性

**`clipChildren`** 属性决定内容超出 `HorizontalScrollView` 的边界时，要不要把超出的部分裁掉。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`true`：只画 `HorizontalScrollView` 边界以内的部分。
- 写入时按 `Boolean()` 转换。

## 示例

```js
const strip = new HorizontalScrollView();
strip.clipChildren = false;
console.log(strip.clipChildren);
```

**结果**：控制台输出 `false`。

## 对应的 Android API

`ViewGroup.setClipChildren(boolean)` 和 `getClipChildren()`。Java 的 `HorizontalScrollView` 是 `ViewGroup`，这一项从 `ViewGroup` 继承；JS 的 `HorizontalScrollView` 不是 `ViewGroup`，这一项单独定义在它上面。

## 参见

- [`clipToPadding`](cliptopadding.md)
- [`ViewGroup.clipChildren`](../view-group/clipchildren.md)
