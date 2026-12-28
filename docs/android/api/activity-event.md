---
type: reference
native: android.app.Application.ActivityLifecycleCallbacks
status: partial
---

# `ActivityEvent`

**`ActivityEvent`** 是 [`application`](application.md) 上 `activitycreate` 和 `activitydestroy` 事件的事件对象，携带关联的页面 [`activity`](#实例属性)。

**继承关系**：[`Event`](event.md) → `ActivityEvent`

## 构造函数

```js
new ActivityEvent(type, init)
```

- `type`：`string`。
- `init`：`{ activity: Activity, cancelable?: boolean }`。`activity` 为必填项，未传入或不是 [`Activity`](activity.md) 实例时抛 `TypeError`。

## 实例属性

还继承 [`Event`](event.md) 的属性。

| 属性 | 说明 |
| --- | --- |
| `activity` <small>只读</small> | 建好或即将销毁的 [`Activity`](activity.md) |

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`Application`](application.md) | `activitycreate`、`activitydestroy` |

运行时派发的这两个事件 `cancelable` 为 `false`，`target` 是 `application`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  console.log(e instanceof ActivityEvent, e.activity.lifecycleState);
});
```

## 对应的 Android API

`Application.ActivityLifecycleCallbacks` 的 `onActivityPostCreated(activity, savedInstanceState)` 与 `onActivityDestroyed(activity)`。

## 参见

- [`Application`](application.md)
- [`Activity`](activity.md)
- [处理页面和它的生命周期](../guides/activities.md)
