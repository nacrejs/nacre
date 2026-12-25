---
type: reference
native: "android.widget.HorizontalScrollView#fullScroll"
---

# `HorizontalScrollView`：`fullScroll()` 方法

**`fullScroll()`** 方法让 `HorizontalScrollView` 滚到最左边或最右边。

## 语法

```
fullScroll(direction)
```

### 参数

**`direction`**

`'left'` 或 `'right'`。`'left'` 滚到最左边，`'right'` 滚到最右边。

### 返回值

布尔值：系统处理了这次滚动时是 `true`。

### 异常

**`TypeError`**

- 不传参数：`Failed to execute 'fullScroll': 1 argument required, but only 0 present.`
- 方向不是 `'left'`、`'right'`：比如 `fullScroll has no value "up"; expected one of: left / right`。

**`DOMException`**

`name` 是 `InvalidStateError`：`HorizontalScrollView` 是自由的，没放进页面。`Failed to execute 'fullScroll': the view is not attached to an activity`

## 说明

- `isSmoothScrollingEnabled` 是 `false` 时当场到位：`fullScroll('left')` 之后 `scrollX` 是 0，`fullScroll('right')` 之后是能滚到的最大值。
- `isSmoothScrollingEnabled` 是 `true`（默认）时带着动画滚过去。
- 位置变了时派发 [`scroll`](../view/scroll-event.md)。

## 示例

```js
const strip = new HorizontalScrollView();
const toEnd = new TextView();
toEnd.text = '到最后';
toEnd.addEventListener('click', () => {
  strip.fullScroll('right');
});
```

**效果**：`strip` 和 `toEnd` 都放进页面后，点「到最后」，`strip` 带着动画滚到最右边。

## 对应的 Android API

`HorizontalScrollView.fullScroll(int direction)`。Java 的 `View.FOCUS_LEFT`、`View.FOCUS_RIGHT` 写成 `'left'`、`'right'`。

## 参见

- [`pageScroll()`](pagescroll.md)
- [`arrowScroll()`](arrowscroll.md)
- [`isSmoothScrollingEnabled`](issmoothscrollingenabled.md)：带不带动画
- [`smoothScrollTo()`](smoothscrollto.md)：滚到一个确定的位置
