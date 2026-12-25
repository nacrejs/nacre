---
type: reference
native: "android.widget.ScrollView#fullScroll"
---

# `ScrollView`：`fullScroll()` 方法

**`fullScroll()`** 方法让 `ScrollView` 滚到最上面或最下面。

## 语法

```
fullScroll(direction)
```

### 参数

**`direction`**

`'up'` 或 `'down'`。`'up'` 滚到最上面，`'down'` 滚到最下面。

### 返回值

布尔值：系统处理了这次滚动时是 `true`。

### 异常

**`TypeError`**

- 不传参数：`Failed to execute 'fullScroll': 1 argument required, but only 0 present.`
- 方向不是 `'up'`、`'down'`：比如 `fullScroll has no value "left"; expected one of: up / down`。

**`DOMException`**

`name` 是 `InvalidStateError`：`ScrollView` 是自由的，没放进页面。`Failed to execute 'fullScroll': the view is not attached to an activity`

## 说明

- `isSmoothScrollingEnabled` 是 `false` 时当场到位：`fullScroll('down')` 之后 `scrollY` 是能滚到的最大值，`fullScroll('up')` 之后是 0。
- `isSmoothScrollingEnabled` 是 `true`（默认）时带着动画滚过去。
- 位置变了时派发 [`scroll`](../view/scroll-event.md)。

## 示例

```js
const scroller = new ScrollView();
const toBottom = new TextView();
toBottom.text = '到底部';
toBottom.addEventListener('click', () => {
  scroller.fullScroll('down');
});
```

**效果**：`scroller` 和 `toBottom` 都放进页面后，点「到底部」，`scroller` 带着动画滚到最下面。

## 对应的 Android API

`ScrollView.fullScroll(int direction)`。Java 的 `View.FOCUS_UP`、`View.FOCUS_DOWN` 写成 `'up'`、`'down'`。

## 参见

- [`pageScroll()`](pagescroll.md)
- [`arrowScroll()`](arrowscroll.md)
- [`isSmoothScrollingEnabled`](issmoothscrollingenabled.md)：带不带动画
- [`smoothScrollTo()`](smoothscrollto.md)：滚到一个确定的位置
