---
type: reference
native: "android.view.View#setOnTouchListener"
---

# `View`：`touchcancel` 事件

**`touchcancel`** 事件在这次手势被别的视图中途拿走时派发，比如能滚动的父视图开始滚动。之后这个视图收不到这次手势的 [`touchend`](touchend-event.md)。

## 语法

```
view.addEventListener('touchcancel', (event) => { })
```

## 事件对象

一个 [`MotionEvent`](../motion-event.md)：

- [`pointers`](../motion-event/pointers.md)：被拿走那一刻的手指，位置相对这个视图，单位 [dp](../units.md)。
- [`actionIndex`](../motion-event/actionindex.md)：`null`。
- [`downTime`](../motion-event/downtime.md)、[`eventTime`](../motion-event/eventtime.md)：毫秒，和 `performance.now()` 是同一个钟。
- `target` 是这个视图。

可以取消：`cancelable` 是 `true`。

## 什么时候派发

- 手指按在 [`ScrollView`](../scroll-view.md) 里的视图上，往滚动的方向移动一段之后，`ScrollView` 拿走手势开始滚动，这个视图收到 `touchcancel`。
- 视图的 [`disallowsParentIntercept`](disallowsparentintercept.md) 是 `true` 时，父视图不拿走手势，这个视图不收到 `touchcancel`，照常收到 `touchend`。
- 在系统处理取消触摸时当场同步派发。

收到 `touchcancel` 时，把这次手势做到一半的事撤回或者收尾：比如把跟着手指移动的视图放回原处。

视图要在页面上才收得到。视图自由时就能加监听器。

## 示例

```js
const tile = new TextView();
tile.text = '拖我';
tile.addEventListener('touchmove', () => { tile.alpha = 0.6; });
tile.addEventListener('touchend', () => { tile.alpha = 1; });
tile.addEventListener('touchcancel', () => {
  tile.alpha = 1;
  console.log('手势被拿走了');
});
```

**效果**：`tile` 放进 `ScrollView` 后，按在它上面往上划，列表开始滚动时，`tile` 恢复不透明，控制台输出 `手势被拿走了`。

## 对应的 Android API

`View.setOnTouchListener(View.OnTouchListener)` 里收到的 `ACTION_CANCEL`。

## 参见

- [`disallowsParentIntercept`](disallowsparentintercept.md)
- [`touchend`](touchend-event.md)
- [响应触摸和手势](../../guides/touch.md#在能滚动的容器里拖动)
