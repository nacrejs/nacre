---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#smoothScrollToPosition"
---

# `RecyclerView`：`smoothScrollToPosition()` 方法

**`smoothScrollToPosition()`** 方法让列表带动画地滚到某一项。

## 语法

```
smoothScrollToPosition(position)
```

### 参数

**`position`**

要滚到的那一项在 [`items`](items.md) 里的下标，整数。小数向零取整。

### 返回值

无（`undefined`）。

### 异常

先查参数，再查列表在不在页面上。

**`TypeError`**

- 没传参数：`Failed to execute 'smoothScrollToPosition': 1 argument required, but only 0 present.`
- `position` 不是有限的数：比如 `smoothScrollToPosition: expected a finite number, got "x"`。

**`RangeError`**

`position` 不在 `items` 的范围里：比如 `Failed to execute 'smoothScrollToPosition' on 'RecyclerView': position 5 is out of range [0, 2]`。

**`DOMException`**

`InvalidStateError`：列表自由时，`Failed to execute 'smoothScrollToPosition': the view is not attached to an activity`。

## 说明

- 列表朝那一项的方向滚，那一项露出来之后减速、对齐，停下时这一项整个露出来。那一项在上面时，它停在列表的开头。
- 滚的时候 [`scrollState`](scrollstate.md) 是 `'settling'`，停下后是 `'idle'`，各派发一次 [`scrollstatechange`](scrollstatechange-event.md)。
- 中途用手指按住列表，或者调 [`stopScroll()`](stopscroll.md)，滚动停下。
- 要不带动画地直接到，用 [`scrollToPosition()`](scrolltoposition.md)。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = Array.from({ length: 50 }, (_, i) => 'row' + i);
list.addEventListener('scrollstatechange', () => {
  console.log(list.scrollState);
});

const jump = new TextView();
jump.text = '看第 10 项';
jump.addEventListener('click', () => list.smoothScrollToPosition(10));
```

**效果**：列表和 `jump` 放进页面后，点「看第 10 项」，列表滚到第 10 项整个露出来；控制台依次输出 `settling`、`idle`。

## 对应的 Android API

`RecyclerView.smoothScrollToPosition(int)`。

## 参见

- [`scrollToPosition()`](scrolltoposition.md)：不带动画，直接跳过去
- [`smoothScrollBy()`](smoothscrollby.md)：带动画地滚一段距离
