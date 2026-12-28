---
type: reference
---

# `NotificationEvent()` 构造函数

**`NotificationEvent()`** 构造函数创建一个 [`NotificationEvent`](../notification-event.md)。

`application` 派发的 `notificationclick`、`notificationclose` 由运行时创建。自己创建一个，派发到 `application` 上，那个事件的监听器就会被调用，系统那边什么都不发生。用来在测试里模拟一次点击。

## 语法

```
new NotificationEvent(type, { id })
new NotificationEvent(type, { id, tag, action, data, activity, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。模拟点击时写 `'notificationclick'`，模拟划掉时写 `'notificationclose'`。

**`options.id`**

必须给，对应 [`id`](id.md)。按 `Number()` 转换，再向零取整。

**`options.tag`**

可选，对应 [`tag`](tag.md)。按 `String()` 转成字符串，`null` 还是 `null`。不给是 `null`。

**`options.action`**

可选，对应 [`action`](action.md)。按 `String()` 转成字符串，`null` 得到空串。不给是空串 `''`。

**`options.data`**

可选，对应 [`data`](data.md)。任意值，原样放进事件对象，不复制、不检查。不给是 `null`。

**`options.activity`**

可选，对应 [`activity`](activity.md)。一个 [`Activity`](../activity.md) 或者 `null`，原样放进事件对象。不给是 `null`。`Activity` 不能 `new`，要从 [`activitycreate`](../application.md) 或者 [`application.activities`](../../guides/activities.md) 里拿一个。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。

值是 `undefined` 的成员当作没给。

### 返回值

新建的 `NotificationEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'NotificationEvent': 1 argument required, but only 0 present.`
- 没给 `id`，或者整个 options 是 `null`、`undefined`：`Failed to construct 'NotificationEvent': init.id is required`
- `id` 转不成有限的数：`NotificationEvent: init.id must be a finite number, got "x"`
- `activity` 不是页面也不是 `null`：比如传 `{}`，抛 `NotificationEvent: init.activity must be null or an Activity, got an Object`
- 不带 `new`，当成函数调用。

## 示例

```js
const made = new NotificationEvent('notificationclick', { id: 7, action: 'reply' });
console.log(made.id, made.tag, made.action, made.data, made.activity);
```

**结果**：控制台输出 `7 null reply null null`。在 Pixel 6（Android 17）上验证过。

```js
application.addEventListener('notificationclick', (e) => {
  console.log('收到', e.id, JSON.stringify(e.data));
});

application.addEventListener('activitycreate', (e) => {
  application.dispatchEvent(new NotificationEvent('notificationclick', {
    id: 1,
    data: { order: 'A-1024' },
    activity: e.activity,
  }));
});
```

**结果**：系统建好页面时，控制台输出 `收到 1 {"order":"A-1024"}`。自己派发的事件当场执行监听器，系统那边什么都不发生。

## 对应的 Android API

没有对应的系统 API。用户点了通知、划掉通知时，运行时创建这个事件对象。

## 参见

- [`NotificationEvent`](../notification-event.md)
- [`notificationclick`](../notification-manager.md)
- [`dispatchEvent()`](../event-target/dispatchevent.md)：把自己建的事件派发出去
