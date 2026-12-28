---
type: reference
native: "android.view.MotionEvent#getActionIndex"
---

# `MotionEvent`：`actionIndex` 属性

**`actionIndex`** 只读属性表示刚按下或刚抬起的是哪一根手指：它在 [`pointers`](pointers.md) 里的下标。

## 值

整数，或者 `null`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- `touchstart` 里是刚按下的那根手指的下标，`touchend` 里是正在抬起的那根手指的下标。只有一根手指时是 `0`（仅当 `ACTION_POINTER_DOWN` / `ACTION_POINTER_UP` 或单指按下抬起时对应下标，在 `touchmove` 和 `touchcancel` 上是 `null`）。
- `touchmove`、`touchcancel` 里是 `null`：这两种事件不是某一根手指按下或抬起。
- 已经有手指按着时又一根手指按下，`touchstart` 的 `actionIndex` 指向新按下的那一根，不一定是 `0`。
- 用 [`new MotionEvent()`](constructor.md) 创建时没给，是 `null`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const pad = new TextView(e.activity);
  pad.addEventListener('touchstart', (ev) => {
    const index = ev.actionIndex ?? 0;
    const finger = ev.pointers[index];
    if (!finger) return;
    console.log('按下了一根手指，编号', finger.id, '，现在一共', ev.pointers.length, '根');
  });
  e.activity.setContentView(pad);
});
```

**效果**：`pad` 放进页面后，手指按下时控制台输出按下手指的编号和当前屏幕上的手指数。

## 对应的 Android API

`MotionEvent.getActionIndex()`。Java 在 `ACTION_MOVE`、`ACTION_CANCEL` 上返回 `0`；这里是 `null`。

## 参见

- [`pointers`](pointers.md)
- [`touchstart`](../view.md#事件)、[`touchend`](../view.md#事件)
