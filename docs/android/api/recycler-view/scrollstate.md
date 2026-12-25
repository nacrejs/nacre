---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#getScrollState"
---

# `RecyclerView`：`scrollState` 只读属性

**`scrollState`** 只读属性表示列表现在是停着、手指正拖着它滚，还是松手后还在滑。

## 值

下面的字符串之一，或者 `null`：

| 取值 | 含义 |
| --- | --- |
| `'idle'` | 停着 |
| `'dragging'` | 手指按在列表上拖着它滚 |
| `'settling'` | 手指松开后还在滑，或者正在带动画地滚（[`smoothScrollToPosition()`](smoothscrolltoposition.md)、[`smoothScrollBy()`](smoothscrollby.md)） |
| `null` | 视图自由时 |

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 视图自由时是 `null`。放进页面之后，读到的是系统此刻的状态。
- 变了时派发 [`scrollstatechange`](scrollstatechange-event.md)。事件晚一点才到，事件到之前读到的已经是新的值。
- 调 [`stopScroll()`](stopscroll.md) 之后，马上读到 `'idle'`。

## 示例

```js
const list = new RecyclerView();
console.log(list.scrollState);
list.addEventListener('scrollstatechange', () => {
  console.log(list.scrollState);
});
```

**结果**：控制台先输出 `null`。放进页面后，手指划一下列表，依次输出 `dragging`、`settling`、`idle`；用 `smoothScrollToPosition()` 滚，输出 `settling`、`idle`。手指划时 `settling` 那一步只在松手后还有速度时才有。

## 对应的 Android API

`RecyclerView.getScrollState()`。Java 的 `SCROLL_STATE_IDLE`、`SCROLL_STATE_DRAGGING`、`SCROLL_STATE_SETTLING` 写成 `'idle'`、`'dragging'`、`'settling'`。

## 参见

- [`scrollstatechange`](scrollstatechange-event.md)
- [`stopScroll()`](stopscroll.md)
