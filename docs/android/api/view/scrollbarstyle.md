---
type: reference
native: "android.view.View#setScrollBarStyle"
---

# `View`：`scrollBarStyle` 属性

**`scrollBarStyle`** 属性决定滚动条画在视图的内边距里面还是外面，以及盖在内容上还是给内容让出位置。

内边距是视图的边和它的内容之间留的空白，见 [`paddingTop`](paddingtop.md)。

## 值

下面的字符串之一：

| 取值 | 画在哪 | 和内容的关系 |
| --- | --- | --- |
| `'insideOverlay'` | 内容区的边上，和视图的边隔着内边距 | 盖在内容上 |
| `'insideInset'` | 内容区的边上，和视图的边隔着内边距 | 给滚动条让出位置 |
| `'outsideOverlay'` | 贴着视图的边，不隔内边距 | 盖在内容上 |
| `'outsideInset'` | 贴着视图的边，不隔内边距 | 给滚动条让出位置 |

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`'insideOverlay'`。

### 写错时

不是上面的字符串：值不变，控制台打一条警告：

```
[Nacre] scrollBarStyle has no value "floating"; expected one of: insideOverlay / insideInset / outsideOverlay / outsideInset, ignored
```

## 示例

```js
const scroller = new ScrollView();
scroller.paddingEnd = 16;
scroller.scrollBarStyle = 'outsideOverlay';
```

**效果**：`scroller` 放进页面、打开滚动条后，滚动条贴着视图的右边，不隔那 16 dp 的内边距。

## 对应的 Android API

`View.setScrollBarStyle(int)` 和 `getScrollBarStyle()`。Java 的常量写成字符串：`SCROLLBARS_INSIDE_OVERLAY` 是 `'insideOverlay'`，`SCROLLBARS_INSIDE_INSET` 是 `'insideInset'`，`SCROLLBARS_OUTSIDE_OVERLAY` 是 `'outsideOverlay'`，`SCROLLBARS_OUTSIDE_INSET` 是 `'outsideInset'`。

## 参见

- [`isVerticalScrollBarEnabled`](isverticalscrollbarenabled.md)
- [`scrollBarSize`](scrollbarsize.md)
- [枚举](../enums.md)
