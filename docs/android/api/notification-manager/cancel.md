---
type: reference
native: "android.app.NotificationManager#cancel"
---

# `NotificationManager`：`cancel()` 方法

**`cancel()`** 方法取消本 App 的一条通知：它从通知栏里消失。

## 语法

```
cancel(id)
cancel(id, { tag })
```

### 参数

**`id`**

要取消的通知的 `id`，发的时候传给 [`notify()`](notify.md) 的那个。32 位整数，别的值照 `Number()` 转换，再向零取整。

**`options.tag`**

可选。要取消的通知的 `tag`，字符串，别的值照 `String()` 转成字符串。不给、给 `null` 或 `undefined` 时找没有 tag 的那条。发的时候给了 `tag` 的，取消时要给同一个 `tag`。

### 返回值

无（`undefined`）。

- 通知是系统稍后去掉的：返回时 [`activeNotifications`](activenotifications.md) 里可能还有它，等一会儿就没了。在 Pixel 6（Android 17）上验证过。
- 不派发 [`notificationclose`](../application/notificationclose-event.md)：那个事件只在用户自己划掉时派发。在 Pixel 6（Android 17）上验证过。
- 没有这个 `id` 和 `tag` 的通知时什么都不做。

### 异常

**`TypeError`**

- 没传参数：`Failed to execute 'cancel' on 'NotificationManager': 1 argument required, but only 0 present.`
- `id` 转不成有限的数：`Failed to execute 'cancel' on 'NotificationManager': id: expected a finite number, got "abc"`
- 第二个参数不是对象：`Failed to execute 'cancel' on 'NotificationManager': options must be an object, got "x"`

**`RangeError`**

- `id` 超出 32 位整数的范围：`Failed to execute 'cancel' on 'NotificationManager': id must be between -2147483648 and 2147483647, got 2147483648`

## 示例

### 点了按钮之后去掉通知

```js
const manager = application.notificationManager;
application.addEventListener('notificationclick', (e) => {
  if (e.action !== '') manager.cancel(e.id, { tag: e.tag });
});
```

**效果**：用户点了通知上的任何一个按钮，这条通知从通知栏里消失。

## 对应的 Android API

`NotificationManager.cancel(int id)` 和 `cancel(String tag, int id)`。Java 把 `tag` 放在第一个参数，这里放在 options 里。

## 参见

- [`cancelAll()`](cancelall.md)：取消全部
- [`notify()`](notify.md)
