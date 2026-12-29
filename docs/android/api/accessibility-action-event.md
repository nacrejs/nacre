---
type: reference
native: android.view.View.AccessibilityDelegate
---

# `AccessibilityActionEvent`

**`AccessibilityActionEvent`** 表示用读屏（TalkBack）的用户对视图做了一个操作，或者代码调了 [`performAccessibilityAction()`](view.md#实例方法)。

[`View`](view.md) 的 [`accessibilityaction`](view.md#事件) 事件是它。它说明是哪个操作：标准操作的名字在 `action` 里，App 自己的自定义操作的名字在 `custom` 里，两个只有一个不是 `null`。

**继承关系**：[`Event`](event.md) → `AccessibilityActionEvent`

## 构造函数

[`AccessibilityActionEvent()`](accessibility-action-event/constructor.md)

创建一个 `AccessibilityActionEvent`。运行时派发 `accessibilityaction` 时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](event.md) 的属性，最常用的是 `type`、`target` 和 `cancelable`。

| 属性 | 说明 |
| --- | --- |
| [`action`](accessibility-action-event/action.md) <small>只读</small> | 标准操作的名字；是自定义操作时是 `null` |
| [`custom`](accessibility-action-event/custom.md) <small>只读</small> | 自定义操作的名字；是标准操作时是 `null` |
| [`arguments`](accessibility-action-event/arguments.md) <small>只读</small> | 带参数的操作的参数（调到哪个值、改成什么文字）；别的操作是 `null` |

这三个属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要直接读。见[带字段的事件](event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`View`](view.md) | [`accessibilityaction`](view.md#事件) |

运行时派发的标准操作可以取消：`cancelable` 是 `true`。监听器是当场执行的，系统等监听器全部执行完，再决定做不做默认的那一步。自定义操作没有默认的那一步，`cancelable` 是 `false`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const row = new TextView(e.activity);
  row.text = '周五的会议纪要';
  row.accessibilityActions = [{ custom: 'delete', label: '删除' }];
  row.addEventListener('accessibilityaction', (ev) => {
    console.log(ev.action, ev.custom);
  });
  row.dispatchEvent(new AccessibilityActionEvent('accessibilityaction', { custom: 'delete' }));
});
```

**结果**：控制台输出 `null delete`。自己派发的事件只执行监听器，系统什么都不做。

## 对应的 Android API

`View.AccessibilityDelegate` 的 `performAccessibilityAction(host, action, args)`。`action` 是整数 id：标准操作的 id 在这里是名字（`action`），自定义操作的 id 在这里是 App 起的名字（`custom`）；`args` 这个 `Bundle` 在这里是 `arguments`；回调返回 `true` 对应调 `preventDefault()`。

## 参见

- [`accessibilityaction`](view.md#事件)：派发这个事件的地方
- [`accessibilityActions`](view.md#实例属性)：读屏在视图上提供哪些操作
