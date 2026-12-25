---
type: reference
native: androidx.activity.BackEventCompat
status: partial
---

# `BackEvent`

**`BackEvent`** 是页面上返回手势开始、进行中两个事件的事件对象。它带着手势走了多远（[`progress`](back-event/progress.md)）、手指在哪（[`touchX`](back-event/touchx.md)、[`touchY`](back-event/touchy.md)）、从哪条边滑进来（[`swipeEdge`](back-event/swipeedge.md)）。

返回手势是用户从屏幕左边或右边的边缘往里滑：滑过去松手是返回，滑回边缘松手是放弃。按返回键也算一次返回。只有页面的 [`handlesBack`](activity/handlesback.md) 是 `true` 时，这些事件才派发给 JS，见指南[处理返回键和返回手势](../guides/back.md)。

**继承关系**：[`Event`](event.md) → `BackEvent`

## 构造函数

[`BackEvent()`](back-event/constructor.md)

自己建一个事件对象，用 `dispatchEvent()` 派发，在测试里模拟返回手势。

## 实例属性

还继承 [`Event`](event.md) 的属性。

| 属性 | 说明 |
| --- | --- |
| [`progress`](back-event/progress.md) <small>只读</small> | 手势走了多远，0 到 1 |
| [`touchX`](back-event/touchx.md) <small>只读</small> | 手指在窗口里的横坐标，单位 dp。按返回键时是 `null` |
| [`touchY`](back-event/touchy.md) <small>只读</small> | 手指在窗口里的纵坐标，单位 dp。按返回键时是 `null` |
| [`swipeEdge`](back-event/swipeedge.md) <small>只读</small> | 从哪条边滑进来：`'left'`、`'right'`，按返回键时是 `'none'` |

属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要直接读。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`Activity`](activity.md) | [`backstart`](activity/backstart-event.md)、[`backprogress`](activity/backprogress-event.md) |

返回手势结束的 [`back`](activity/back-event.md)、[`backcancel`](activity/backcancel-event.md) 是普通的 [`Event`](event.md)，不带这些字段。

`backstart`、`backprogress` 从 Android 14 起才有。Android 13 及以前只派发 `back`。

运行时派发的 `backstart`、`backprogress` 不能取消：`cancelable` 是 `false`，`preventDefault()` 不起作用。`target` 是页面。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.handlesBack = true;
  activity.addEventListener('backstart', (ev) => {
    console.log('开始', ev.swipeEdge, ev.progress, ev.touchX, ev.touchY);
  });
  activity.addEventListener('back', () => console.log('返回'));
});
```

**效果**：在 Pixel 6（Android 17）上：

- 按返回键时依次输出 `开始 none 0 null null`、`返回`。
- 从屏幕左边缘往里滑过去再松手时，先输出 `开始 left …`，后面是手指的位置（dp），最后输出 `返回`。

## 对应的 Android API

AndroidX 的 `BackEventCompat`，是 `OnBackPressedCallback.handleOnBackStarted(backEvent)`、`handleOnBackProgressed(backEvent)` 的参数。和 Java 不同的是：`touchX`、`touchY` 的单位是 dp，不是像素；Java 的 `swipeEdge` 是 `EDGE_NONE` 时，这里的 `touchX`、`touchY` 是 `null`；`swipeEdge` 是字符串，不是整数常量。

## 参见

- [处理返回键和返回手势](../guides/back.md)
- [`handlesBack`](activity/handlesback.md)
- [`backstart`](activity/backstart-event.md)、[`backprogress`](activity/backprogress-event.md)
