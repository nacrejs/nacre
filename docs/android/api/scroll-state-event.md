---
type: reference
native: androidx.recyclerview.widget.RecyclerView.OnScrollListener
---

# `ScrollStateEvent`

**`ScrollStateEvent`** 表示 [`RecyclerView`](recycler-view.md) 的滚动状态发生变化时派发的同步事件对象，对应 `scrollstatechange` 事件。

**继承关系**：[`Event`](event.md) → `ScrollStateEvent`

## 构造函数

```js
new ScrollStateEvent(type, init?)
```

- `type`：`string`，事件名（通常为 `'scrollstatechange'`）。
- `init`：可选对象，可指定 `EventInit` 字段以及 `state`（`'idle'`、`'dragging'` 或 `'settling'`，默认 `'idle'`）。

## 实例属性

还继承 [`Event`](event.md) 的属性。以下属性为只读：

| 属性 | 说明 |
| --- | --- |
| `state` <small>只读</small> | 滚动状态：`'idle'`（静止）、`'dragging'`（手指拖动中）或 `'settling'`（惯性或动画减速滑行中） |

## 示例

```js
recyclerView.addEventListener('scrollstatechange', (e) => {
  if (e.state === 'idle') {
    console.log('Scroll settled at', recyclerView.computeVerticalScrollOffset());
  }
});
```

## 对应的 Android API

对应 `RecyclerView.OnScrollListener#onScrollStateChanged`。

## 参见

- [`RecyclerView`](recycler-view.md)
- [`ScrollEvent`](scroll-event.md)
- [`Event`](event.md)
