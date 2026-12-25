---
type: reference
native: "android.widget.ScrollView#pageScroll"
---

# `ScrollView`：`pageScroll()` 方法

**`pageScroll()`** 方法让 `ScrollView` 往上或往下翻一页。

## 语法

```
pageScroll(direction)
```

### 参数

**`direction`**

`'up'` 或 `'down'`。`'up'` 往上翻，`'down'` 往下翻。

### 返回值

布尔值：系统处理了这次滚动时是 `true`。

### 异常

**`TypeError`**

- 不传参数：`Failed to execute 'pageScroll': 1 argument required, but only 0 present.`
- 方向不是 `'up'`、`'down'`：比如 `pageScroll has no value "left"; expected one of: up / down`。

**`DOMException`**

`name` 是 `InvalidStateError`：`ScrollView` 是自由的，没放进页面。`Failed to execute 'pageScroll': the view is not attached to an activity`

## 说明

- `isSmoothScrollingEnabled` 是 `false` 时当场到位。在 Pixel 6（Android 17）上，全屏的 `ScrollView` 往下翻一页滚过 200 dp 以上，再往上翻一页回到 0。
- `isSmoothScrollingEnabled` 是 `true`（默认）时带着动画滚过去。
- 位置变了时派发 [`scroll`](../view/scroll-event.md)。

## 示例

```js
const scroller = new ScrollView();
const nextPage = new TextView();
nextPage.text = '下一页';
nextPage.addEventListener('click', () => {
  scroller.pageScroll('down');
});
```

**效果**：`scroller` 和 `nextPage` 都放进页面后，每点一次「下一页」，`scroller` 往下翻一页。

## 对应的 Android API

`ScrollView.pageScroll(int direction)`。Java 的 `View.FOCUS_UP`、`View.FOCUS_DOWN` 写成 `'up'`、`'down'`。

## 参见

- [`fullScroll()`](fullscroll.md)
- [`arrowScroll()`](arrowscroll.md)
- [`isSmoothScrollingEnabled`](issmoothscrollingenabled.md)：带不带动画
- [`smoothScrollTo()`](smoothscrollto.md)：滚到一个确定的位置
