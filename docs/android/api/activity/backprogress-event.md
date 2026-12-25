---
type: reference
native: "androidx.activity.OnBackPressedCallback#handleOnBackProgressed"
---

# `Activity`：`backprogress` 事件

**`backprogress`** 事件在返回手势进行中、手指移动时派发，一次手势派发多次。只在页面的 [`handlesBack`](handlesback.md) 是 `true` 时派发。

## 语法

```
activity.addEventListener('backprogress', (event) => { })
```

## 事件对象

[`BackEvent`](../back-event.md)：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| [`progress`](../back-event/progress.md) | 数 | 手势走了多远，0 到 1 |
| [`touchX`](../back-event/touchx.md) | 数 | 手指的横坐标，单位 dp |
| [`touchY`](../back-event/touchy.md) | 数 | 手指的纵坐标，单位 dp |
| [`swipeEdge`](../back-event/swipeedge.md) | 字符串 | 从哪条边滑进来：`'left'`、`'right'` |

`target` 是页面。`cancelable` 是 `false`，`preventDefault()` 没有效果。

## 什么时候派发

在 [`backstart`](backstart-event.md) 之后、[`back`](back-event.md) 或 [`backcancel`](backcancel-event.md) 之前，手指每移动一下派发一次。回调在事情发生之后稍晚一点执行。

- 按返回键没有这个事件。
- `progress` 在 0 到 1 之间，`touchX`、`touchY` 在屏幕里。
- 在 Pixel 6（Android 17）上，从左边缘往里滑过去一次再松手，来了 16 个，`progress` 从 0 走到 0.435。
- 从 Android 14 起才有这个事件。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const screen = new TextView();
  screen.text = '详情';
  screen.paddingTop = 80;
  activity.contentView = screen;
  activity.handlesBack = true;

  activity.addEventListener('backprogress', (ev) => {
    const scale = 1 - ev.progress * 0.1;
    screen.scaleX = scale;
    screen.scaleY = scale;
  });
  const reset = () => {
    screen.scaleX = 1;
    screen.scaleY = 1;
  };
  activity.addEventListener('backcancel', reset);
  activity.addEventListener('back', reset);
});
```

**效果**：从边缘往里滑时，「详情」跟着手指缩小一点；松手后恢复原来的大小。

## 对应的 Android API

AndroidX 的 `OnBackPressedCallback.handleOnBackProgressed(backEvent)`。

## 参见

- [`BackEvent`](../back-event.md)
- [`backstart`](backstart-event.md)、[`back`](back-event.md)、[`backcancel`](backcancel-event.md)
- [处理返回键和返回手势](../../guides/back.md)
