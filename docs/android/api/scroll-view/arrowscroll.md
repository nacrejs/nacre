---
type: reference
native: "android.widget.ScrollView#arrowScroll"
---

# `ScrollView`：`arrowScroll()` 方法

**`arrowScroll()`** 方法让 `ScrollView` 往上或往下滚一小段，和按一下键盘的方向键一样。

## 语法

```
arrowScroll(direction)
```

### 参数

**`direction`**

`'up'` 或 `'down'`。`'up'` 往上，`'down'` 往下。

### 返回值

布尔值：系统处理了这次滚动时是 `true`。

### 异常

**`TypeError`**

- 不传参数：`Failed to execute 'arrowScroll': 1 argument required, but only 0 present.`
- 方向不是 `'up'`、`'down'`：比如 `arrowScroll has no value "left"; expected one of: up / down`。

**`DOMException`**

`name` 是 `InvalidStateError`：`ScrollView` 是自由的，没放进页面。`Failed to execute 'arrowScroll': the view is not attached to an activity`

## 说明

- `isSmoothScrollingEnabled` 是 `false` 时当场到位。滚的距离不超过一页。
- `isSmoothScrollingEnabled` 是 `true`（默认）时带着动画滚过去。
- 位置变了时派发 [`scroll`](../view/scroll-event.md)。

## 示例

```js
const scroller = new ScrollView();
const down = new TextView();
down.text = '往下一点';
down.addEventListener('click', () => {
  scroller.arrowScroll('down');
});
```

**效果**：`scroller` 和 `down` 都放进页面后，每点一次「往下一点」，`scroller` 往下滚一小段。

## 对应的 Android API

`ScrollView.arrowScroll(int direction)`。Java 的 `View.FOCUS_UP`、`View.FOCUS_DOWN` 写成 `'up'`、`'down'`。

## 参见

- [`fullScroll()`](fullscroll.md)
- [`pageScroll()`](pagescroll.md)
- [`isSmoothScrollingEnabled`](issmoothscrollingenabled.md)：带不带动画
- [`smoothScrollTo()`](smoothscrollto.md)：滚到一个确定的位置
