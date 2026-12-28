---
type: reference
native: "android.view.MotionEvent#getHistorySize"
---

# `MotionEvent`：`history` 属性

**`history`** 只读属性是上一次事件之后、这次事件之前攒下的采样。手指移动时，屏幕采样的次数比运行时派发 `touchmove` 的次数多，中间的那些位置放在这里。

## 值

冻结的数组，最早的在前。每一项是一个采样：

| 字段 | 说明 |
| --- | --- |
| `eventTime` | 这个采样的时刻，毫秒 |
| `pointers` | 每根手指这时的位置，顺序和这次事件的 [`pointers`](pointers.md) 一样。每一项有 `x`、`y`、`pressure`、`size`、`touchMajor`、`touchMinor`、`toolMajor`、`toolMinor`、`orientation`，含义和单位（`px`、弧度）和 `pointers` 里的同名字段一样 |

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 采样里的手指没有 `id`、`screenX`、`screenY`、`toolType`：同一个下标就是 `pointers` 里的同一根手指。
- 没有攒下采样时是 `[]`。
- 用 [`new MotionEvent()`](constructor.md) 创建时没给，是 `[]`。

## 示例

画手指走过的线时，先画 `history` 里的点，再画这次事件的点，线才不会缺：

```js
application.addEventListener('activitycreate', (e) => {
  const canvas = new View(e.activity);
  /** @type {{ x: number, y: number }[]} */
  const points = [];
  canvas.addEventListener('touchmove', (ev) => {
    for (const sample of ev.history) {
      points.push({ x: sample.pointers[0].x, y: sample.pointers[0].y });
    }
    points.push({ x: ev.pointers[0].x, y: ev.pointers[0].y });
    console.log('一共记了', points.length, '个点');
  });
  e.activity.setContentView(canvas);
});
```

**效果**：`canvas` 放进页面后，手指在上面移动，`points` 按时间顺序记下手指经过的每一个采样点（`px`）。

## 对应的 Android API

`MotionEvent.getHistorySize()` 和 `getHistoricalX(i, h)`、`getHistoricalY(i, h)`、`getHistoricalEventTime(h)` 等。`event.getHistoricalX(i, h)` 写成 `event.history[h].pointers[i].x`，单位是 `px`。

## 参见

- [`pointers`](pointers.md)
- [`touchmove`](../view.md#事件)
