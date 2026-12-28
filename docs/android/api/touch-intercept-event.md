---
type: reference
native: "android.view.ViewGroup#onInterceptTouchEvent"
---

# `TouchInterceptEvent`

**`TouchInterceptEvent`** 是 [`ViewGroup`](view-group.md) 的 [`touchintercept`](view-group.md#事件) 事件对象：当触摸正准备发给子视图时同步派发，带着那一刻的触摸数据。监听器调用 `preventDefault()` 就能当场拦截后续手势。

**继承关系**：[`Event`](event.md) → `TouchInterceptEvent`

## 构造函数

[`TouchInterceptEvent()`](touch-intercept-event/constructor.md)

创建一个 `TouchInterceptEvent`。容器询问拦截时运行时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](event.md) 的属性，最常用的是 `type`、`target` 和 `cancelable`。下表的属性是只读的，给它赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`motionEvent`](touch-intercept-event/motionevent.md) <small>只读</small> | 触发这次拦截询问时的触摸事件 |

这个属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它。见[带字段的事件](event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`ViewGroup`](view-group.md) | [`touchintercept`](view-group.md#事件) |

由运行时派发时可以取消：`cancelable` 是 `true`，调用 `preventDefault()` 拦截整段手势，子视图收到 [`touchcancel`](view.md#事件)。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const sheet = new LinearLayout(e.activity);
  sheet.orientation = 'vertical';
  let startY = 0;
  sheet.addEventListener('touchintercept', (ev) => {
    const touch = ev.motionEvent;
    if (touch === null || touch.pointers.length === 0) return;
    if (touch.type === 'touchstart') startY = touch.pointers[0].y;
    else if (touch.type === 'touchmove' && touch.pointers[0].y - startY > 32) ev.preventDefault();
  });
  e.activity.setContentView(sheet);
});
```

**效果**：向下拖动超过 32 px 时拦截，父容器接管后续触摸；轻点时放给子视图。

## 对应的 Android API

`ViewGroup.onInterceptTouchEvent(MotionEvent ev)`。Java 靠覆写方法并返回 `true` 表示拦截；这里由运行时把 `ev` 包装为事件上的 `motionEvent`，并用 `preventDefault()` 返回拦截决定。

## 参见

- [`ViewGroup`](view-group.md)：派发这个事件的容器基类
- [`MotionEvent`](motion-event.md)：`motionEvent` 的类型
