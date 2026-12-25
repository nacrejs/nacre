---
type: reference
native: "androidx.activity.OnBackPressedCallback#handleOnBackStarted"
---

# `Activity`：`backstart` 事件

**`backstart`** 事件在一次返回开始时派发：用户开始从屏幕边缘往里滑，或者按下了返回键。只在页面的 [`handlesBack`](handlesback.md) 是 `true` 时派发。

## 语法

```
activity.addEventListener('backstart', (event) => { })
```

## 事件对象

[`BackEvent`](../back-event.md)：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| [`progress`](../back-event/progress.md) | 数 | 手势走了多远，0 到 1 |
| [`touchX`](../back-event/touchx.md) | 数或 `null` | 手指的横坐标，单位 dp |
| [`touchY`](../back-event/touchy.md) | 数或 `null` | 手指的纵坐标，单位 dp |
| [`swipeEdge`](../back-event/swipeedge.md) | 字符串 | 从哪条边滑进来：`'left'`、`'right'`、`'none'` |

`target` 是页面。`cancelable` 是 `false`，`preventDefault()` 没有效果。

## 什么时候派发

回调在事情发生之后稍晚一点执行。之后是若干个 [`backprogress`](backprogress-event.md)，以 [`back`](back-event.md)（返回完成）或 [`backcancel`](backcancel-event.md)（放弃）结束。

| 用户做了什么 | 这个事件的字段 |
| --- | --- |
| 按返回键 | `swipeEdge` 是 `'none'`，`progress` 是 `0`，`touchX`、`touchY` 是 `null`。紧接着是 `back`，没有 `backprogress` |
| 从左边缘往里滑 | `swipeEdge` 是 `'left'`，`progress` 在 0 到 1 之间，`touchX`、`touchY` 是手指的位置 |

从 Android 14 起才有这个事件，Android 13 及以前只派发 `back`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.handlesBack = true;
  activity.addEventListener('backstart', (ev) => {
    console.log(ev.swipeEdge === 'none' ? '按了返回键' : '开始滑返回');
  });
});
```

**效果**：按返回键时输出 `按了返回键`；从边缘往里滑时输出 `开始滑返回`。

## 对应的 Android API

AndroidX 的 `OnBackPressedCallback.handleOnBackStarted(backEvent)`。

## 参见

- [`BackEvent`](../back-event.md)
- [`backprogress`](backprogress-event.md)、[`back`](back-event.md)、[`backcancel`](backcancel-event.md)
- [处理返回键和返回手势](../../guides/back.md)
