---
type: reference
native: "android.widget.HorizontalScrollView#arrowScroll"
---

# `HorizontalScrollView`：`arrowScroll()` 方法

**`arrowScroll()`** 方法让 `HorizontalScrollView` 往左或往右滚一小段，和按一下键盘的方向键一样。

## 语法

```
arrowScroll(direction)
```

### 参数

**`direction`**

`'left'` 或 `'right'`。`'left'` 往左，`'right'` 往右。

### 返回值

布尔值：系统处理了这次滚动时是 `true`。

### 异常

**`TypeError`**

- 不传参数：`Failed to execute 'arrowScroll': 1 argument required, but only 0 present.`
- 方向不是 `'left'`、`'right'`：比如 `arrowScroll has no value "up"; expected one of: left / right`。

**`DOMException`**

`name` 是 `InvalidStateError`：`HorizontalScrollView` 是自由的，没放进页面。`Failed to execute 'arrowScroll': the view is not attached to an activity`

## 说明

- `isSmoothScrollingEnabled` 是 `false` 时当场到位。
- `isSmoothScrollingEnabled` 是 `true`（默认）时带着动画滚过去。
- 位置变了时派发 [`scroll`](../view/scroll-event.md)。

## 示例

```js
const strip = new HorizontalScrollView();
const right = new TextView();
right.text = '往右一点';
right.addEventListener('click', () => {
  strip.arrowScroll('right');
});
```

**效果**：`strip` 和 `right` 都放进页面后，每点一次「往右一点」，`strip` 往右滚一小段。

## 对应的 Android API

`HorizontalScrollView.arrowScroll(int direction)`。Java 的 `View.FOCUS_LEFT`、`View.FOCUS_RIGHT` 写成 `'left'`、`'right'`。

## 参见

- [`fullScroll()`](fullscroll.md)
- [`pageScroll()`](pagescroll.md)
- [`isSmoothScrollingEnabled`](issmoothscrollingenabled.md)：带不带动画
- [`smoothScrollTo()`](smoothscrollto.md)：滚到一个确定的位置
